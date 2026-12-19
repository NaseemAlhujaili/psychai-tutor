/**
 * Platform-wide monthly ElevenLabs credit budget (server-side, applies to EVERY account including admins).
 *
 * Why: the ElevenLabs plan has a fixed monthly credit pool (30,000 on the current subscription). When it is gone,
 * ElevenLabs refuses requests. This guard stops spending BEFORE the pool is exhausted and the app falls back to the
 * browser's speech engine (the client already does this on TTS_QUOTA_EXCEEDED / TTS_UNAVAILABLE) — consultations never break.
 *
 * Configuration (Vercel env vars — no code change needed; read on every request):
 *   ELEVENLABS_MONTHLY_CREDIT_BUDGET   integer credits per month, default 30000
 *   ELEVENLABS_BUDGET_STOP_PERCENT     integer 1–100, default 90  → voice stops at 90% of the budget (27,000 of 30,000)
 *
 * How it tracks credits (no schema change — uses the existing `ai_usage` table):
 *   - One row per (user, feature "el_credits", usage_date = first day of the current UTC month), count = credits spent.
 *     The platform total is the sum of that month's rows.
 *   - RESERVE → CALL → SETTLE:
 *       1. before calling ElevenLabs, reserve the estimated credits on the user's row (atomic compare-and-set),
 *       2. re-read the monthly total; if it is above the stop threshold, release the reservation and refuse,
 *          so parallel requests can never push the total past the threshold (they may both be refused near the limit —
 *          conservative by design),
 *       3. after the call, replace the estimate with the ACTUAL cost reported by ElevenLabs (`character-cost` header);
 *          if the call fails, the reservation is released.
 *   - Second, independent guard: the ElevenLabs account's own usage counter (GET /v1/user/subscription, cached 60 s) —
 *     catches spend that did not go through this app (ElevenLabs web UI, other tools). Used when the key can read it.
 *   - Fail-safe: if the ledger cannot be read/written, the call throws and the caller answers TTS_UNAVAILABLE
 *     (browser speech) — it never spends credits it cannot account for.
 */

const FEATURE = "el_credits";

export const DEFAULT_MONTHLY_CREDIT_BUDGET = 30000;
export const DEFAULT_STOP_PERCENT = 90;

function envInt(name, min, max, dflt) {
  const raw = process.env[name];
  if (raw === undefined || String(raw).trim() === "") return dflt;
  const n = Number(String(raw).trim());
  return Number.isInteger(n) && n >= min && n <= max ? n : dflt;
}
export function monthlyBudget()  { return envInt("ELEVENLABS_MONTHLY_CREDIT_BUDGET", 1, 100_000_000, DEFAULT_MONTHLY_CREDIT_BUDGET); }
export function stopPercent()    { return envInt("ELEVENLABS_BUDGET_STOP_PERCENT", 1, 100, DEFAULT_STOP_PERCENT); }
export function stopThreshold()  { return Math.floor(monthlyBudget() * stopPercent() / 100); }

/** Credits per character: Multilingual v2 = 1, Flash / Turbo v2.5 = 0.5. */
export function creditsPerChar(model) { return /flash|turbo/i.test(model || "") ? 0.5 : 1; }
export function estimateCredits(chars, model) { return Math.max(1, Math.ceil(chars * creditsPerChar(model))); }

export function monthStart() { return new Date().toISOString().slice(0, 7) + "-01"; }

const supa = () => process.env.SUPABASE_URL;
const key  = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
function headers() { return { "Content-Type": "application/json", "apikey": key(), "Authorization": `Bearer ${key()}` }; }
function requireConfig() {
  if (!supa() || !key()) throw new Error("Budget ledger not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing)");
}

async function readRow(userId, month) {
  const r = await fetch(`${supa()}/rest/v1/ai_usage?user_id=eq.${encodeURIComponent(userId)}&feature=eq.${FEATURE}&usage_date=eq.${month}&select=id,count`, { headers: headers() });
  if (!r.ok) throw new Error(`Budget read HTTP ${r.status}`);
  return (await r.json())?.[0] ?? null;
}

