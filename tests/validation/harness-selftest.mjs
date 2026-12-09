// HARNESS SELF-TEST — offline, SYNTHETIC.
//
// ⚠ This is NOT clinical validation. It uses a scripted "oracle" in place of the model so the plumbing of the
//   validation suite can be proven without OpenAI access: verbatim pipeline extraction, in-process handler path,
//   usage tap, evidence verification, comparator verdicts, report building, endpoint gating and plan enforcement.
//   Clinical validation = running the suite from the admin page against the live deployed model.
//
// Run:  node tests/validation/harness-selftest.mjs        (VERBOSE=1 to keep pipeline logs)

const VERBOSE = process.env.VERBOSE === "1";
const realLog = console.log, realWarn = console.warn, realErr = console.error;
if (!VERBOSE) { console.log = () => {}; console.warn = () => {}; console.error = () => {}; }
const out = (...a) => realLog(...a);

let passed = 0, failed = 0;
const failures = [];
function check(name, cond, detail = "") {
  if (cond) passed++; else { failed++; failures.push(`${name}${detail ? " — " + detail : ""}`); }
}
const section = t => out(`\n── ${t}`);

// ── environment + stubbed network (installed BEFORE the suite modules are imported) ───────────
process.env.OPENAI_API_KEY = "test-key-not-real";
process.env.SUPABASE_URL = "https://supabase.test";
process.env.SUPABASE_ANON_KEY = "anon-not-real";
process.env.ADMIN_USER_IDS = "admin-1";
process.env.VERCEL_ENV = "preview";
delete process.env.VALIDATION_ADMIN_USER_IDS;

let currentCase = null;        // the case the stubbed "model" is answering for
let oracleMode = null;         // function(caseObj, items) → items | string
let openAiCalls = 0;

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input.url;
  if (url === "https://supabase.test/auth/v1/user") {
    const auth = (init && init.headers && init.headers.Authorization) || "";
    const id = auth === "Bearer admin-token" ? "admin-1" : auth === "Bearer user-token" ? "user-2" : null;
    return id ? new Response(JSON.stringify({ id }), { status: 200 }) : new Response("{}", { status: 401 });
  }
  if (url === "https://api.openai.com/v1/chat/completions") {
    openAiCalls++;
    let text = JSON.stringify(oracleItems(currentCase));
    if (oracleMode) { const m = oracleMode(currentCase, oracleItems(currentCase), openAiCalls); text = typeof m === "string" ? m : JSON.stringify(m); }
    return new Response(JSON.stringify({ choices: [{ message: { content: text }, finish_reason: "stop" }], usage: { prompt_tokens: 4200, completion_tokens: 1500 } }), { status: 200 });
  }
  return originalFetch(input, init);
};

function userMsg(caseObj, idx) { return caseObj.messages[idx].content; }
// The scripted oracle: returns exactly the expected level for each item, quoting a genuine student message.
function oracleItems(caseObj) {
  return caseObj.expected.map(e => {
    if (e.level === 0) return { competencyLevel: 0, evidence: ["not asked"], educationalFeedback: "" };
    const idx = (caseObj.relevant[e.n] || [])[0] ?? caseObj.messages.findIndex(m => m.role === "user");
    return { competencyLevel: e.level, evidence: [userMsg(caseObj, idx)], educationalFeedback: "" };
  });
}

const { CASES, getCase, PILOT_IDS } = await import("../../api/_validation/corpus/index.js");
const { runCaseRep, createInProcessAskAI, toAppStation, LIMITS } = await import("../../api/_validation/runner.js");
const cmp = await import("../../api/_validation/compare.js");
const { default: aiHandler } = await import("../../api/ai.js");
const { default: suite } = await import("../../api/validation-suite.js");
const { STATIONS } = await import("../../api/_validation/stations.generated.js");

async function runOne(caseObj, mode = null) {
  currentCase = caseObj; oracleMode = mode;
  const sink = {};
  const askAI = createInProcessAskAI({ aiHandler, authHeader: "Bearer admin-token", sink });
  const rep = await runCaseRep(caseObj, { askAI, sink });
  return { rep, obs: cmp.observeResult(caseObj, rep) };
}

