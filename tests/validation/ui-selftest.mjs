// UI SELF-TEST — offline, SYNTHETIC (not clinical validation).
//
// Executes the real script of public/validation.html inside a Node vm against a minimal fake DOM, with fetch()
// wired to the real api/validation-suite.js handler (and a scripted stand-in for OpenAI/Supabase). It proves the
// admin page works end to end: sign-in detection, whoami, estimate, gated run, batched run loop, report,
// rendering and downloads. It says nothing about the clinical accuracy of the live model.

import vm from "node:vm";
import fs from "node:fs";

const realLog = console.log, realWarn = console.warn, realErr = console.error;
if (process.env.VERBOSE !== "1") { console.log = () => {}; console.warn = () => {}; console.error = () => {}; }

let passed = 0, failed = 0; const failures = [];
const check = (name, cond, detail = "") => { if (cond) passed++; else { failed++; failures.push(name + (detail ? " — " + detail : "")); } };

process.env.OPENAI_API_KEY = "test-key-not-real";
process.env.SUPABASE_URL = "https://supabase.test";
process.env.SUPABASE_ANON_KEY = "anon-not-real";
process.env.ADMIN_USER_IDS = "admin-1";
process.env.VERCEL_ENV = "preview";

// ── scripted network ──────────────────────────────────────────────────────────────────────────
let cases;                         // filled after import
let injectFp = null;               // caseId → mutate oracle items
function identifyCase(systemPrompt) {
  let best = null, bestLen = -1;
  for (const c of cases) {
    const transcript = c.messages.map((m, i) => (m.role === "user" ? "CANDIDATE [msg " + i + "]" : "PATIENT [msg " + i + "]") + ": " + m.content).join("\n");
    if (systemPrompt.includes(transcript) && transcript.length > bestLen) { best = c; bestLen = transcript.length; }
  }
  return best;
}
function oracle(c) {
  const items = c.expected.map(e => e.level === 0 ? { competencyLevel: 0, evidence: ["not asked"] }
    : { competencyLevel: e.level, evidence: [c.messages[(c.relevant[e.n] || [])[0] ?? 1].content] });
  if (injectFp && injectFp.id === c.id) injectFp.fn(c, items);
  return items;
}
let suiteHandler = null, openAiCalls = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input.url;
  if (url === "https://supabase.test/auth/v1/user") {
    const a = (init.headers && init.headers.Authorization) || "";
    return a === "Bearer admin-token" ? new Response(JSON.stringify({ id: "admin-1" })) : a === "Bearer user-token" ? new Response(JSON.stringify({ id: "user-2" })) : new Response("{}", { status: 401 });
  }
  if (url === "https://api.openai.com/v1/chat/completions") {
    openAiCalls++;
    const body = JSON.parse(init.body);
    const c = identifyCase(body.messages[0].content);
    if (!c) return new Response(JSON.stringify({ error: { message: "unrecognised transcript" } }), { status: 400 });
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(oracle(c)) }, finish_reason: "stop" }], usage: { prompt_tokens: 4000, completion_tokens: 1400 } }));
  }
  return realFetch(input, init);
};

const idx = await import("../../api/_validation/corpus/index.js");
cases = idx.CASES;
suiteHandler = (await import("../../api/validation-suite.js")).default;

// The page's fetch → real handler
async function pageFetch(url, init) {
  if (url !== "/api/validation-suite") throw new Error("unexpected fetch " + url);
  return new Promise(async resolve => {
    const res = { statusCode: 200, headers: {}, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(o) { resolve({ status: this.statusCode, ok: this.statusCode < 400, json: async () => o }); return this; } };
    await suiteHandler({ method: "POST", headers: Object.fromEntries(Object.entries(init.headers).map(([k, v]) => [k.toLowerCase(), v])), body: JSON.parse(init.body) }, res);
  });
}

