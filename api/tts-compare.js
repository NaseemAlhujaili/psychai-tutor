/**
 * /api/tts-compare — ADMIN-ONLY audio comparison: ElevenLabs Multilingual v2 vs Flash v2.5.
 *
 * Uses the SAME Arabic voice IDs, voice settings and text rules as production (/api/tts) and a fixed list of sample
 * sentences, so the only difference between the two clips of a pair is the model. Nothing here changes the model used by
 * the app (production uses eleven_flash_v2_5 since the listening test was approved).
 *
 *   GET  → { samples, models, voices, estimate, budget }       (no ElevenLabs credits spent)
 *   POST { sampleId, voice: "male"|"female", model: "multilingual"|"flash" }
 *        → { audioBase64, mime, chars, credits, ttfbMs, totalMs, ... }   (spends credits; counted in the monthly budget)
 *
 * SECURITY: Supabase JWT + ADMIN_USER_IDS only. Sample text is fixed server-side (no arbitrary text → no arbitrary spend).
 * The monthly budget guard applies here too.
 */
import { isAdminUser } from "./_usageLimit.js";
import { ARABIC_VOICES, ARABIC_VOICE_SETTINGS } from "./tts.js";
import { estimateCredits, reserveCredits, releaseCredits, settleCredits, budgetStatus } from "./_ttsBudget.js";

const MODELS = { multilingual: "eleven_multilingual_v2", flash: "eleven_flash_v2_5" };

// Short Saudi-dialect patient lines, one per clinical register (neutral, guarded, low mood, elevated, ashamed).
export const COMPARE_SAMPLES = [
  { id: 1, register: "Neutral / opening",   text: "السلام عليكم دكتور، أنا جاي لك لأني ما عاد أقدر أنام ولا آكل زين." },
  { id: 2, register: "Guarded / suspicious", text: "أحس إن الناس كلهم يراقبوني، حتى جيراني يسمعون كل شي أقوله." },
  { id: 3, register: "Low mood",             text: "والله ما أدري وش فيني يا دكتور، كل شي ثقيل علي وما أحس بأي شي حلو." },
  { id: 4, register: "Elevated / energetic", text: "أنا بخير تمام! ما فيني شي، وعندي أفكار كبيرة ومشاريع بتغير حياتي!" },
  { id: 5, register: "Ashamed / hesitant",   text: "ودي أخبرك بشي، بس أستحي… أفكر بأشياء غريبة وما أقدر أوقفها." },
];

async function verifyUser(authHeader) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  try {
    const r = await fetch(`${url}/auth/v1/user`, { headers: { "apikey": anon, "Authorization": "Bearer " + authHeader.slice(7) } });
    if (!r.ok) return null;
    return (await r.json())?.id ?? null;
  } catch (e) { console.error("[tts-compare] verifyUser error:", e.message); return null; }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "GET or POST only" });

  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: "Unauthorized. Log in to the app first." });
  if (!isAdminUser(userId)) return res.status(403).json({ error: "Forbidden. Admin access only." });

  if (req.method === "GET") {
    const chars = COMPARE_SAMPLES.reduce((n, x) => n + x.text.length, 0);
    const credits = (model) => COMPARE_SAMPLES.reduce((n, x) => n + estimateCredits(x.text.length, model), 0) * 2; // 2 voices
    let budget; try { budget = await budgetStatus(); } catch (e) { budget = { error: e.message }; }
    return res.status(200).json({
      samples: COMPARE_SAMPLES, models: MODELS, voices: ARABIC_VOICES,
      estimate: {
        charsPerVoicePerModel: chars,
        multilingualCreditsAllSamplesBothVoices: credits(MODELS.multilingual),
        flashCreditsAllSamplesBothVoices:        credits(MODELS.flash),
      },
      budget,
    });
  }

  const body = req.body ?? {};
  const sample  = COMPARE_SAMPLES.find(x => x.id === Number(body.sampleId));
  const voiceId = ARABIC_VOICES[body.voice];
  const modelId = MODELS[body.model];
  if (!sample || !voiceId || !modelId) return res.status(400).json({ error: "sampleId, voice (male|female) and model (multilingual|flash) are required" });
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "ELEVENLABS_API_KEY not configured" });

  const estimate = estimateCredits(sample.text.length, modelId);
  let reservation;
  try { reservation = await reserveCredits(userId, estimate); }
  catch (e) { return res.status(503).json({ error: "Budget ledger unavailable: " + e.message, code: "TTS_UNAVAILABLE" }); }
  if (!reservation.allowed) return res.status(429).json({ error: "Monthly voice budget guard is active — no credits spent.", code: "TTS_QUOTA_EXCEEDED", reason: reservation.reason });

  let settled = false;
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 25_000);
  try {
    const t0 = Date.now();
    const elRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "xi-api-key": apiKey, "Accept": "audio/mpeg" },
      body: JSON.stringify({ text: sample.text, model_id: modelId, voice_settings: ARABIC_VOICE_SETTINGS }),
    });
    const ttfbMs = Date.now() - t0;
    if (!elRes.ok) {
      let detail = "HTTP " + elRes.status; try { detail = JSON.stringify(await elRes.json()).slice(0, 300); } catch (_) {}
      return res.status(502).json({ error: "ElevenLabs error", detail, code: "TTS_UNAVAILABLE" });
    }
    const buf = Buffer.from(await elRes.arrayBuffer());
    const totalMs = Date.now() - t0;
    const credits = await settleCredits(userId, estimate, elRes.headers.get("character-cost"));
    settled = true;
    return res.status(200).json({
      sampleId: sample.id, voice: body.voice, model: modelId, chars: sample.text.length, credits,
      ttfbMs, totalMs, bytes: buf.length, mime: "audio/mpeg", audioBase64: buf.toString("base64"),
    });
  } catch (e) {
    return res.status(e.name === "AbortError" ? 504 : 500).json({ error: "TTS compare error: " + e.message, code: "TTS_UNAVAILABLE" });
  } finally {
    clearTimeout(timer);
    if (!settled) await releaseCredits(userId, estimate);
  }
}
