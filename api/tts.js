/**
 * /api/tts.js — ElevenLabs Text-to-Speech for PsychAI Tutor
 *
 * Migrated from OpenAI tts-1 (shutdown Jan 6 2027) → ElevenLabs
 *
 * Security:
 *   - ELEVENLABS_API_KEY stays server-side only. Never exposed to browser.
 *   - OPENAI_API_KEY kept for api/ai.js — not used here.
 *   - Supabase JWT verified on every request.
 *   - Audio is never stored — streamed directly to the client.
 *
 * Models:
 *   - eleven_flash_v2_5       → PRODUCTION (approved Dec 2026 after A/B listening test): low latency, 0.5 credit/char
 *   - eleven_multilingual_v2  → previous model, 1 credit/char (kept for the admin comparison page only)
 *   Both support Arabic (Saudi Arabia / UAE) and English.
 *
 * Fallback:
 *   - On quota exceeded (402/429) or service error (5xx), returns JSON
 *     { error, code: "TTS_QUOTA_EXCEEDED" | "TTS_UNAVAILABLE" }
 *   - Frontend catches these codes and falls back to browser speechSynthesis.
 *
 * Usage limits:
 *   - Hard cap: MAX_TTS_CHARS (500 chars) per request
 *   - Soft cap: 200 TTS calls/day per user via _usageLimit.js (feature key "tts")
 *     Admin users in ADMIN_USER_IDS are exempt from the daily cap.
 */

import { chargeUsage } from "./_usageLimit.js";
import { estimateCredits, reserveCredits, releaseCredits, settleCredits } from "./_ttsBudget.js";

const ELEVENLABS_KEY = process.env.ELEVENLABS_API_KEY;
const SUPABASE_URL   = process.env.SUPABASE_URL;
const SUPABASE_ANON  = process.env.SUPABASE_ANON_KEY;

// ── Model selection ───────────────────────────────────────────────────────────
// Production model: eleven_flash_v2_5 (approved by Dr. Alhujaili after the Multilingual v2 vs Flash v2.5 listening test).
// Costs 0.5 credit per character (half of eleven_multilingual_v2), and supports Arabic and English.
// The monthly budget guard (_ttsBudget.js) derives its credit estimate from this model id, and settles to the actual
// cost reported by ElevenLabs. Voice IDs and voice settings are unchanged.
const TTS_MODEL    = "eleven_flash_v2_5";

const MAX_TTS_CHARS      = 500;   // hard per-request cap (chars billed by ElevenLabs)
// Daily TTS cap is now defined in _usageLimit.js DAILY_LIMITS["tts"] = 200
// Admin users (ADMIN_USER_IDS env var) are exempt from this cap automatically.
const TIMEOUT_MS         = 20_000;

// ── Voice IDs ─────────────────────────────────────────────────────────────────
//
// IMPORTANT — ElevenLabs default voice access policy (March 2026 change):
//   Default/legacy voices (Rachel, Bella, Elli, etc.) are ONLY available on
//   accounts created before March 2026. Newer accounts get a 404 on those IDs.
//
//   The voices below use the PROFESSIONAL VOICE LIBRARY which is accessible
//   on ALL plans including Starter. These IDs were verified December 2026.
//
// English voices — professional library, accessible on all plans:
//   Psychosis  → "Bill"      (pqHfZKP75CvOlQylNhV4) male, calm, grounded
//   Depression → "Sarah"     (EXAVITQu4vr4xnSDxMaL) female, warm, subdued
//   Mania      → "Charlie"   (IKne3meq5aSn9XLyUdCD) male, energetic, upbeat
//   OCD        → "Laura"     (FGY2WhTYpPnrIDTdsKH5) female, clear, slightly tense
//   Anxiety    → "Laura"     (FGY2WhTYpPnrIDTdsKH5) female, clear, slightly anxious
//   default    → "Brian"     (nPczCjzI2devNBz1zQrb) male, neutral, professional
//
// Arabic voices — gender-aware, both added to Dr. Alhujaili's ElevenLabs library Dec 2026:
//   Arabic male (zTcRBBu6y4yOo0AlR0sj) replaced Dec 2026 (prev: Saud i0C58EFvZkI35QNzYnVv)
//   "Lina"     (XgwA88S7GusfDYlhZ3jt) female, natural Saudi female voice
//   Auto-selected based on patient.gender (from STATION_AGE_RANGES in App.jsx).
//
// To browse all voices available on your account:
//   GET https://api.elevenlabs.io/v1/voices
//   Header: xi-api-key: YOUR_KEY
//
// To add more Arabic voices, browse: https://elevenlabs.io/voice-library
// and filter by Language: Arabic, Accent: Saudi