// ── minimal fake DOM ──────────────────────────────────────────────────────────────────────────
const html = fs.readFileSync(new URL("../../public/validation.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const allNodes = [];
class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.style = {}; this.parentElement = null; this._text = ""; this.scrollTop = 0; this._cls = new Set(); this.checked = false; this.value = ""; allNodes.push(this); }
  get nodeType() { return 1; }
  get className() { return [...this._cls].join(" "); } set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get classList() { const s = this._cls; return { add: (...c) => c.forEach(x => s.add(x)), remove: (...c) => c.forEach(x => s.delete(x)), toggle: (c, f) => { (f === undefined ? !s.has(c) : f) ? s.add(c) : s.delete(c); }, contains: c => s.has(c) }; }
  get firstChild() { return this.children[0] || null; }
  removeChild(k) { this.children = this.children.filter(x => x !== k); return k; }
  append(...kids) { for (const k of kids) { if (typeof k === "string") { const t = new Node("#text"); t._text = k; t.parentElement = this; this.children.push(t); } else { k.parentElement = this; this.children.push(k); } } }
  replaceChildren(...kids) { this.children = []; this.append(...kids); }
  setAttribute(k, v) { this.attrs[k] = v; if (k === "checked") this.checked = true; if (k === "value") this.value = v; }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); }
  async fire(t) { for (const fn of this.listeners[t] || []) await fn({ preventDefault() {} }); }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(""); }
  set textContent(v) { this.children = []; this._text = String(v); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { const out = []; const walk = n => { for (const c of n.children) { if (c.tag === sel) out.push(c); walk(c); } }; walk(this); return out; }
  scrollIntoView() {} remove() { if (this.parentElement) this.parentElement.removeChild(this); } click() {}
}
const byId = {};
for (const m of html.matchAll(/id="([A-Za-z0-9_]+)"/g)) byId[m[1]] = new Node("div");
for (const id of ["setup", "intro", "progress", "results", "estimateBox", "btnRun", "btnResume"]) {}
// static structure the page relies on
const liveTable = byId.liveTable; liveTable.tag = "table";
const thead = new Node("thead"), tbody = new Node("tbody"); liveTable.append(thead, tbody);
const scrollWrap = new Node("div"); scrollWrap.append(liveTable);
for (const id of ["gate", "intro", "setup", "progress", "results", "estimateBox", "btnResume"]) {}
["intro", "setup", "progress", "results", "estimateBox", "btnResume"].forEach(id => byId[id].classList.add("hidden"));
byId.reps.value = "1"; byId.reps.getAttribute = () => "1";
Object.defineProperty(byId.reps, "value", { get: () => "1", set() {} });

const storage = { _m: { "sb-abcdef-auth-token": JSON.stringify({ access_token: "admin-token", refresh_token: "r" }) }, get length() { return Object.keys(this._m).length; }, key(i) { return Object.keys(this._m)[i] ?? null; }, getItem(k) { return this._m[k] ?? null; } };
let confirmed = 0;
const document = {
  getElementById: id => byId[id] || null,
  createElement: tag => new Node(tag),
  createTextNode: t => { const n = new Node("#text"); n._text = String(t); return n; },
  querySelectorAll: sel => {
    const cls = sel.replace(/^\./, "").replace(":checked", "");
    return allNodes.filter(n => n._cls.has(cls) && (!sel.includes(":checked") || n.checked));
  },
  body: new Node("body"),
};
const windowObj = { localStorage: storage, addEventListener() {}, confirm: () => { confirmed++; return true; } };
windowObj.window = windowObj;
const ctx = vm.createContext({ window: windowObj, document, fetch: pageFetch, setTimeout, clearTimeout, console: { log() {}, warn() {}, error() {} }, URL, Blob, Date, Promise });

const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms = 20000) { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await wait(25); } return true; }
const run = code => vm.runInContext(code, ctx);

// ── pure helpers ──────────────────────────────────────────────────────────────────────────────
const pure = html.match(/\/\/ BEGIN PURE([\s\S]*?)\/\/ END PURE/)[1];
const pctx = vm.createContext({});
vm.runInContext(pure + "\nthis.f = { readSessionFrom, csvCell, reportToCsv, measuredProjection, buildPairs, usd, pct };", pctx);
const f = pctx.f;
check("readSession (v2 shape)", f.readSessionFrom({ length: 1, key: () => "sb-x-auth-token", getItem: () => '{"access_token":"t"}' })?.access_token === "t");
check("readSession (legacy currentSession)", f.readSessionFrom({ length: 1, key: () => "sb-x-auth-token", getItem: () => '{"currentSession":{"access_token":"t2"}}' })?.access_token === "t2");
check("readSession none", f.readSessionFrom({ length: 1, key: () => "other", getItem: () => "{}" }) === null);
check("readSession corrupt JSON ignored", f.readSessionFrom({ length: 1, key: () => "sb-x-auth-token", getItem: () => "{oops" }) === null);
check("csvCell quoting", f.csvCell('a,"b"\nc') === '"a,""b""\nc"' && f.csvCell("plain") === "plain" && f.csvCell(null) === "");
check("buildPairs is repetition-major", JSON.stringify(f.buildPairs(["a", "b"], 2).map(p => p.caseId + p.rep)) === '["a0","b0","a1","b1"]');
check("measuredProjection math", f.measuredProjection({ promptTokens: 8000, completionTokens: 2000 }, 2, { input: 0.1, output: 0.5 }, 10, 1).costUsd === 0.0090);
check("usd/pct formatting", f.usd(0.0123) === "$0.0123" && f.usd(12.345) === "$12.35" && f.pct(0.857) === "86%" && f.pct(null) === "—");

