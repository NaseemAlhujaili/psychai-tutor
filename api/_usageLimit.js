/**
 * Shared usage-limit utilities — used by all AI API routes.
 * Uses Supabase REST API with the service-role key (server-side only).
 *
 * Station limit design:
 *   - Limit: STATION_DAILY_LIMIT env var (default 10/day); each consultation is charged once (idempotent, see chargeStationStart).
 *   - The counter is charged when the student STARTS a station (osce_start_station),
 *     not when they receive feedback. This guarantees that any station that was
 *     started always receives its full AI assessment, regardless of daily limit.
 *   - Retrying failed feedback for an already-started station is always free.
 *   - osce_completed_station (feedback generation) is NOT limited — the gate is
 *     at station start, so feedback calls never hit a wall after the work is done.
 *
 * Fail-closed policy (pre-production hardening):
 *   - If Supabase config is missing, or any usage read/write fails, the functions
 *     here THROW. Callers must treat a throw as "deny" (HTTP 503), never as "allow".
 *   - Station-start charging is atomic (compare-and-set on the counter row), so
 *     parallel requests cannot exceed the daily limit.
 *   - osce_msg / osce_completed_station / osce_score are guarded server-side: they
 *     are refused unless the user has actually started a station today
 *     (osce_start_station counter >= 1), and feedback/scoring calls are capped per
 *     started station (retries stay free within that allowance).
 */

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Station allowance: STATION_DAILY_LIMIT (server-side env var, integer 1–1000), default 10 per user per day.
// Covers Medical Student and Trainee levels together. Admins (ADMIN_USER_IDS) are unlimited.
export const DEFAULT_STATION_DAILY_LIMIT = 10;
export function stationDailyLimit() {
  const raw = process.env.STATION_DAILY_LIMIT;
  if (raw === undefined || String(raw).trim() === "") return DEFAULT_STATION_DAILY_LIMIT;
  const n = Number(String(raw).trim());
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : DEFAULT_STATION_DAILY_LIMIT;
}

export const DAILY_LIMITS = {
  get osce_start_station() { return stationDailyLimit(); }, // OSCE stations per day (charged once per consultation, at Start)
  ddx:                    5,   // 5 DDx analyses per day
  mcq:                    5,   // 5 MCQ generations per day
  mse:                    5,   // 5 MSE evaluations per day
  tts:                    200, // 200 ElevenLabs TTS calls per day per user
  // osce_msg is NOT limited — unlimited messages within an active station
  // osce_completed_station is NOT limited — feedback is always free once station started
  // osce_score is NOT limited — semantic scoring is always free
  // Admin users in ADMIN_USER_IDS bypass ALL of the above limits
};

function todayUTC() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function headers() {
  return {
    "Content-Type":  "application/json",
    "apikey":        SUPABASE_KEY,
    "Authorization": `Bearer ${SUPABASE_KEY}`,
  };
}

/**
 * Returns true if the userId is in the ADMIN_USER_IDS environment variable.
 * ADMIN_USER_IDS is a comma-separated list of Supabase user UUIDs that bypass
 * all daily limits — for testing accounts only.
 *
 * To set up: add ADMIN_USER_IDS=<your-user-uuid> to Vercel Preview env vars.
 * Find your UUID: open the app, then check Supabase Auth → Users.
 */
// Tolerant parsing: separators , ; or whitespace; stray quotes pasted into the Vercel field; letter case.
const normId = (v) => String(v).trim().replace(/^["']+|["']+$/g, "").toLowerCase();
function adminIdList() {
  return (process.env.ADMIN_USER_IDS ?? "").split(/[,;\s]+/).map(normId).filter(Boolean);
}
/** How many admin IDs are configured (a count only — IDs are never logged). */
export function adminIdCount() { return adminIdList().length; }
export function isAdminUser(userId) {
  if (!userId) return false;
  return adminIdList().includes(normId(userId));
}

function requireConfig() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error("Usage service not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing)");
  }
}

/** Marker set by trusted in-process callers (validation suite). A real HTTP request cannot carry a Symbol key. */
export const INTERNAL_CALL = Symbol.for("psychai.internal.validation");

