/**
 * /api/tts-check — Voice ID verification endpoint for PsychAI Tutor
 *
 * GET /api/tts-check
 *   Returns JSON listing every configured ElevenLabs voice ID and whether
 *   it is accessible on the current account (200 OK = accessible, else error).
 *
 * Usage: open https://<preview-url>/api/tts-check in your browser after deploy.
 * No auth required — this endpoint is read-only and reveals no secrets.
 * Remove or restrict this endpoint before going public.
 */

const ELEVENLABS_KEY = process.env.ELEVENLABS_API_KEY;

const VOICES_TO_CHECK = {
  "Arabic — male (new Dec 2026)": "zTcRBBu6y4yOo0AlR0sj",
  "Arabic — Lina (female)":  "XgwA88S7GusfDYlhZ3jt",
  "English — Bill (Psychosis)":    "pqHfZKP75CvOlQylNhV4",
  "English — Sarah (Depression)":  "EXAVITQu4vr4xnSDxMaL",
  "English — Charlie (Mania)":     "IKne3meq5aSn9XLyUdCD",
  "English — Laura (OCD/Anxiety)": "FGY2WhTYpPnrIDTdsKH5",
  "English — Brian (default)":     "nPczCjzI2devNBz1zQrb",
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET")    return res.status(405).json({ error: "GET only" });

  if (!ELEVENLABS_KEY) {
    return res.status(503).json({
      ok: false,
      error: "ELEVENLABS_API_KEY not configured in Vercel environment variables.",
      hint: "Add it at Vercel → Project → Settings → Environment Variables, scoped to migration/jan2027.",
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
          results[label] = {
            ok:      true,
            voiceId,
            name:    data.name ?? "(unnamed)",
            labels:  data.labels ?? {},
          };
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

  const allOk     = errors.length === 0;
  const summary   = allOk
    ? `All ${Object.keys(VOICES_TO_CHECK).length} voices accessible ✅`
    : `${errors.length} voice(s) failed ❌ — see results for details`;

  console.log("[tts-check]", summary, errors.length > 0 ? errors : "");

  return res.status(allOk ? 200 : 207).json({
    ok:      allOk,
    summary,
    results,
    hint:    allOk ? null : "For any 404: visit https://elevenlabs.io/voice-library, search for the voice, click 'Add to My Voices', then recheck.",
  });
}
