/**
 * GET /api/model-check
 *
 * Diagnostic endpoint — identifies which OpenAI models are accessible to the
 * configured API key and replays the gpt-6-luna request to capture the exact
 * error body (status, error.type, error.code, error.message).
 *
 * Returns JSON — safe to open in browser after Preview deploy.
 * Never exposed in production; remove or gate behind auth before prod.
 */

const TIMEOUT_MS = 15_000;

const MODELS_TO_PROBE = [
  "gpt-6-luna",          // target migration model (released Sep 22 2026)
  "gpt-4o",              // baseline reference
  "gpt-4o-mini",         // current working model (shutdown Jan 14 2027)
  "o1",                  // reasoning tier
  "o1-mini",             // reasoning tier — smaller
  "o3",                  // next-gen reasoning (if available)
  "o3-mini",             // next-gen reasoning — smaller
  "gpt-4-turbo",         // older turbo
];

/**
 * Probe a single model with a minimal payload.
 * Returns { model, ok, status, durationMs, error, response }
 */
async function probeModel(apiKey, model) {
  const start = Date.now();
  let status = null;
  let rawBody = "";

  // gpt-6-luna uses max_completion_tokens; legacy models use max_tokens
  const isNewStyle = model.startsWith("o1") || model.startsWith("o3") || model === "gpt-6-luna";
  const tokenParam = isNewStyle ? "max_completion_tokens" : "max_tokens";

  const payload = {
    model,
    [tokenParam]: 20,
    temperature: 0,
    messages: [
      { role: "system", content: "You are a test probe. Reply with one word." },
      { role: "user",   content: "Reply with the word OK." },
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
        rawBody: rawBody.slice(0, 600),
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

/**
 * List all models accessible to the key via GET /v1/models.
 */
async function listAccessibleModels(apiKey) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

    const res = await fetch("https://api.openai.com/v1/models", {
      signal: ctrl.signal,
      headers: { "Authorization": `Bearer ${apiKey}` },
    });
    clearTimeout(timer);

    const body = await res.json().catch(() => null);

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: body?.error ?? null,
      };
    }

    // Extract IDs and sort
    const ids = (body?.data ?? []).map(m => m.id).sort();

    // Flag which of our probe models appear in the list
    const probeStatus = MODELS_TO_PROBE.map(m => ({
      model: m,
      listedInAccount: ids.includes(m),
    }));

    return {
      ok: true,
      status: res.status,
      totalModels: ids.length,
      probeModelsListedInAccount: probeStatus,
      // Show GPT-4+ and O-series models only (filter noise)
      relevantModels: ids.filter(id =>
        id.startsWith("gpt-4") || id.startsWith("gpt-6") ||
        id.startsWith("o1") || id.startsWith("o3") || id.startsWith("o4")
      ),
      allModelIds: ids,
    };
  } catch (e) {
    return {
      ok: false,
      error: { type: "fetch_exception", message: e.message },
    };
  }
}

export default async function handler(req, res) {
  // Only allow GET
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "OPENAI_API_KEY not configured",
      hint: "Add the key to Vercel environment variables.",
    });
  }

  console.log("[model-check] Starting diagnostic — listing models + probing targets");

  // Step 1: list all accessible models
  const listing = await listAccessibleModels(apiKey);
  console.log("[model-check] Model listing complete —", listing.ok ? `${listing.totalModels} models` : `error ${listing.status}`);

  // Step 2: probe each target model in sequence (avoid rate-limit bursts)
  const probeResults = [];
  for (const model of MODELS_TO_PROBE) {
    console.log(`[model-check] Probing ${model}...`);
    const result = await probeModel(apiKey, model);
    probeResults.push(result);
    console.log(`[model-check] ${model} → ${result.ok ? "OK" : `FAIL (${result.status}) ${result.error?.code ?? ""} ${result.error?.message?.slice(0,80) ?? ""}`}`);
    // Small delay between probes to avoid hammering the API
    await new Promise(r => setTimeout(r, 300));
  }

  // Step 3: Summarise
  const accessible = probeResults.filter(r => r.ok).map(r => r.model);
  const inaccessible = probeResults.filter(r => !r.ok).map(r => ({
    model:  r.model,
    status: r.status,
    code:   r.error?.code,
    type:   r.error?.type,
    reason: r.error?.message?.slice(0, 200),
  }));

  const recommendation = (() => {
    const luna = probeResults.find(r => r.model === "gpt-6-luna");
    if (!luna) return "gpt-6-luna not probed";
    if (luna.ok) return "gpt-6-luna is ACCESSIBLE — safe to migrate";
    if (luna.status === 404) return "gpt-6-luna not found — model string may be wrong or not yet rolled out to this key";
    if (luna.status === 401) return "API key rejected — regenerate key in OpenAI dashboard";
    if (luna.status === 403) return "gpt-6-luna exists but key lacks access — may need org/tier upgrade or key regeneration";
    if (luna.status === 429) return "Rate limited — try again in a few minutes";
    if (luna.error?.code === "model_not_found") return "gpt-6-luna not available to this API key — check org access or regenerate key post-Sep 2026";
    if (luna.error?.code === "invalid_api_key") return "API key is invalid — regenerate in OpenAI dashboard";
    return `Unexpected error (${luna.status}) — see inaccessible list for details`;
  })();

  return res.status(200).json({
    timestamp: new Date().toISOString(),
    keyPrefix: `${apiKey.slice(0, 8)}...`,   // safe — never log full key
    modelListing: listing,
    probeResults,
    summary: {
      accessible,
      inaccessible,
      recommendation,
    },
  });
}
