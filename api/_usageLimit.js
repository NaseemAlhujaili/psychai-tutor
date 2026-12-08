/**
 * Shared usage-limit utilities — used by all AI API routes.
 * Uses Supabase REST API with the service-role key (server-side only).
 *
 * Station limit design:
 *   - The counter is charged when the student STARTS a station (osce_start_station),
 *     not when they receive feedback. This guarantees that any station that was
 *     started always receives its full AI assessment, regardless of daily limit.
 *   - Retrying failed feedback for an already-started station is always free.
 *   - osce_completed_station (feedback generation) is NOT limited — the gate is
 *     at station start, so feedback calls never hit a wall after the work is done.
 */

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const DAILY_LIMITS = {
  osce_start_station:     3,   // 3 OSCE stations per day (charged at Start, not at feedback)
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
function isAdminUser(userId) {
  const admins = process.env.ADMIN_USER_IDS ?? "";
  if (!admins.trim()) return false;
  return admins.split(",").map(s => s.trim()).includes(userId);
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

  // Dev / missing-config fallback — allow everything
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    const lim = DAILY_LIMITS[feature] ?? 5;
    return { allowed: true, used: 0, limit: lim, remaining: lim, adminBypass: false };
  }

  const limit = DAILY_LIMITS[feature] ?? 5;
  const today = todayUTC();

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/ai_usage?user_id=eq.${userId}&feature=eq.${encodeURIComponent(feature)}&usage_date=eq.${today}&select=count`,
    { headers: headers() }
  );

  if (!res.ok) throw new Error(`Usage check HTTP ${res.status}`);

  const rows      = await res.json();
  const used      = rows?.[0]?.count ?? 0;
  const remaining = Math.max(0, limit - used);

  return { allowed: used < limit, used, limit, remaining, adminBypass: false };
}

/**
 * Atomically upserts (insert or increment) the usage counter.
 * No-op for admin users.
 */
export async function incrementUsage(userId, feature) {
  if (!SUPABASE_URL || !SUPABASE_KEY) return;
  if (userId && isAdminUser(userId)) return; // admin bypass

  const today = todayUTC();
  const now   = new Date().toISOString();

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/ai_usage?user_id=eq.${userId}&feature=eq.${encodeURIComponent(feature)}&usage_date=eq.${today}&select=id,count`,
    { headers: headers() }
  );

  const rows = res.ok ? await res.json() : [];

  if (rows.length === 0) {
    await fetch(`${SUPABASE_URL}/rest/v1/ai_usage`, {
      method:  "POST",
      headers: { ...headers(), "Prefer": "return=minimal" },
      body: JSON.stringify({
        user_id:    userId,
        feature,
        usage_date: today,
        count:      1,
        created_at: now,
        updated_at: now,
      }),
    });
  } else {
    const { id, count } = rows[0];
    await fetch(`${SUPABASE_URL}/rest/v1/ai_usage?id=eq.${id}`, {
      method:  "PATCH",
      headers: { ...headers(), "Prefer": "return=minimal" },
      body: JSON.stringify({ count: (count ?? 0) + 1, updated_at: now }),
    });
  }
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
