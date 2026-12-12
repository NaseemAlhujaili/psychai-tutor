/**
 * GET /api/tts-check — Voice ID verification for PsychAI Tutor
 *
 * Checks that every configured ElevenLabs voice ID is accessible on the
 * account linked to ELEVENLABS_API_KEY.
 *
 * SECURITY: ADMIN ONLY — requires a valid Supabase JWT (Authorization: Bearer <token>)
 * whose user id is listed in ADMIN_USER_IDS. Query-parameter secrets are not accepted.
 */

import { isAdminUser } from "./_usageLimit.js";
import { budgetStatus } from "./_ttsBudget.js";

const ELEVENLABS_KEY = process.env.ELEVENLABS_API_KEY;
const SUPABASE_URL   = process.env.SUPABASE_URL;
const SUPABASE_ANON  = process.env.SUPABASE_ANON_KEY;

const VOICES_TO_CHECK = {
  "Arabic — male (new Dec 2026)":  "zTcRBBu6y4yOo0AlR0sj",
  "Arabic — Lina (female)":        "XgwA88S7GusfDYlhZ3jt",
  "English — Bill (Psychosis)":    "pqHfZKP75CvOlQylNhV4",
  "English — Sarah (Depression)":  "EXAVITQu4vr4xnSDxMaL",
  "English — Charlie (Mania)":     "IKne3meq5aSn9XLyUdCD",
  "English — Laura (OCD/Anxiety)": "FGY2WhTYpPnrIDTdsKH5",
  "English — Brian (default)":     "nPczCjzI2devNBz1zQrb",
};

async function verifyUser(authHeader) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { "apikey": SUPABASE_ANON, "Authorization": `Bearer ${token}` },
    });
    if (!r.ok) return null;
    const d = await r.json();
    return d?.id ?? null;
  } catch (e) {
    console.error("[tts-check] verifyUser error:", e.message);
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET")    return res.status(405).json({ error: "GET only" });

  // ── Auth: admin only (Supabase JWT whose user id is in ADMIN_USER_IDS). No query-parameter secrets. ──
  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: "Unauthorized. Log in to the app first." });
  if (!isAdminUser(userId)) {
    console.warn("[tts-check] non-admin access refused — user:", userId);
    return res.status(403).json({ error: "Forbidden. Admin access only." });
  }

  if (!ELEVENLABS_KEY) {
    return res.status(503).json({
      ok: false,
      error: "ELEVENLABS_API_KEY not configured in Vercel environment variables.",
    });
  }

  const results = {};
  const errors  = [];

  await Promise.all(
    Object.entries(VOICES_TO_CHECK).map(async ([label, voiceId]) => {
      try {
        const r = await fetch(`https://api.elevenlabs.io/v1/voices/${voiceId}`, {
          headers: { "xi-api-key": ELEVENLABS_KEY },
        });
        if (r.ok) {
          const data = await r.json();
          results[label] = { ok: true, voiceId, name: data.name ?? "(unnamed)", labels: data.labels ?? {} };
        } else {
          let detail = "HTTP " + r.status;
          try { detail = JSON.stringify(await r.json()).slice(0, 200); } catch (_) {}
          results[label] = { ok: false, voiceId, status: r.status, detail };
          errors.push(`${label} (${voiceId}): ${detail}`);
        }
      } catch (e) {
        results[label] = { ok: false, voiceId, error: e.message };
        errors.push(`${label} (${voiceId}): ${e.message}`);
      }
    })
  );

  const allOk   = errors.length === 0;
  const summary = allOk
    ? `All ${Object.keys(VOICES_TO_CHECK).length} voices accessible ✅`
    : `${errors.length} voice(s) failed ❌`;

  console.log("[tts-check]", summary, errors.length > 0 ? errors : "");

  // Monthly ElevenLabs credit budget (server-side ledger) — read-only status for the admin.
  let budget;
  try { budget = await budgetStatus(); } catch (e) { budget = { error: "Budget ledger unavailable: " + e.message }; }

  return res.status(allOk ? 200 : 207).json({
    ok: allOk,
    summary,
    budget,
    results,
    hint: allOk ? null : "For any 404: visit https://elevenlabs.io/voice-library, search for the voice, click 'Add to My Voices', then recheck.",
  });
}