const ENGLISH_VOICE_MAP = {
  Psychosis:  "pqHfZKP75CvOlQylNhV4",  // Bill    — male, calm, grounded
  Depression: "EXAVITQu4vr4xnSDxMaL",  // Sarah   — female, warm, subdued
  Mania:      "IKne3meq5aSn9XLyUdCD",  // Charlie — male, energetic, upbeat
  OCD:        "FGY2WhTYpPnrIDTdsKH5",  // Laura   — female, clear, slightly tense
  Anxiety:    "FGY2WhTYpPnrIDTdsKH5",  // Laura   — female, clear, anxious
  default:    "nPczCjzI2devNBz1zQrb",  // Brian   — male, neutral, professional
};

// Voice settings per station — ElevenLabs: stability 0–1, similarity_boost 0–1
// Higher stability = more consistent/flat; lower = more expressive/varied
const ENGLISH_VOICE_SETTINGS = {
  Psychosis:  { stability: 0.75, similarity_boost: 0.65, style: 0.10, use_speaker_boost: true },
  Depression: { stability: 0.70, similarity_boost: 0.75, style: 0.05, use_speaker_boost: true },
  Mania:      { stability: 0.30, similarity_boost: 0.70, style: 0.45, use_speaker_boost: true },
  OCD:        { stability: 0.60, similarity_boost: 0.75, style: 0.20, use_speaker_boost: true },
  Anxiety:    { stability: 0.55, similarity_boost: 0.75, style: 0.25, use_speaker_boost: true },
  default:    { stability: 0.65, similarity_boost: 0.75, style: 0.00, use_speaker_boost: true },
};

// Arabic voices — gender-aware, both added to account library by Dr. Alhujaili Dec 2026
//   Male:   (zTcRBBu6y4yOo0AlR0sj) — Arabic male (replaced Dec 2026)
//   Female: Lina  (XgwA88S7GusfDYlhZ3jt) — natural Saudi female voice
// Selection is automatic based on the patient's gender (passed as body.gender).
// Both must be added to your ElevenLabs Voice Library for the API to access them.
export const ARABIC_VOICES = {
  male:   "zTcRBBu6y4yOo0AlR0sj",  // New Arabic male voice (Dec 2026)
  female: "XgwA88S7GusfDYlhZ3jt",  // Lina — Saudi female, natural
};
// Gender-appropriate English voices (Medical Student AND Trainee). The original Depression (Tariq) and Anxiety (Mohammed)
// patients are MALE, but the category map above gives those categories female voices. When the patient is male and the
// category voice is female, use an EXISTING male voice instead. No new voice IDs; female patients keep their voices.
const FEMALE_ENGLISH_VOICES = new Set(["EXAVITQu4vr4xnSDxMaL", "FGY2WhTYpPnrIDTdsKH5"]); // Sarah, Laura
const MALE_ENGLISH_VOICE = {
  Depression: "pqHfZKP75CvOlQylNhV4",  // Bill  — male, calm, grounded (existing)
  Anxiety:    "nPczCjzI2devNBz1zQrb",  // Brian — male, neutral, professional (existing)
};
function englishVoiceFor(category, gender) {
  const mapped = ENGLISH_VOICE_MAP[category] || ENGLISH_VOICE_MAP.default;
  if (gender === "male" && FEMALE_ENGLISH_VOICES.has(mapped)) return MALE_ENGLISH_VOICE[category] || ENGLISH_VOICE_MAP.default;
  return mapped;
}
export const ARABIC_VOICE_SETTINGS = { stability: 0.70, similarity_boost: 0.80, style: 0.10, use_speaker_boost: true };