// ── A. Corpus structure ───────────────────────────────────────────────────────────────────────
section("A. Corpus structure");
check("88+ cases", CASES.length >= 80, `got ${CASES.length}`);
for (const st of STATIONS) {
  const n = CASES.filter(c => c.stationId === st.id).length;
  check(`station ${st.id} has cases`, n >= 10, `got ${n}`);
  check(`station ${st.id} has English and Arabic`, CASES.some(c => c.stationId === st.id && c.lang === "en") && CASES.some(c => c.stationId === st.id && c.lang === "ar"));
}
check("mixed-language cases exist", CASES.some(c => c.lang === "mixed"));
for (const kind of ["excellent", "poor", "partial", "omitted", "false-positive", "regression"])
  check(`tag coverage: ${kind}`, CASES.some(c => c.tags.includes(kind)));
for (const t of cmp.REGRESSION_TOPICS) check(`regression topic covered: ${t.tag}`, CASES.some(c => c.tags.includes(t.tag)));
for (const c of CASES) {
  check(`${c.id}: expected has one entry per checklist item`, c.expected.length === STATIONS.find(s => s.id === c.stationId).checklist.length);
  check(`${c.id}: arabic cases contain Arabic script`, c.lang === "en" || /[؀-ۿ]/.test(c.messages.map(m => m.content).join("")));
}
check("pilot is small", PILOT_IDS.length >= 5 && PILOT_IDS.length <= 12, `got ${PILOT_IDS.length}`);

// ── B. Oracle through the REAL pipeline and the in-process handler → every case must PASS ─────
section("B. Oracle → real pipeline → comparator (all cases)");
let usageTotal = 0;
for (const c of CASES) {
  const { rep, obs } = await runOne(c);
  const r = cmp.compareObservation(c, obs);
  check(`${c.id}: scorer ok`, rep.ok, rep.error || "");
  check(`${c.id}: PASS under oracle`, r.status === "PASS", `${r.status} fp=${r.counts.falsePositives} fn=${r.counts.falseNegatives} rev=${r.counts.review} integ=${(r.integrity || []).join(";")}`);
  check(`${c.id}: score equals expectation`, Math.abs((r.actualTotal ?? -1) - c.expectedTotal) < 1e-9, `${r.actualTotal} vs ${c.expectedTotal}`);
  usageTotal += rep.usage?.promptTokens || 0;
}
check("usage tap captured tokens from the OpenAI response", usageTotal >= 4200 * CASES.length, `captured ${usageTotal}`);

// ── C. Mutations → comparator must classify correctly ─────────────────────────────────────────
section("C. Mutations (false positive / negative / review / hallucination / retry)");
const ocd = getCase("S5-RG-OCD-VS-WORRY-AR");
{ // false positive on an APPROVED expectation, evidence from a message meant for another item
  const { obs } = await runOne(ocd, (c, items) => { items[11] = { competencyLevel: 2, evidence: [userMsg(c, 1)] }; return items; });
  const r = cmp.compareObservation(ocd, obs);
  check("FP on approved expectation → FAIL", r.status === "FAIL");
  check("FP counted", r.counts.falsePositives === 1 && r.counts.unsupportedCredit === 1);
  check("cross-item evidence detected", r.items[11].evidence.crossItem === true);
  check("level-1 on approved 0 → FAIL (not REVIEW)", (await (async () => {
    const o = await runOne(ocd, (c, items) => { items[11] = { competencyLevel: 1, evidence: [userMsg(c, 1)] }; return items; });
    return cmp.compareObservation(ocd, o.obs).status;
  })()) === "FAIL");
}
{ // false negative
  const { obs } = await runOne(ocd, (c, items) => { items[2] = { competencyLevel: 0, evidence: ["not asked"] }; return items; });
  const r = cmp.compareObservation(ocd, obs);
  check("FN → FAIL", r.status === "FAIL" && r.counts.falseNegatives === 1 && r.items[2].kind === "missed");
}
const muscle = getCase("S5-RG-MUSCLE-NOT-RESTLESS-AR");
{ // accepted alternative
  const { obs } = await runOne(muscle, (c, items) => { items[4] = { competencyLevel: 1, evidence: [userMsg(c, 1)] }; return items; });
  const r = cmp.compareObservation(muscle, obs);
  check("accepted alternative level → PASS", r.status === "PASS" && r.items[4].verdict === "accepted");
}
{ // contested over-credit → REVIEW, never FAIL
  const { obs } = await runOne(muscle, (c, items) => { items[4] = { competencyLevel: 2, evidence: [userMsg(c, 1)] }; return items; });
  const r = cmp.compareObservation(muscle, obs);
  check("contested mismatch → REVIEW (not FAIL)", r.status === "REVIEW" && r.counts.falsePositives === 0 && r.counts.review === 1);
}
{ // hallucinated evidence is overridden to level 0 by the real pipeline and flagged
  const c = getCase("S5-RG-FUNC-WORK-AR");
  const { obs } = await runOne(c, (cc, items) => { items[14] = { competencyLevel: 2, evidence: ["هذه الجملة لم تُقل في المقابلة أبداً"] }; return items; });
  const r = cmp.compareObservation(c, obs);
  check("hallucination zeroed by pipeline", r.items[14].actualLevel === 0 && r.items[14].evidence.hallucinated === true);
  check("hallucination counted and surfaced as FN", r.counts.hallucinated === 1 && r.status === "FAIL" && r.counts.falseNegatives === 1);
  check("claimed level preserved for diagnosis", r.items[14].claimedLevel === 2);
}
{ // invalid output twice → ERROR (null), invalid once → pipeline retry recovers
  const c = getCase("S1-EXC-AR");
  const bad = await runOne(c, () => "this is not json");
  check("invalid output twice → ERROR", cmp.compareObservation(c, bad.obs).status === "ERROR");
  openAiCalls = 0;
  const retried = await runOne(c, (cc, items, n) => (n === 1 ? items.slice(0, 5) : items));
  check("wrong-length first output is retried and recovers", cmp.compareObservation(c, retried.obs).status === "PASS" && openAiCalls === 2, `calls=${openAiCalls}`);
  check("retry usage accumulates", retried.rep.usage.calls === 2 && retried.rep.usage.promptTokens === 8400);
}