// ── load page ─────────────────────────────────────────────────────────────────────────────────
vm.runInContext(script, ctx);
check("page unlocks for an authorized admin", await until(() => !byId.setup.classList.contains("hidden")));
check("env badge shows preview", /preview/.test(byId.envBadge.textContent), byId.envBadge.textContent);
check("mode options rendered", byId.modes.children.length === 5);
check("run button is disabled in the static markup until an estimate exists", /id="btnRun" disabled/.test(html));

// estimate
await run("doEstimate()");
check("estimate box shown with cost table", !byId.estimateBox.classList.contains("hidden") && /Expected/.test(byId.estimateBox.textContent) && /\$/.test(byId.estimateBox.textContent));
check("plan stored with token", run("state.plan && !!state.plan.token && state.plan.plannedCalls === state.plan.caseIds.length"));

// pilot run through the real handler (one case deliberately mis-scored by the stand-in model)
const pilotIds = run("state.plan.caseIds");
const victim = pilotIds.find(i => i === "S5-RG-OCD-VS-WORRY-AR");
injectFp = { id: victim, fn: (c, items) => { items[11] = { competencyLevel: 2, evidence: [c.messages[1].content] }; } };
openAiCalls = 0;
await run("startRun()");
check("run asked for confirmation with cost", confirmed === 1);
check("run completed through handler", await until(() => !byId.results.classList.contains("hidden"), 60000));
check("one model call per case (no retries)", openAiCalls === pilotIds.length, `calls=${openAiCalls} cases=${pilotIds.length}`);
check("live table has a row per case", byId.liveTable.children[1].children.length === pilotIds.length);
const rep = run("state.report.report");
check("report built from the run", rep.overall.cases === pilotIds.length);
check("injected false positive detected end-to-end", rep.cases.find(c => c.caseId === victim).status === "FAIL" && rep.overall.fp === 1);
check("all other pilot cases PASS", rep.overall.pass === pilotIds.length - 1);
check("usage measured from OpenAI responses", rep.usage.promptTokens === 4000 * pilotIds.length && rep.usage.completionTokens === 1400 * pilotIds.length);
check("results show FAIL chip and detail table", /FAIL/.test(byId.results.textContent) && /unsupported credit/.test(byId.results.textContent));
check("pilot calibration shown", /Calibration from this pilot/.test(byId.results.textContent));
check("download buttons present (md/json/csv)", /Download report \(Markdown\)/.test(byId.results.textContent) && /Download full data \(JSON\)/.test(byId.results.textContent) && /Download item table \(CSV\)/.test(byId.results.textContent));
const csv = f.reportToCsv(JSON.parse(JSON.stringify(rep)));
check("csv has header + item rows", csv.split("\r\n").length > rep.cases.length * 10 && csv.includes("unsupported_credit"));

// click every download button: must not throw
let clickErr = null;
try { const btns = allNodes.filter(n => n.tag === "button" && /Download/.test(n.textContent)); for (const b of btns) await b.fire("click"); check("three download buttons clicked", btns.length === 3); } catch (e) { clickErr = e; }
check("download handlers do not throw", clickErr === null, clickErr && clickErr.message);

// unauthorised page state
storage._m = {};
const out2 = await (async () => { const r = await pageFetch("/api/validation-suite", { headers: {}, body: JSON.stringify({ action: "whoami" }) }); return r.status; })();
check("endpoint refuses requests without a token", out2 === 401);

console.log = realLog; console.warn = realWarn; console.error = realErr;
console.log(`\nUI self-test (SYNTHETIC — not clinical validation): ${passed} passed, ${failed} failed`);
if (failed) { for (const x of failures) console.log("  ✗ " + x); process.exit(1); }
process.exit(0);