// ── Auth ──────────────────────────────────────────────────────────────────────
async function verifyUser(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const r = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { "apikey": SUPABASE_ANON, "Authorization": "Bearer " + token },
    });
    if (!r.ok) return null;
    const d = await r.json();
    return d && d.id ? d.id : null;
  } catch (e) {
    console.error("[tts] verifyUser error:", e.message);
    return null;
  }
}

// Daily TTS cap is enforced via _usageLimit.js (feature key "tts").
// DAILY_LIMITS["tts"] = 200 — admin users (ADMIN_USER_IDS) are exempt.

// ── Sentence-boundary truncation ──────────────────────────────────────────────
// Trims to a natural break within maxChars, preserving Arabic punctuation.
function shortenForSpeech(text, maxChars, isArabic) {
  if (!text || text.length <= maxChars) return text;
  const truncated = text.slice(0, maxChars);

  const endings = isArabic
    ? ["؟ ", "! ", ". ", "، "]   // ؟  !  .  ،
    : [". ", "! ", "? "];

  let lastBoundary = -1;
  for (const e of endings) {
    const idx = truncated.lastIndexOf(e);
    if (idx > lastBoundary) lastBoundary = idx;
  }

  if (lastBoundary > maxChars * 0.4) {
    return truncated.slice(0, lastBoundary + 1).trimEnd();
  }

  const lastSpace = truncated.lastIndexOf(" ");
  return lastSpace > 0 ? truncated.slice(0, lastSpace) + "…" : truncated;
}