// ── D. Report building ────────────────────────────────────────────────────────────────────────
section("D. Report");
{
  const ids = ["S5-RG-OCD-VS-WORRY-AR", "S5-RG-MUSCLE-NOT-RESTLESS-AR", "S1-EXC-AR", "S3-RG-RISK-SELF-ONLY-AR"];
  const cases = [];
  for (const id of ids) {
    const c = getCase(id);
    const observations = [];
    for (let rep = 0; rep < 3; rep++) {
      const mode = id === "S5-RG-OCD-VS-WORRY-AR" && rep === 1 ? (cc, items) => { items[11] = { competencyLevel: 2, evidence: [userMsg(cc, 1)] }; return items; }
        : id === "S5-RG-MUSCLE-NOT-RESTLESS-AR" ? (cc, items) => { items[4] = { competencyLevel: 2, evidence: [userMsg(cc, 1)] }; return items; }
        : id === "S3-RG-RISK-SELF-ONLY-AR" && rep === 2 ? () => "garbage" : null;
      const { obs } = await runOne(c, mode);
      // observations travel through JSON and the sanitiser exactly as they do in production
      observations.push(cmp.sanitizeObservation(c, JSON.parse(JSON.stringify(obs))));
    }
    cases.push({ caseId: id, observations });
  }
  const report = cmp.buildReport({ runId: "selftest", startedAt: "t0", finishedAt: "t1", params: { mode: "custom", reps: 3 }, deployment: { vercelEnv: "preview", commit: "abc1234" }, cases });
  const byId = Object.fromEntries(report.cases.map(c => [c.caseId, c]));
  check("fp case FAIL + flaky", byId["S5-RG-OCD-VS-WORRY-AR"].status === "FAIL" && byId["S5-RG-OCD-VS-WORRY-AR"].flaky === true);
  check("unstable item identified", byId["S5-RG-OCD-VS-WORRY-AR"].unstableItems.some(u => u.n === 12));
  check("contested case REVIEW", byId["S5-RG-MUSCLE-NOT-RESTLESS-AR"].status === "REVIEW");
  check("clean case PASS, not flaky", byId["S1-EXC-AR"].status === "PASS" && !byId["S1-EXC-AR"].flaky);
  check("error rep surfaces as ERROR", byId["S3-RG-RISK-SELF-ONLY-AR"].status === "ERROR");
  check("overall counts add up", report.overall.cases === 4 && report.overall.pass + report.overall.review + report.overall.fail + report.overall.error === 4);
  check("item agreement is a rate", report.overall.itemAgreement > 0 && report.overall.itemAgreement <= 1);
  check("usage aggregated", report.usage.calls >= 9 && report.usage.estimatedCostUsd > 0);
  const md = cmp.renderMarkdown(report);
  for (const h of ["## Overall", "## Station by station", "## Regression topics", "## Evidence verification", "## Scoring consistency", "## Discrepancies requiring your review", "## All cases"])
    check(`markdown has "${h}"`, md.includes(h));
  check("markdown names failing item", md.includes("unsupported_credit"));
  check("markdown carries transcript for non-pass cases", md.includes("<summary>Transcript</summary>"));
  check("report JSON serialisable", JSON.stringify(report).length > 1000);
}

