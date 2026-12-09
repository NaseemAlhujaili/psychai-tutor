/**
 * /api/validation-suite — Admin-only clinical validation suite for the V2 Medical Student competency framework.
 *
 * Runs scripted consultation transcripts (api/_validation/corpus) through the SAME scoring pipeline the app
 * uses (verbatim extraction of scoreConversationSemantic from src/App.jsx + the deployed api/ai.js handler,
 * i.e. the real prompt, model and settings), then compares the result with independent clinical expectations.
 *
 * Safety properties
 *   • Preview only: answers 404 unless VERCEL_ENV === "preview" (or "development" with VALIDATION_ALLOW_LOCAL=1).
 *   • Admin only: Supabase JWT verified server-side; user id must be in VALIDATION_ADMIN_USER_IDS, or, if that
 *     variable is empty, ADMIN_USER_IDS (the same allowlist as /api/admin-reset). Fails closed.
 *   • Only the `osce_score` feature can be called: no osce_start_station (no student allowance charged), no chat
 *     turns, no ElevenLabs/TTS, no database writes, no student records or analytics.
 *   • No secret is ever returned; same-origin only (no CORS headers).
 *   • Bounded: ≤3 repetitions, ≤300 scoring calls per run (signed plan), ≤4 concurrent calls per request,
 *     best-effort per-user rate limit.
 *   • It NEVER edits the rubric, prompts or scoring engine. It reports discrepancies for clinical review.
 *
 * POST body: { action: "whoami" | "plan" | "run" | "report", ... }
 */

import aiHandler from "./ai.js";
import { CASES, PILOT_IDS, getCase, listCases } from "./_validation/corpus/index.js";
import { STATIONS } from "./_validation/stations.generated.js";
import { runCaseRep, createInProcessAskAI, LIMITS } from "./_validation/runner.js";
import { observeResult, compareObservation, sanitizeObservation, buildReport, renderMarkdown } from "./_validation/compare.js";
import { estimatePlan } from "./_validation/estimate.js";
import { signPlan, verifyPlan } from "./_validation/runToken.js";
import crypto from "node:crypto";

const SUITE_VERSION = "1.0.0";
const SUPABASE_URL  = process.env.SUPABASE_URL;
const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY;

async function verifyUser(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const data = await res.json();
    return (data && data.id) || null;
  } catch { return null; }
}

function adminIds() {
  const specific = (process.env.VALIDATION_ADMIN_USER_IDS || "").trim();
  const list = specific || (process.env.ADMIN_USER_IDS || "");
  return list.split(",").map(s => s.trim()).filter(Boolean);
}
const isAuthorized = userId => adminIds().includes(userId);

function environmentAllowed() {
  const env = process.env.VERCEL_ENV;
  if (env === "preview") return true;
  if (env === "development" && process.env.VALIDATION_ALLOW_LOCAL === "1") return true;
  return false;                                   // production, unknown, or unset → disabled
}

// ── best-effort, per-instance guards ──────────────────────────────────────────────────────────
const rateWindows = new Map();                    // userId → [timestamps]
function rateLimited(userId, count) {
  const now = Date.now(), cutoff = now - 60_000;
  const arr = (rateWindows.get(userId) || []).filter(t => t > cutoff);
  if (arr.length + count > LIMITS.RATE_PER_MINUTE) { rateWindows.set(userId, arr); return Math.ceil((arr[0] + 60_000 - now) / 1000) || 1; }
  for (let i = 0; i < count; i++) arr.push(now);
  rateWindows.set(userId, arr);
  return 0;
}
const execCounts = new Map();                     // runId|case|rep → executions on this instance

class BadRequest extends Error {}

