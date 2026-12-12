/**
 * GET /api/model-check
 *
 * Diagnostic endpoint — identifies which OpenAI models are accessible to the
 * configured API key and replays targeted model requests to capture exact error bodies.
 *
 * SECURITY: ADMIN ONLY — requires a valid Supabase JWT (Authorization: Bearer <token>)
 * whose user id is listed in ADMIN_USER_IDS. Query-parameter secrets are not accepted.
 * Returns NO account metadata (key prefix, full model list) — only probe results
 * for the specific models listed in MODELS_TO_PROBE.
 *
 * Usage: GET /api/model-check  (with Authorization header from an admin app session)
 */

import { isAdminUser } from "./_usageLimit.js";

const TIMEOUT_MS = 15_000;

// Models we care about for this migration
const MODELS_TO_PROBE = [
  "gpt-6-luna",          // target migration model (released Sep 22 2026)
  "gpt-4o",              // baseline reference
  "gpt-4o-mini",         // current working model (shutdown Jan 14 2027)
  "gpt-5",               // future reference
  "gpt-5-mini",          // future reference — smaller
];

const SUPABASE_URL  = process.env.SUPABASE_URL;
const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY;

/**
 * Verify a Supabase JWT — same as ai.js.
 * Returns userId string on success, null on failure.
 */
async function verifyUser(authHeader) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { "apikey": SUPABASE_ANON, "Authorization": `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.id ?? null;
  } catch (e) {
    console.error("[model-check] verifyUser error:", e.message);
    return null;
  }
}

/**
 * Probe a single model with a minimal payload.
 * Returns { model, ok, status, durationMs, error?, reply? }
 *
 * Important: gpt-6-luna (and o-series) rejects temperature:0 — omit temperature entirely.
 * Legacy models (gpt-4o-mini, gpt-4o) accept temperature:0 but we omit it here too
 * to test actual model defaults, which is what production now uses.
 */
async function probeModel(apiKey, model) {
  const start = Date.now();
  let status = null;
  let rawBody = "";

  // Use max_completion_tokens for all models in probe (gpt-6-luna requires it;
  // gpt-4o and gpt-4o-mini also accept it as an alias now).
  const payload = {
    model,
    max_completion_tokens: 15,
    // temperature intentionally omitted — gpt-6-luna rejects temperature:0
    messages: [
      { role: "system", content: "Reply with one word." },
      { role: "user",   content: "Reply: OK" },
    ],
  };

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });
    clearTimeout(timer);

    status = res.status;
    rawBody = await res.text();
    let body;
    try { body = JSON.parse(rawBody); } catch { body = null; }

    if (res.ok) {
      const content = body?.choices?.[0]?.message?.content ?? "(no content)";
      return {
        model,
        ok: true,
        status,
        durationMs: Date.now() - start,
        reply: content.trim(),
      };
    } else {
      return {
        model,
        ok: false,
        status,
        durationMs: Date.now() - start,
        error: {
          type:    body?.error?.type    ?? null,
          code:    body?.error?.code    ?? null,
          message: body?.error?.message ?? null,
        },
      };
    }
  } catch (e) {
    return {
      model,
      ok: false,
      status,
      durationMs: Date.now() - start,
      error: {
        type:    "fetch_exception",
        code:    e.name,
        message: e.message,
      },
    };
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET")     return res.status(405).json({ error: "Method not allowed" });

  // ── Auth: admin only (Supabase JWT whose user id is in ADMIN_USER_IDS). No query-parameter secrets. ──
  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: "Unauthorized. Log in to the app first." });
  if (!isAdminUser(userId)) {
    console.warn("[model-check] non-admin access refused — user:", userId);
    return res.status(403).json({ error: "Forbidden. Admin access only." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "OPENAI_API_KEY not configured in Vercel environment." });
  }

  console.log("[model-check] Diagnostic run — admin", userId);

  // Probe each target model in sequence (avoid burst rate-limiting)
  const probeResults = [];
  for (const model of MODELS_TO_PROBE) {
    console.log(`[model-check] Probing ${model}...`);
    const result = await probeModel(apiKey, model);
    probeResults.push(result);
    console.log(
      `[model-check] ${model} →`,
      result.ok
        ? `OK (${result.durationMs}ms) reply="${result.reply}"`
        : `FAIL ${result.status} code=${result.error?.code} ${result.error?.message?.slice(0, 80)}`
    );
    await new Promise(r => setTimeout(r, 300));
  }

  // Plain-English recommendation
  const luna = probeResults.find(r => r.model === "gpt-6-luna");
  const recommendation = (() => {
    if (!luna) return "gpt-6-luna not probed";
    if (luna.ok)                               return "✅ gpt-6-luna ACCESSIBLE — migration complete";
    if (luna.error?.code === "model_not_found") return "❌ gpt-6-luna not found — model string wrong or not rolled out to this key";
    if (luna.status === 401)                   return "❌ API key rejected — regenerate in OpenAI dashboard";
    if (luna.status === 403)                   return "❌ Key lacks access to gpt-6-luna — check org/tier or regenerate key";
    if (luna.status === 429)                   return "⚠️ Rate limited — try again in a few minutes";
    if (luna.error?.code === "unsupported_value") return "⚠️ Unsupported parameter — check payload construction";
    return `⚠️ Unexpected error (${luna.status}) — see probe results`;
  })();

  const accessible   = probeResults.filter(r => r.ok).map(r => r.model);
  const inaccessible = probeResults.filter(r => !r.ok).map(r => ({
    model:  r.model,
    status: r.status,
    code:   r.error?.code,
    reason: r.error?.message?.slice(0, 200),
  }));

  // NOTE: We deliberately omit keyPrefix and full model listing to avoid
  // exposing account metadata. Only probe results for specific models are returned.
  return res.status(200).json({
    timestamp: new Date().toISOString(),
    probeResults,
    summary: {
      accessible,
      inaccessible,
      recommendation,
    },
  });
}