// ── E. Endpoint: gating, plan enforcement, in-process run ─────────────────────────────────────
section("E. Endpoint");
function call(body, token = "admin-token", env = "preview", method = "POST") {
  return new Promise(async resolve => {
    process.env.VERCEL_ENV = env;
    const res = { statusCode: 200, headers: {}, body: undefined, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(o) { this.body = o; resolve(this); return this; }, end() { resolve(this); } };
    await suite({ method, headers: token ? { authorization: `Bearer ${token}` } : {}, body }, res);
  });
}
check("production → 404 even for admin", (await call({ action: "whoami" }, "admin-token", "production")).statusCode === 404);
check("unknown env → 404", (await call({ action: "whoami" }, "admin-token", "")).statusCode === 404);
check("GET → 405", (await call({}, "admin-token", "preview", "GET")).statusCode === 405);
check("no token → 401", (await call({ action: "whoami" }, null)).statusCode === 401);
check("bad token → 401", (await call({ action: "whoami" }, "nope")).statusCode === 401);
check("non-admin → 403", (await call({ action: "whoami" }, "user-token")).statusCode === 403);
check("no CORS header set", !("Access-Control-Allow-Origin" in (await call({ action: "whoami" })).headers));
{
  const w = await call({ action: "whoami" });
  check("admin whoami OK", w.statusCode === 200 && w.body.ok && w.body.cases.length === CASES.length);
  check("whoami leaks no secret", !JSON.stringify(w.body).includes("test-key-not-real") && !JSON.stringify(w.body).includes("anon-not-real"));
}
process.env.ADMIN_USER_IDS = "";
check("empty allowlist fails closed", (await call({ action: "whoami" })).statusCode === 403);
process.env.VALIDATION_ADMIN_USER_IDS = "admin-1";
check("VALIDATION_ADMIN_USER_IDS override works", (await call({ action: "whoami" })).statusCode === 200);
process.env.ADMIN_USER_IDS = "admin-1"; delete process.env.VALIDATION_ADMIN_USER_IDS;

const plan = await call({ action: "plan", mode: "pilot", reps: 1 });
check("pilot plan", plan.statusCode === 200 && plan.body.plannedCalls === PILOT_IDS.length && plan.body.token);
check("estimate has low/expected/high with cost", plan.body.estimate.low.costUsd > 0 && plan.body.estimate.high.costUsd >= plan.body.estimate.expected.costUsd && plan.body.estimate.expected.costUsd >= plan.body.estimate.low.costUsd);
check("estimate prompt size is real", plan.body.estimate.avgPromptChars > 5000, `got ${plan.body.estimate.avgPromptChars}`);
const full3 = await call({ action: "plan", mode: "full", reps: 3 });
check("full×3 within the call cap", full3.statusCode === 200 && full3.body.plannedCalls === CASES.length * 3 && full3.body.plannedCalls <= LIMITS.MAX_CALLS_PER_RUN);
check("reps clamped to 3", (await call({ action: "plan", mode: "pilot", reps: 99 })).body.reps === 3);
check("unknown case rejected", (await call({ action: "plan", mode: "custom", caseIds: ["nope"] })).statusCode === 400);
check("bad station rejected", (await call({ action: "plan", mode: "station", stationIds: [9] })).statusCode === 400);