// ── case selection ────────────────────────────────────────────────────────────────────────────
function selectCases(body) {
  const mode = String(body.mode || "pilot");
  let ids;
  if (mode === "pilot") ids = PILOT_IDS;
  else if (mode === "full") ids = CASES.map(c => c.id);
  else if (mode === "regression") ids = CASES.filter(c => c.tags.includes("regression") || c.tags.includes("false-positive")).map(c => c.id);
  else if (mode === "station") {
    const sids = (Array.isArray(body.stationIds) ? body.stationIds : []).map(Number);
    if (!sids.length || sids.some(s => !STATIONS.find(x => x.id === s))) throw new BadRequest("stationIds must list valid stations (1–5)");
    ids = CASES.filter(c => sids.includes(c.stationId)).map(c => c.id);
  } else if (mode === "custom") {
    ids = Array.isArray(body.caseIds) ? body.caseIds.map(String) : [];
    const unknown = ids.filter(i => !getCase(i));
    if (unknown.length) throw new BadRequest(`unknown case id(s): ${unknown.slice(0, 5).join(", ")}`);
  } else throw new BadRequest(`unknown mode "${mode}"`);
  if (!ids.length) throw new BadRequest("no cases selected");
  return { mode, ids: [...new Set(ids)] };
}

function parseBody(req) {
  const b = req.body;
  if (b && typeof b === "object") return b;
  if (typeof b === "string") { try { return JSON.parse(b); } catch { return null; } }
  return {};
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!environmentAllowed()) return res.status(404).json({ error: "Not found" });

  const authHeader = req.headers.authorization;
  const userId = await verifyUser(authHeader);
  if (!userId) return res.status(401).json({ error: "Please sign in to the app first, then reopen this page.", code: "NOT_AUTHENTICATED" });
  if (!isAuthorized(userId)) {
    console.warn("[validation-suite] unauthorized attempt by user:", userId);
    return res.status(403).json({ error: "You are not authorized to use the validation suite.", code: "NOT_AUTHORIZED" });
  }

  const body = parseBody(req);
  if (!body || typeof body !== "object") return res.status(400).json({ error: "Invalid JSON body" });
  const action = body.action;

  try {
    // ── whoami ──────────────────────────────────────────────────────────────────────────────
    if (action === "whoami") {
      return res.status(200).json({
        ok: true, userId, suiteVersion: SUITE_VERSION,
        deployment: { vercelEnv: process.env.VERCEL_ENV, branch: process.env.VERCEL_GIT_COMMIT_REF || null, commit: (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || null },
        stations: STATIONS.map(s => ({ id: s.id, category: s.category, title: s.title, items: s.checklist.length })),
        cases: listCases(), pilotIds: PILOT_IDS, limits: LIMITS,
      });
    }

    // ── plan (estimate + signed run token; no model call) ──────────────────────────────────
    if (action === "plan") {
      const { mode, ids } = selectCases(body);
      const reps = Math.min(LIMITS.MAX_REPS, Math.max(1, parseInt(body.reps, 10) || 1));
      const calls = ids.length * reps;
      if (calls > LIMITS.MAX_CALLS_PER_RUN) return res.status(400).json({ error: `Plan has ${calls} scoring calls; the limit is ${LIMITS.MAX_CALLS_PER_RUN}.` });
      const estimate = await estimatePlan(ids.map(getCase), reps);
      const runId = "val-" + new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14) + "-" + crypto.randomBytes(3).toString("hex");
      const token = signPlan({ v: 1, rid: runId, uid: userId, ids, reps, mode, exp: Date.now() + LIMITS.TOKEN_TTL_MS });
      return res.status(200).json({ ok: true, runId, mode, caseIds: ids, reps, plannedCalls: calls, estimate, token });
    }

    // ── run (executes up to MAX_PAIRS_PER_REQUEST case-repetitions) ────────────────────────
    if (action === "run") {
      const plan = verifyPlan(body.token);
      if (!plan || plan.uid !== userId) return res.status(403).json({ error: "Run plan is missing, expired or invalid. Estimate again.", code: "INVALID_PLAN" });
      const pairs = Array.isArray(body.pairs) ? body.pairs : [];
      if (!pairs.length || pairs.length > LIMITS.MAX_PAIRS_PER_REQUEST) return res.status(400).json({ error: `pairs must contain 1–${LIMITS.MAX_PAIRS_PER_REQUEST} items` });
      for (const p of pairs) {
        if (!p || !plan.ids.includes(p.caseId) || !Number.isInteger(p.rep) || p.rep < 0 || p.rep >= plan.reps)
          return res.status(400).json({ error: "A requested case/repetition is outside the approved plan." });
        const k = `${plan.rid}|${p.caseId}|${p.rep}`;
        if ((execCounts.get(k) || 0) >= 2) return res.status(429).json({ error: `${p.caseId} #${p.rep} was already executed twice in this run.` });
      }
      const wait = rateLimited(userId, pairs.length);
      if (wait) return res.status(429).json({ error: `Rate limit reached. Retry in ${wait}s.`, retryAfterSec: wait });
      for (const p of pairs) { const k = `${plan.rid}|${p.caseId}|${p.rep}`; execCounts.set(k, (execCounts.get(k) || 0) + 1); }

      const t0 = Date.now();
      const results = await Promise.all(pairs.map(async p => {
        const caseObj = getCase(p.caseId);
        const sink = {};
        const askAI = createInProcessAskAI({ aiHandler, authHeader, sink });
        const rep = await runCaseRep(caseObj, { askAI, sink });
        const obs = observeResult(caseObj, rep);
        const cmp = compareObservation(caseObj, obs);
        if (cmp.status === "PASS") delete obs.raw;       // keep raw evaluator output only where a clinician may need it
        return {
          caseId: p.caseId, rep: p.rep, obs,
          summary: {
            status: cmp.status, actualTotal: cmp.actualTotal ?? null, expectedTotal: caseObj.expectedTotal, total: caseObj.total,
            falsePositives: cmp.counts.falsePositives, falseNegatives: cmp.counts.falseNegatives, review: cmp.counts.review,
            integrity: cmp.integrity || [], error: cmp.error || null,
          },
        };
      }));
      return res.status(200).json({ ok: true, results, serverMs: Date.now() - t0 });
    }

    // ── report (pure computation on submitted observations) ────────────────────────────────
    if (action === "report") {
      const entries = Array.isArray(body.cases) ? body.cases : [];
      if (!entries.length || entries.length > CASES.length) return res.status(400).json({ error: "cases must contain 1–" + CASES.length + " entries" });
      const runCases = [];
      for (const e of entries) {
        const caseObj = getCase(String(e && e.caseId));
        if (!caseObj) return res.status(400).json({ error: `unknown case ${e && e.caseId}` });
        const list = Array.isArray(e.observations) ? e.observations.slice(0, LIMITS.MAX_REPS) : [];
        if (!list.length) return res.status(400).json({ error: `case ${caseObj.id} has no observations` });
        runCases.push({ caseId: caseObj.id, observations: list.map(o => sanitizeObservation(caseObj, o)) });
      }
      const m = body.meta && typeof body.meta === "object" ? body.meta : {};
      const report = buildReport({
        runId: String(m.runId || "unknown").slice(0, 60), startedAt: String(m.startedAt || "").slice(0, 40), finishedAt: new Date().toISOString(),
        params: { mode: String(m.mode || "custom").slice(0, 20), reps: Math.min(LIMITS.MAX_REPS, Math.max(1, parseInt(m.reps, 10) || 1)) },
        deployment: { vercelEnv: process.env.VERCEL_ENV, branch: process.env.VERCEL_GIT_COMMIT_REF || null, commit: (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || null, suiteVersion: SUITE_VERSION },
        cases: runCases,
      });
      return res.status(200).json({ ok: true, report, markdown: renderMarkdown(report) });
    }

    return res.status(400).json({ error: "Unknown action" });
  } catch (err) {
    if (err instanceof BadRequest) return res.status(400).json({ error: err.message });
    console.error("[validation-suite] error:", err && err.message);
    return res.status(500).json({ error: "Validation suite error: " + (err && err.message ? err.message : "unknown") });
  }
}
