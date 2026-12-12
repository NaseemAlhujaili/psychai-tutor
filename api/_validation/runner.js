// Runs ONE corpus case through the production scoring pipeline.
//
//   scoreConversationSemantic   — extracted verbatim from src/App.jsx (hint enrichment, transcript build,
//                                 evaluator call, one retry, evidence verification, score computation)
//   askAI transport            — in-process call of the deployed api/ai.js default handler (same prompt,
//                                 same model, same temperature/token settings); NOT a mock
//
// Guarantees enforced here:
//   • only the `osce_score` feature can be sent (no osce_start_station → no allowance charge, no TTS, no chat)
//   • nothing is written anywhere; no student records, no analytics
//   • real token usage is captured per call by tapping fetch() for api.openai.com responses

import { AsyncLocalStorage } from "node:async_hooks";
import { makeSemanticScorer } from "./appPipeline.generated.js";
import { STATIONS } from "./stations.generated.js";

export const LIMITS = {
  MAX_REPS: 3,                 // repetitions per case
  MAX_CALLS_PER_RUN: 300,      // cases × reps in one planned run (88 × 3 = 264 fits)
  MAX_PAIRS_PER_REQUEST: 4,    // case-repetitions executed concurrently by one request
  CALL_TIMEOUT_MS: 55_000,     // hard ceiling for one case-repetition (function maxDuration is 60 s)
  RATE_PER_MINUTE: 45,         // best-effort per-user, per-instance
  TOKEN_TTL_MS: 3 * 60 * 60 * 1000,
};

const ALLOWED_FEATURES = new Set(["osce_score"]);
const als = new AsyncLocalStorage();

export function toAppStation(s) {
  // The generated module stores the checklist as `checklist`; the app (and so the pipeline) calls it
  // `missedQuestionPenalties`.
  return { ...s, missedQuestionPenalties: s.checklist.map(c => ({ ...c })) };
}

// ── Token-usage tap ───────────────────────────────────────────────────────────────────────────
function installFetchTap() {
  if (globalThis.__psychaiValidationFetchTap) return;
  const original = globalThis.fetch;
  globalThis.fetch = async function tappedFetch(input, init) {
    const res = await original(input, init);
    const store = als.getStore();
    if (store) {
      try {
        const url = typeof input === "string" ? input : (input && input.url) || String(input);
        if (url.startsWith("https://api.openai.com/")) {
          store.pending.push(res.clone().json().then(j => {
            if (j && j.usage) {
              store.calls += 1;
              store.promptTokens += j.usage.prompt_tokens || 0;
              store.completionTokens += j.usage.completion_tokens || 0;
            }
          }).catch(() => {}));
        }
      } catch { /* never let the tap affect the call */ }
    }
    return res;
  };
  globalThis.__psychaiValidationFetchTap = true;
}
installFetchTap();

// ── In-process transport to api/ai.js ─────────────────────────────────────────────────────────
function makeRes() {
  return {
    statusCode: 200, headers: {}, body: undefined,
    setHeader(k, v) { this.headers[k] = v; return this; },
    status(c) { this.statusCode = c; return this; },
    json(o) { this.body = o; return this; },
    end() { return this; },
  };
}

export function createInProcessAskAI({ aiHandler, authHeader, sink }) {
  return async function askAI(feature, messages, meta /*, session */) {
    if (!ALLOWED_FEATURES.has(feature)) throw new Error(`validation suite may only call osce_score (got "${feature}")`);
    const req = { method: "POST", headers: { authorization: authHeader }, body: { feature, messages, meta } };
    req[Symbol.for("psychai.internal.validation")] = true; // trusted in-process call: exempt from the student station guard (no HTTP request can set this)
    const res = makeRes();
    await aiHandler(req, res);
    if (res.statusCode !== 200 || typeof (res.body && res.body.text) !== "string") {
      sink.lastError = `ai handler HTTP ${res.statusCode}: ${(res.body && (res.body.error || res.body.code)) || "no text returned"}`;
      throw new Error(sink.lastError);
    }
    return { text: res.body.text };
  };
}

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${label} exceeded ${ms} ms`)), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// Run one repetition of one case. Always resolves (never throws): { ok, result, error, usage, latencyMs }.
export async function runCaseRep(caseObj, { askAI, timeoutMs = LIMITS.CALL_TIMEOUT_MS, sink = {} }) {
  const station = STATIONS.find(s => s.id === caseObj.stationId);
  if (!station) return { ok: false, result: null, error: `unknown station ${caseObj.stationId}`, usage: null, latencyMs: 0 };

  const store = { calls: 0, promptTokens: 0, completionTokens: 0, pending: [] };
  const t0 = Date.now();
  return als.run(store, async () => {
    let result = null, error = null;
    try {
      const scorer = makeSemanticScorer({ askAI });
      const messages = caseObj.messages.map(m => ({ role: m.role, content: m.content }));
      // Same call shape as the app: (messages, station, session, trainingLevel) with the V2 student framework.
      result = await withTimeout(scorer(messages, toAppStation(station), { validation: true }, "student"), timeoutMs, "scoring");
    } catch (e) { error = e && e.message ? e.message : String(e); }
    await Promise.allSettled(store.pending);
    return {
      ok: !!result, result,
      error: result ? null : (error || sink.lastError || "scorer returned null (invalid output after retry)"),
      usage: { calls: store.calls, promptTokens: store.promptTokens, completionTokens: store.completionTokens },
      latencyMs: Date.now() - t0,
    };
  });
}

// Capture the exact `meta` the pipeline would send (checklist enrichment + transcript) WITHOUT any model call.
export async function captureScoringMeta(caseObj) {
  const station = STATIONS.find(s => s.id === caseObj.stationId);
  let meta = null;
  const askAI = async (_feature, _messages, m) => { meta = m; throw new Error("capture-only"); };
  const scorer = makeSemanticScorer({ askAI });
  const origErr = console.error;
  console.error = () => {};               // the pipeline logs the deliberate abort; keep logs clean
  try { await scorer(caseObj.messages.map(m => ({ role: m.role, content: m.content })), toAppStation(station), {}, "student"); }
  finally { console.error = origErr; }
  return meta;
}