async function readRow(userId, feature, today) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/ai_usage?user_id=eq.${encodeURIComponent(userId)}&feature=eq.${encodeURIComponent(feature)}&usage_date=eq.${today}&select=id,count`,
    { headers: headers() }
  );
  if (!res.ok) throw new Error(`Usage read HTTP ${res.status}`);
  const rows = await res.json();
  return rows?.[0] ?? null;
}

/**
 * Atomic check-and-increment. Reads the counter, refuses if it is already at `limit`
 * (limit === null → no ceiling), otherwise bumps it with a compare-and-set so two
 * parallel requests can never both take the last slot. Throws on any backend failure.
 * Returns { allowed, used, limit, remaining }.
 */
async function consumeUsage(userId, feature, limit) {
  requireConfig();
  const today = todayUTC();
  for (let attempt = 0; attempt < 5; attempt++) {
    const row  = await readRow(userId, feature, today);
    const used = row?.count ?? 0;
    if (limit !== null && used >= limit) {
      return { allowed: false, used, limit, remaining: 0 };
    }
    const now = new Date().toISOString();
    if (!row) {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/ai_usage`, {
        method:  "POST",
        headers: { ...headers(), "Prefer": "return=minimal" },
        body: JSON.stringify({ user_id: userId, feature, usage_date: today, count: 1, created_at: now, updated_at: now }),
      });
      if (r.ok) return { allowed: true, used: 1, limit, remaining: limit === null ? null : Math.max(0, limit - 1) };
      if (r.status === 409) continue; // another request created the row first — re-read
      throw new Error(`Usage insert HTTP ${r.status}`);
    }
    const r = await fetch(`${SUPABASE_URL}/rest/v1/ai_usage?id=eq.${row.id}&count=eq.${used}`, {
      method:  "PATCH",
      headers: { ...headers(), "Prefer": "return=representation" },
      body: JSON.stringify({ count: used + 1, updated_at: now }),
    });
    if (!r.ok) throw new Error(`Usage update HTTP ${r.status}`);
    const updated = await r.json();
    if (Array.isArray(updated) && updated.length === 1) {
      return { allowed: true, used: used + 1, limit, remaining: limit === null ? null : Math.max(0, limit - used - 1) };
    }
    // counter changed under us — re-read and retry
  }
  throw new Error("Usage counter contention — could not update safely");
}