/** Atomically add `delta` (may be negative) to this user's credit row for the month. Never goes below 0. */
async function addCredits(userId, delta) {
  requireConfig();
  const month = monthStart();
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await readRow(userId, month);
    if (!row) {
      if (delta <= 0) return 0;
      const r = await fetch(`${supa()}/rest/v1/ai_usage`, {
        method: "POST", headers: { ...headers(), "Prefer": "return=minimal" },
        body: JSON.stringify({ user_id: userId, feature: FEATURE, usage_date: month, count: delta }),
      });
      if (r.ok) return delta;
      if (r.status === 409) continue;               // another request created the row first — retry as an update
      throw new Error(`Budget insert HTTP ${r.status}`);
    }
    const next = Math.max(0, (row.count ?? 0) + delta);
    const r = await fetch(`${supa()}/rest/v1/ai_usage?id=eq.${encodeURIComponent(row.id)}&count=eq.${row.count}`, {
      method: "PATCH", headers: { ...headers(), "Prefer": "return=representation" },
      body: JSON.stringify({ count: next, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) throw new Error(`Budget update HTTP ${r.status}`);
    if ((await r.json())?.length === 1) return next; // compare-and-set succeeded
  }
  throw new Error("Budget update contention — gave up");
}

/** Sum of every user's credits for the current month. */
export async function monthlyTotal() {
  requireConfig();
  const month = monthStart(); let total = 0; const page = 1000;
  for (let offset = 0; offset < 100 * page; offset += page) {
    const r = await fetch(`${supa()}/rest/v1/ai_usage?feature=eq.${FEATURE}&usage_date=eq.${month}&select=count&limit=${page}&offset=${offset}`, { headers: headers() });
    if (!r.ok) throw new Error(`Budget sum HTTP ${r.status}`);
    const rows = await r.json();
    for (const x of rows) total += x.count ?? 0;
    if (rows.length < page) break;
  }
  return total;
}

// ── ElevenLabs account usage (second guard) ─────────────────────────────────────────────────────────────────
let subCache = null; // { at, data|null }
export function _resetSubscriptionCache() { subCache = null; }
export async function accountUsage() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return null;
  if (subCache && Date.now() - subCache.at < 60_000) return subCache.data;
  let data = null;
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": apiKey }, signal: ctrl.signal });
    if (r.ok) {
      const j = await r.json();
      if (Number.isFinite(j.character_count) && Number.isFinite(j.character_limit)) {
        data = { used: j.character_count, limit: j.character_limit, resetUnix: j.next_character_count_reset_unix ?? null, tier: j.tier ?? null };
      }
    }
  } catch (_) { /* key without permission / timeout → ledger-only mode */ }
  clearTimeout(t);
  subCache = { at: Date.now(), data };
  return data;
}

/**
 * Reserve `estimate` credits. Returns { allowed:true } or { allowed:false, reason, total, threshold }.
 * THROWS if the ledger cannot be used (caller must then fall back to browser speech).
 */
export async function reserveCredits(userId, estimate) {
  const threshold = stopThreshold();
  // The ElevenLabs account-counter lookup (cached 60 s, never throws) runs IN PARALLEL with the ledger round trips
  // instead of after them, so a cache miss no longer adds its latency to the request.
  const acctPromise = accountUsage();
  await addCredits(userId, estimate);
  let total;
  try { total = await monthlyTotal(); }
  catch (e) { await releaseCredits(userId, estimate); throw e; }
  if (total > threshold) {
    await releaseCredits(userId, estimate);
    return { allowed: false, reason: "MONTHLY_BUDGET", total: total - estimate, threshold, budget: monthlyBudget() };
  }
  const acct = await acctPromise;
  if (acct) {
    const acctThreshold = Math.floor(Math.min(monthlyBudget(), acct.limit) * stopPercent() / 100);
    if (acct.used + estimate > acctThreshold) {
      await releaseCredits(userId, estimate);
      return { allowed: false, reason: "ACCOUNT_USAGE", total: acct.used, threshold: acctThreshold, budget: monthlyBudget() };
    }
  }
  return { allowed: true, total, threshold, budget: monthlyBudget() };
}

/** Give a reservation back (failed call). Errors are logged, never thrown — the request is already being refused/failed. */
export async function releaseCredits(userId, amount) {
  try { await addCredits(userId, -amount); }
  catch (e) { console.error("[tts-budget] release failed (reservation stays counted — conservative):", e.message); }
}

/** After a successful call: replace the estimate with the actual credits ElevenLabs charged (header `character-cost`). */
export async function settleCredits(userId, estimate, actualHeader) {
  const actual = Number.parseInt(actualHeader, 10);
  const usable = Number.isFinite(actual) && actual >= 0 && actual <= estimate * 4 + 10 ? actual : estimate;
  if (subCache?.data) subCache.data.used += usable; // keep the cached account counter roughly current between refreshes
  if (usable === estimate) return usable;
  try { await addCredits(userId, usable - estimate); }
  catch (e) { console.error("[tts-budget] settle failed (estimate stays counted):", e.message); }
  return usable;
}

/** Admin-facing summary (used by /api/tts-check). */
export async function budgetStatus() {
  const [total, acct] = await Promise.all([monthlyTotal(), accountUsage()]);
  return {
    month: monthStart().slice(0, 7),
    budget: monthlyBudget(), stopPercent: stopPercent(), stopAt: stopThreshold(),
    usedByApp: total, remainingBeforeStop: Math.max(0, stopThreshold() - total),
    voiceActive: total <= stopThreshold(),
    elevenLabsAccount: acct ? { used: acct.used, limit: acct.limit, tier: acct.tier, resetUnix: acct.resetUnix } : "not readable with this API key (ledger-only mode)",
  };
}