// ── Main handler ──────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  // OPTIONS doubles as a free warm-up ping from the client (wakes this function + opens the connection). No auth, no credits.
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")    return res.status(405).json({ error: "Method not allowed" });

  // Per-stage timing → `Server-Timing` response header + one log line (browser DevTools → Network → Timing).
  const t0 = Date.now(); const tm = {}; let tLast = t0;
  const lap = (name) => { const n = Date.now(); tm[name] = n - tLast; tLast = n; };

  // 1. Auth — Supabase JWT required
  const userId = await verifyUser(req.headers.authorization);
  lap("auth");
  if (!userId) {
    console.error("[tts] Unauthenticated request");
    return res.status(401).json({ error: "Authentication required" });
  }

  // 2. Parse and validate body
  const body     = req.body ?? {};
  const text     = typeof body.text     === "string" ? body.text.trim() : "";
  const category = typeof body.category === "string" ? body.category    : "default";
  const lang     = typeof body.lang     === "string" ? body.lang        : "en";
  const gender   = typeof body.gender   === "string" ? body.gender      : "male";
  const level    = typeof body.level    === "string" ? body.level       : "student";
  const isArabic = lang === "ar";

  if (!text) {
    return res.status(400).json({ error: "text is required" });
  }

  // 3. API key check — return fallback code if not configured
  if (!ELEVENLABS_KEY) {
    console.error("[tts] ELEVENLABS_API_KEY not configured");
    return res.status(503).json({
      error: "TTS not configured",
      code:  "TTS_UNAVAILABLE",
    });
  }

  // 4. Pre-flight checks. They are independent of each other, so they run IN PARALLEL (previously they ran one after another,
  //    ≈ 7 sequential database round trips before ElevenLabs was even called). Every check is still enforced and fails closed:
  //    a) daily per-user voice cap — atomic check-and-count (admins in ADMIN_USER_IDS bypass this one only),
  //    b) platform-wide MONTHLY ElevenLabs credit budget — reserve → verify total (applies to every account, admins included).
  //    If either refuses or errors, the other's reservation is released and no ElevenLabs credit is spent.
  const spokenText = shortenForSpeech(text, MAX_TTS_CHARS, isArabic);
  const estimate   = estimateCredits(spokenText.length, TTS_MODEL);
  const [dailyR, budgetR] = await Promise.allSettled([chargeUsage(userId, "tts"), reserveCredits(userId, estimate)]);
  lap("preflight");

  const budgetReserved = budgetR.status === "fulfilled" && budgetR.value.allowed === true;
  const failClosed = (why, err) => {
    console.error("[tts] " + why + " (failing closed → browser speech):", err?.message ?? err);
    return res.status(503).json({
      error: "Voice service is temporarily unavailable. Voice will use browser speech instead.",
      code:  "TTS_UNAVAILABLE",
    });
  };
  if (dailyR.status === "rejected") {
    if (budgetReserved) await releaseCredits(userId, estimate);
    return failClosed("Usage check error", dailyR.reason);
  }
  let usageResult = dailyR.value;
  if (!usageResult.allowed) {
    if (budgetReserved) await releaseCredits(userId, estimate);
    console.warn("[tts] Daily TTS cap reached for user:", userId, "| used:", usageResult.used, "| limit:", usageResult.limit);
    return res.status(429).json({
      error: `Daily voice limit reached (${usageResult.limit} per day). Voice will use browser speech instead.`,
      code:  "TTS_QUOTA_EXCEEDED",
      used:  usageResult.used,
      limit: usageResult.limit,
    });
  }
  if (budgetR.status === "rejected") return failClosed("Budget ledger error", budgetR.reason);
  const reservation = budgetR.value;
  if (!reservation.allowed) {
    console.warn("[tts] Monthly ElevenLabs budget guard — voice paused | reason:", reservation.reason, "| used:", reservation.total, "| stop at:", reservation.threshold, "| budget:", reservation.budget);
    return res.status(429).json({
      error:  "Monthly voice budget reached. Voice will use browser speech instead.",
      code:   "TTS_QUOTA_EXCEEDED",
      reason: reservation.reason,
    });
  }
  let creditsSettled = false;

  // 5. Select voice and settings
  //    Arabic: gender-aware — Saud (male) or Lina (female) based on patient profile
  //    English: station-aware — Bill/Charlie/Sarah/Laura/Brian based on OSCE category
  const voiceId       = isArabic
    ? (ARABIC_VOICES[gender] ?? ARABIC_VOICES.male)
    : englishVoiceFor(category, gender);
  const voiceSettings = isArabic ? ARABIC_VOICE_SETTINGS : (ENGLISH_VOICE_SETTINGS[category] ?? ENGLISH_VOICE_SETTINGS.default);

  console.log(
    "[tts] model=" + TTS_MODEL +
    " | voiceId=" + voiceId +
    " | lang=" + lang +
    " | gender=" + gender +
    " | category=" + category +
    " | chars=" + spokenText.length + "/" + text.length +
    " | level=" + level +
    " | user_tts_today=" + usageResult.used +
    " | text[0:80]=" + spokenText.slice(0, 80).replace(/\n/g, " ")
  );

  // 6. Call ElevenLabs TTS API
  //    Endpoint: POST /v1/text-to-speech/{voice_id}
  //    Returns:  audio/mpeg bytes directly
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const elRes = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method:  "POST",
        signal:  controller.signal,
        headers: {
          "Content-Type": "application/json",
          "xi-api-key":   ELEVENLABS_KEY,
          // Request mp3_44100_128 for clinical-quality audio;
          // pcm_16000 would be lower latency but loses quality
          "Accept":       "audio/mpeg",
        },
        body: JSON.stringify({
          text:           spokenText,
          model_id:       TTS_MODEL,
          voice_settings: voiceSettings,
          // output_format defaults to mp3_44100_128 when Accept: audio/mpeg
        }),
      }
    );

    clearTimeout(timer);

    // Handle ElevenLabs error responses
    if (!elRes.ok) {
      let errDetail = "HTTP " + elRes.status;
      try {
        const errBody = await elRes.json();
        errDetail = JSON.stringify(errBody).slice(0, 400);
      } catch (_) {}

      console.error("[tts] ElevenLabs error — status:", elRes.status, "| voice:", voiceId, "| body:", errDetail);

      // Quota / billing errors — tell client to use browser fallback
      if (elRes.status === 402 || elRes.status === 429) {
        return res.status(429).json({
          error:  "Voice quota exceeded. Using browser speech instead.",
          code:   "TTS_QUOTA_EXCEEDED",
          detail: errDetail,
        });
      }

      // 401 — API key invalid or missing
      if (elRes.status === 401) {
        console.error("[tts] 401 Unauthorized — check ELEVENLABS_API_KEY in Vercel env vars for migration/jan2027 branch");
        return res.status(503).json({
          error:  "TTS authentication failed — check ELEVENLABS_API_KEY",
          code:   "TTS_UNAVAILABLE",
          detail: "HTTP 401 from ElevenLabs",
        });
      }

      // Voice ID not found — voice not added to account, or wrong ID
      // Fix: visit https://elevenlabs.io/voice-library, find the voice, click "Add to My Voices"
      if (elRes.status === 404) {
        console.error(
          "[tts] 404 Voice not found:", voiceId,
          "| To fix: visit https://elevenlabs.io/voice-library",
          "| Search for the voice, click 'Add to My Voices', then it becomes accessible via API.",
          "| Arabic voices require this step — they are not auto-added on account creation."
        );
        return res.status(503).json({
          error:  "Voice not available. Add it at elevenlabs.io/voice-library then retry.",
          code:   "TTS_UNAVAILABLE",
          voiceId,
          detail: errDetail,
        });
      }

      // Other ElevenLabs errors — transient, client should retry once then fallback
      return res.status(502).json({
        error:  "TTS generation failed",
        code:   "TTS_UNAVAILABLE",
        detail: errDetail,
        status: elRes.status,
      });
    }

    // 7. Return the audio. (ElevenLabs is called non-streaming: the full clip is generated before the first byte arrives;
    //    Flash v2.5 generates faster than real time, so the buffered download is a small part of the total — see the
    //    Server-Timing header. The client cannot start progressive playback on iPhone Safari anyway.)
    const audioArrayBuffer = await elRes.arrayBuffer();
    const audioBuffer      = Buffer.from(audioArrayBuffer);
    lap("elevenlabs");
    const actualCost = elRes.headers.get("character-cost");
    creditsSettled = true; // from here the reservation stands (estimate, or the actual cost once settled below)

    console.log("[tts] Success — bytes:", audioBuffer.length, "| voice:", voiceId, "| lang:", lang);

    const timing = `auth;dur=${tm.auth}, preflight;dur=${tm.preflight}, elevenlabs;dur=${tm.elevenlabs}, total;dur=${Date.now() - t0}`;
    console.log("[tts-timing]", timing, "| chars=" + spokenText.length, "| bytes=" + audioBuffer.length);
    res.setHeader("Content-Type",   "audio/mpeg");
    res.setHeader("Content-Length", audioBuffer.length);
    res.setHeader("Cache-Control",  "no-store");
    res.setHeader("Server-Timing",  timing);
    // Expose quota info to client for optional display
    res.setHeader("X-TTS-Used",    String(usageResult.used));
    res.setHeader("X-TTS-Limit",   String(usageResult.limit ?? 200));
    res.status(200).end(audioBuffer);

    // Replace the estimate with the actual credits ElevenLabs charged (header `character-cost`) AFTER the audio has been
    // sent, so the two ledger round trips no longer delay playback. If the runtime stops before this finishes, the
    // reservation simply stays at the (slightly conservative) estimate.
    await settleCredits(userId, estimate, actualCost);
    return;

  } catch (err) {
    clearTimeout(timer);
    if (err.name === "AbortError") {
      console.error("[tts] Timed out after", TIMEOUT_MS, "ms");
      return res.status(504).json({
        error: "TTS request timed out. Using browser speech instead.",
        code:  "TTS_UNAVAILABLE",
      });
    }
    console.error("[tts] Unexpected error:", err.message);
    return res.status(500).json({
      error: "TTS error: " + err.message,
      code:  "TTS_UNAVAILABLE",
    });
  } finally {
    // Any path that did not deliver audio (ElevenLabs error, timeout, crash) gives the reservation back.
    if (!creditsSettled) await releaseCredits(userId, estimate);
  }
}