// ── Idempotent station charging ──────────────────────────────────────────────
// Each consultation carries a client-generated id. The first request to present an id inserts a marker row
// (feature "osce_cid:<id>"); the table's UNIQUE(user_id, feature, usage_date) makes that insert atomic. Any
// repeat of the same id (double click, timer + manual start, network retry, duplicate request) finds the
// marker and is NOT charged again. A new id (intentionally starting another consultation) is charged once.
const CID_RE = /^[A-Za-z0-9-]{8,64}$/;
export function isValidConsultationId(v) { return typeof v === "string" && CID_RE.test(v); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function insertRow(userId, feature, count, today) {
  const now = new Date().toISOString();
  const r = await fetch(`${SUPABASE_URL}/rest/v1/ai_usage`, {
    method:  "POST",
    headers: { ...headers(), "Prefer": "return=minimal" },
    body: JSON.stringify({ user_id: userId, feature, usage_date: today, count, created_at: now, updated_at: now }),
  });
  if (r.ok) return "created";
  if (r.status === 409) return "exists";
  throw new Error(`Usage insert HTTP ${r.status}`);
}
async function patchCount(id, count) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/ai_usage?id=eq.${id}`, {
    method: "PATCH", headers: { ...headers(), "Prefer": "return=minimal" },
    body: JSON.stringify({ count, updated_at: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error(`Usage update HTTP ${r.status}`);
}
async function deleteRow(id) {
  try { await fetch(`${SUPABASE_URL}/rest/v1/ai_usage?id=eq.${id}`, { method: "DELETE", headers: { ...headers(), "Prefer": "return=minimal" } }); }
  catch (e) { console.error("[usage] marker cleanup failed:", e.message); }
}

/**
 * Charge ONE station allowance for a consultation (atomic + idempotent).
 * Returns { allowed, used, limit, remaining, adminBypass, replay }. Throws on backend failure (caller must deny).
 * Without a consultationId the call is charged every time (safe default — never a bypass).
 */
export async function chargeStationStart(userId, consultationId) {
  if (userId && isAdminUser(userId)) {
    console.log(`[usage] Admin bypass — osce_start_station — user: ${userId}`);
    return { allowed: true, used: 0, limit: null, remaining: null, adminBypass: true, replay: false };
  }
  requireConfig();
  const FEATURE = "osce_start_station";
  const limit = stationDailyLimit();
  if (!consultationId) {
    const r = await consumeUsage(userId, FEATURE, limit);
    return { ...r, adminBypass: false, replay: false };
  }

  const today = todayUTC();
  const key = "osce_cid:" + consultationId;
  const created = await insertRow(userId, key, 0, today);

  if (created === "exists") {
    // Same consultation presented again. Wait briefly if the first request is still deciding.
    let row = null;
    for (let i = 0; i < 6; i++) {
      row = await readRow(userId, key, today);
      if (!row || (row.count ?? 0) >= 1) break;
      await sleep(250);
    }
    const counter = await readRow(userId, FEATURE, today);
    const used = counter?.count ?? 0;
    if (!row) return { allowed: false, used, limit, remaining: Math.max(0, limit - used), adminBypass: false, replay: true }; // first attempt was refused
    return { allowed: true, used, limit, remaining: Math.max(0, limit - used), adminBypass: false, replay: true };       // already charged
  }

  // First time this consultation id is seen → charge exactly once.
  const marker = await readRow(userId, key, today);
  let r;
  try { r = await consumeUsage(userId, FEATURE, limit); }
  catch (e) { if (marker) await deleteRow(marker.id); throw e; }
  if (!r.allowed) { if (marker) await deleteRow(marker.id); return { ...r, adminBypass: false, replay: false }; }
  try { if (marker) await patchCount(marker.id, 1); }
  catch (e) { console.error("[usage] could not mark consultation as charged (charge stands):", e.message); }
  return { ...r, adminBypass: false, replay: false };
}

/**
 * Check AND charge in one atomic step (used at station start).
 * Admin users bypass. Throws on backend failure (caller must deny).
 */
export async function chargeUsage(userId, feature) {
  if (userId && isAdminUser(userId)) {
    console.log(`[usage] Admin bypass — ${feature} — user: ${userId}`);
    return { allowed: true, used: 0, limit: null, remaining: null, adminBypass: true };
  }
  const limit = DAILY_LIMITS[feature] ?? 5;
  const r = await consumeUsage(userId, feature, limit);
  return { ...r, adminBypass: false };
}

// ── Server-side station guard ────────────────────────────────────────────────
// osce_msg / osce_completed_station / osce_score carry no daily limit of their own,
// so without this a client could skip osce_start_station and use them for free.
const START_KEY = "osce_start_station";
const STATION_GUARD = {
  osce_msg:               { key: null,             perStation: null },
  osce_completed_station: { key: "guard_feedback", perStation: 10 },
  osce_score:             { key: "guard_score",    perStation: 10 },
};
export function isStationGuarded(feature) { return Object.prototype.hasOwnProperty.call(STATION_GUARD, feature); }

/**
 * Returns { allowed, code?, reason? }. Throws on backend failure (caller must deny).
 *  - no station started today          → STATION_NOT_STARTED
 *  - feedback/score allowance exhausted → STATION_CALL_LIMIT
 * Feedback/score calls are charged up-front against a ceiling of
 * (stations started today × perStation); the generous ceiling keeps legitimate
 * retries free while capping scripted abuse. Admins bypass.
 */
export async function guardStationCall(userId, feature) {
  if (userId && isAdminUser(userId)) return { allowed: true, adminBypass: true };
  const g = STATION_GUARD[feature];
  if (!g) return { allowed: true };
  requireConfig();
  const started = (await readRow(userId, START_KEY, todayUTC()))?.count ?? 0;
  if (started < 1) {
    return { allowed: false, code: "STATION_NOT_STARTED", reason: "No OSCE station has been started today." };
  }
  if (!g.key) return { allowed: true, started };
  const r = await consumeUsage(userId, g.key, started * g.perStation);
  if (!r.allowed) {
    return { allowed: false, code: "STATION_CALL_LIMIT", reason: "Too many scoring/feedback requests for today's stations." };
  }
  return { allowed: true, started };
}

/**
 * Returns { allowed, used, limit, remaining, adminBypass }
 */
export async function checkUsage(userId, feature) {
  // Admin bypass — unlimited for testing accounts
  if (userId && isAdminUser(userId)) {
    console.log(`[usage] Admin bypass — ${feature} — user: ${userId}`);
    return { allowed: true, used: 0, limit: null, remaining: null, adminBypass: true };
  }

  // Missing config must never silently disable limits — deny (callers map a throw to 503).
  requireConfig();

  const limit = DAILY_LIMITS[feature] ?? 5;
  const today = todayUTC();

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/ai_usage?user_id=eq.${encodeURIComponent(userId)}&feature=eq.${encodeURIComponent(feature)}&usage_date=eq.${today}&select=count`,
    { headers: headers() }
  );

  if (!res.ok) throw new Error(`Usage check HTTP ${res.status}`);

  const rows      = await res.json();
  const used      = rows?.[0]?.count ?? 0;
  const remaining = Math.max(0, limit - used);

  return { allowed: used < limit, used, limit, remaining, adminBypass: false };
}

/**
 * Atomically increments the usage counter (insert-or-increment, compare-and-set).
 * No-op for admin users. THROWS if the counter could not be written.
 */
export async function incrementUsage(userId, feature) {
  if (userId && isAdminUser(userId)) return; // admin bypass
  await consumeUsage(userId, feature, null);
}

/**
 * Reset a user's daily counter for a feature (admin/testing tool).
 * Called by /api/admin-reset — never from production user flows.
 */
export async function resetUsage(userId, feature) {
  if (!SUPABASE_URL || !SUPABASE_KEY) return { ok: true, note: "no-op (no Supabase config)" };

  const today = todayUTC();
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/ai_usage?user_id=eq.${userId}&feature=eq.${encodeURIComponent(feature)}&usage_date=eq.${today}`,
    { method: "DELETE", headers: { ...headers(), "Prefer": "return=minimal" } }
  );
  return { ok: res.ok, status: res.status };
}