const tok = plan.body.token, first = PILOT_IDS[0];
check("run without token → 403", (await call({ action: "run", pairs: [{ caseId: first, rep: 0 }] })).statusCode === 403);
check("forged token → 403", (await call({ action: "run", token: tok.slice(0, -3) + "abc", pairs: [{ caseId: first, rep: 0 }] })).statusCode === 403);
check("case outside plan → 400", (await call({ action: "run", token: tok, pairs: [{ caseId: "S1-POOR-AR", rep: 0 }] })).statusCode === 400);
check("rep outside plan → 400", (await call({ action: "run", token: tok, pairs: [{ caseId: first, rep: 1 }] })).statusCode === 400);
check("too many pairs → 400", (await call({ action: "run", token: tok, pairs: PILOT_IDS.slice(0, 6).map(c => ({ caseId: c, rep: 0 })) })).statusCode === 400);
{ // a token minted for one admin cannot be used by another
  process.env.ADMIN_USER_IDS = "admin-1,user-2";
  check("token bound to the issuing user", (await call({ action: "run", token: tok, pairs: [{ caseId: first, rep: 0 }] }, "user-token")).statusCode === 403);
  process.env.ADMIN_USER_IDS = "admin-1";
}
{
  currentCase = getCase(first); oracleMode = null; openAiCalls = 0;
  // the stub answers for `currentCase`, so run a single pair at a time here
  const r = await call({ action: "run", token: tok, pairs: [{ caseId: first, rep: 0 }] });
  check("run executes through the real handler", r.statusCode === 200 && r.body.results.length === 1 && openAiCalls === 1);
  const row = r.body.results[0];
  check("run returns observation + summary", row.obs.ok && row.summary.status === "PASS" && row.obs.usage.promptTokens === 4200);
  check("PASS observation drops raw evaluator output", row.obs.raw === undefined);
  check("run response leaks no secret", !JSON.stringify(r.body).includes("test-key-not-real"));
  // the same pair may be executed at most twice per run
  await call({ action: "run", token: tok, pairs: [{ caseId: first, rep: 0 }] });
  check("duplicate execution guard", (await call({ action: "run", token: tok, pairs: [{ caseId: first, rep: 0 }] })).statusCode === 429);
}
{ // end-to-end: run → report through the endpoint
  const c = getCase(PILOT_IDS[1]); currentCase = c;
  const p2 = await call({ action: "plan", mode: "custom", caseIds: [c.id], reps: 1 });
  const r = await call({ action: "run", token: p2.body.token, pairs: [{ caseId: c.id, rep: 0 }] });
  const rep = await call({ action: "report", meta: { runId: p2.body.runId, startedAt: "t0", mode: "custom", reps: 1 }, cases: [{ caseId: c.id, observations: [r.body.results[0].obs] }] });
  check("report action returns report + markdown", rep.statusCode === 200 && rep.body.report.overall.pass === 1 && rep.body.markdown.includes("Clinical Validation Report"));
  check("report rejects unknown case", (await call({ action: "report", cases: [{ caseId: "x", observations: [{}] }] })).statusCode === 400);
}
{ // transport hard limit: nothing but osce_score can ever be sent
  const askAI = createInProcessAskAI({ aiHandler, authHeader: "Bearer admin-token", sink: {} });
  let blocked = 0;
  for (const f of ["osce_start_station", "osce_msg", "osce_completed_station", "mcq", "ddx", "tts"]) { try { await askAI(f, [], {}); } catch { blocked++; } }
  check("transport blocks every feature except osce_score", blocked === 6);
}

// ── F. Source-level guards ────────────────────────────────────────────────────────────────────
section("F. Source guards");
import fs from "node:fs";
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const src = stripComments(
  fs.readFileSync(new URL("../../api/validation-suite.js", import.meta.url), "utf8")
  + fs.readFileSync(new URL("../../api/_validation/runner.js", import.meta.url), "utf8")
  + fs.readFileSync(new URL("../../api/_validation/estimate.js", import.meta.url), "utf8"));
check("no elevenlabs/tts reference in suite code", !/elevenlabs|api\/tts|xi-api-key/i.test(src));
check("no database write calls in suite code", !/\.insert\(|\.upsert\(|\.update\(|incrementUsage|resetUsage/.test(src));
check("no env value is echoed", !/res\.(status\(\d+\)\.)?json\([^)]*process\.env\.(OPENAI|SUPABASE)/.test(src));

// ── summary ───────────────────────────────────────────────────────────────────────────────────
console.log = realLog; console.warn = realWarn; console.error = realErr;
console.log(`\nHarness self-test (SYNTHETIC — not clinical validation): ${passed} passed, ${failed} failed`);
if (failed) { for (const f of failures.slice(0, 60)) console.log("  ✗ " + f); process.exit(1); }
