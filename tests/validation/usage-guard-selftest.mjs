// Offline self-test for the pre-production hardening (no network, no real OpenAI/Supabase):
//   • usage limits fail CLOSED (missing config / backend errors → 503, never "allowed")
//   • osce_start_station is charged atomically (parallel requests cannot exceed the daily limit)
//   • osce_msg / osce_completed_station / osce_score are refused unless a station was started today
//   • feedback/score calls are capped per started station; admins bypass; the validation suite is exempt
//   • diagnostic endpoints are admin-only and ignore ?secret=
// Run: node tests/validation/usage-guard-selftest.mjs
let pass = 0, fail = 0;
const check = (name, ok, extra = "") => { ok ? pass++ : fail++; console.log((ok ? "  ✓ " : "  ✗ ") + name + (ok ? "" : "  " + extra)); };

process.env.OPENAI_API_KEY = "test-key-not-real";
process.env.ELEVENLABS_API_KEY = "test-el-key";
process.env.SUPABASE_URL = "https://supabase.test";
process.env.SUPABASE_ANON_KEY = "anon-not-real";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-not-real";
process.env.ADMIN_USER_IDS = "admin-1";
process.env.DIAGNOSTIC_SECRET = "legacy-secret";
process.env.STATION_DAILY_LIMIT = "3"; // these mechanics checks were written for a limit of 3; the default (10) is covered by round3-selftest

// ── in-memory Supabase stand-in ──────────────────────────────────────────────
let table = [];            // ai_usage rows
let failBackend = false;   // simulate Supabase outage
let nextId = 1;
const today = new Date().toISOString().slice(0, 10);
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const j = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status });
  if (url.href.startsWith("https://supabase.test/auth/v1/user")) {
    const t = (init.headers && init.headers.Authorization) || "";
    const id = { "Bearer admin": "admin-1", "Bearer u1": "user-1", "Bearer u2": "user-2" }[t];
    return id ? j(200, { id }) : j(401, {});
  }
  if (url.pathname === "/rest/v1/ai_usage") {
    if (failBackend) return j(500, { message: "down" });
    const q = (k) => { const v = url.searchParams.get(k); return v ? v.replace(/^eq\./, "") : null; };
    const method = init.method || "GET";
    if (method === "GET") {
      const rows = table.filter(r => (!q("user_id") || r.user_id === q("user_id")) && (!q("feature") || r.feature === q("feature")) && (!q("usage_date") || r.usage_date === q("usage_date")));
      await Promise.resolve();
      return j(200, rows.map(r => ({ id: r.id, count: r.count })));
    }
    if (method === "POST") {
      const b = JSON.parse(init.body);
      if (table.some(r => r.user_id === b.user_id && r.feature === b.feature && r.usage_date === b.usage_date)) return j(409, { code: "23505" });
      table.push({ id: "row" + nextId++, ...b }); return j(201);
    }
    if (method === "PATCH") {
      const b = JSON.parse(init.body);
      const rows = table.filter(r => r.id === q("id") && (q("count") === null || String(r.count) === q("count")));
      rows.forEach(r => { r.count = b.count; });
      return j(200, rows.map(r => ({ id: r.id, count: r.count })));
    }
  }
  if (url.href === "https://api.openai.com/v1/chat/completions") {
    return j(200, { choices: [{ message: { content: "ok-from-model" }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } });
  }
  if (url.href.startsWith("https://api.elevenlabs.io/")) return j(200, { name: "voice" });
  return originalFetch(input, init);
};

const { default: ai } = await import("../../api/ai.js");
const { default: modelCheck } = await import("../../api/model-check.js");
const { default: ttsCheck } = await import("../../api/tts-check.js");
const { default: scoreCompare } = await import("../../api/score-compare.js");
const { INTERNAL_CALL } = await import("../../api/_usageLimit.js");

function mkRes() { const r = { statusCode: 200, body: null, headers: {}, setHeader(k, v) { r.headers[k] = v; }, status(c) { r.statusCode = c; return r; }, json(b) { r.body = b; return r; }, end() { return r; }, send(b) { r.body = b; return r; } }; return r; }
async function call(handler, { method = "POST", token, body, query = {}, internal = false }) {
  const req = { method, headers: token ? { authorization: "Bearer " + token } : {}, body, query };
  if (internal) req[INTERNAL_CALL] = true;
  const res = mkRes(); await handler(req, res); return res;
}
const ask = (token, feature, extra = {}) => call(ai, { token, body: { feature, messages: [{ role: "user", content: "hi" }], meta: {}, ...extra } });

console.log("A. station guard — nothing works without a started station");
for (const f of ["osce_msg", "osce_completed_station", "osce_score"]) {
  const r = await ask("u1", f);
  check(`${f} without start → 403 STATION_NOT_STARTED`, r.statusCode === 403 && r.body.code === "STATION_NOT_STARTED", JSON.stringify(r.body));
}

console.log("B. atomic charge at start");
const starts = await Promise.all([1, 2, 3, 4, 5, 6].map(() => ask("u1", "osce_start_station")));
const ok = starts.filter(r => r.statusCode === 200 && r.body.charged === true).length;
const limited = starts.filter(r => r.statusCode === 429 && r.body.code === "DAILY_LIMIT_REACHED").length;
check("6 parallel starts → exactly 3 charged, 3 refused", ok === 3 && limited === 3, `ok=${ok} limited=${limited}`);
check("counter row ends at exactly 3", table.find(r => r.user_id === "user-1" && r.feature === "osce_start_station")?.count === 3);
const chk = await ask("u1", "osce_start_station", { checkOnly: true });
check("checkOnly reports 0 remaining and does not charge", chk.statusCode === 429 && table.find(r => r.feature === "osce_start_station" && r.user_id === "user-1").count === 3);

console.log("C. after a start, chat / feedback / scoring work (response shape unchanged)");
const m = await ask("u1", "osce_msg");
check("osce_msg → 200 with text", m.statusCode === 200 && m.body.text === "ok-from-model" && m.body.used === null && m.body.remaining === null, JSON.stringify(m.body));
const fb = await ask("u1", "osce_completed_station");
check("osce_completed_station → 200", fb.statusCode === 200 && fb.body.text === "ok-from-model");
const sc = await ask("u1", "osce_score", { meta: { checklist: [] } });
check("osce_score → 200", sc.statusCode === 200 || sc.statusCode === 400 /* prompt builder may need a checklist; guard must have passed */, JSON.stringify(sc.body));
check("guard passed for score (not 403/429/503)", ![403, 429, 503].includes(sc.statusCode));

console.log("D. per-station ceiling (3 stations × 10 = 30 feedback calls)");
let last;
for (let i = 0; i < 40; i++) { last = await ask("u1", "osce_completed_station"); if (last.statusCode !== 200) break; }
check("feedback calls stop at the ceiling with STATION_CALL_LIMIT", last.statusCode === 429 && last.body.code === "STATION_CALL_LIMIT", JSON.stringify(last.body));
check("guard counter capped at 30", table.find(r => r.user_id === "user-1" && r.feature === "guard_feedback").count === 30);

console.log("E. fail closed");
failBackend = true;
for (const f of ["osce_start_station", "osce_msg", "osce_score", "osce_completed_station", "ddx", "mcq", "mse"]) {
  const r = await ask("u2", f);
  check(`${f} with Supabase down → 503 USAGE_UNAVAILABLE`, r.statusCode === 503 && r.body.code === "USAGE_UNAVAILABLE", `${r.statusCode} ${JSON.stringify(r.body)}`);
}
failBackend = false;
check("outage did not create or charge anything", !table.some(r => r.user_id === "user-2"));
{
  const saved = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // module reads the key at import time → simulate by re-importing with the key removed
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const fresh = await import("../../api/_usageLimit.js?nokey=1");
  let threw = false; try { await fresh.checkUsage("user-2", "mcq"); } catch (e) { threw = /not configured/.test(e.message); }
  check("missing SUPABASE_SERVICE_ROLE_KEY → checkUsage throws (no silent allow)", threw);
  process.env.SUPABASE_SERVICE_ROLE_KEY = saved;
}

console.log("F. exemptions");
const adm = await ask("admin", "osce_score", { meta: { checklist: [] } });
check("admin bypasses the station guard", ![403, 429, 503].includes(adm.statusCode));
const admStart = await ask("admin", "osce_start_station");
check("admin start: charged flag, no limit, nothing written", admStart.statusCode === 200 && admStart.body.charged === true && admStart.body.limit === null && !table.some(r => r.user_id === "admin-1"));
const internal = await call(ai, { token: "u2", body: { feature: "osce_score", messages: [{ role: "user", content: "hi" }], meta: { checklist: [] } }, internal: true });
check("trusted in-process call (validation suite) is exempt from the guard", ![403, 429, 503].includes(internal.statusCode));
const spoof = await call(ai, { token: "u2", body: { feature: "osce_score", messages: [], meta: { checklist: [], __internal: true, INTERNAL_CALL: true } } });
check("HTTP-style body cannot spoof the internal marker", spoof.statusCode === 403);

console.log("G. other limited features still count normally");
for (let i = 0; i < 5; i++) await ask("u2", "mcq");
const sixth = await ask("u2", "mcq");
check("mcq: 5 allowed, 6th → 429", sixth.statusCode === 429 && table.find(r => r.user_id === "user-2" && r.feature === "mcq").count === 5);

console.log("H. diagnostic endpoints are admin-only and ignore ?secret=");
for (const [name, h] of [["model-check", modelCheck], ["tts-check", ttsCheck], ["score-compare", scoreCompare]]) {
  const noAuth = await call(h, { method: "GET", query: { secret: "legacy-secret" } });
  check(`${name}: ?secret= alone → 401`, noAuth.statusCode === 401, String(noAuth.statusCode));
  const student = await call(h, { method: "GET", token: "u1", query: { secret: "legacy-secret" } });
  check(`${name}: logged-in student (even with ?secret=) → 403`, student.statusCode === 403, String(student.statusCode));
}
const adminTts = await call(ttsCheck, { method: "GET", token: "admin" });
check("tts-check: admin passes the auth gate", adminTts.statusCode !== 401 && adminTts.statusCode !== 403, String(adminTts.statusCode));
const adminModel = await call(modelCheck, { method: "GET", token: "admin" });
check("model-check: admin passes the auth gate", adminModel.statusCode !== 401 && adminModel.statusCode !== 403, String(adminModel.statusCode));
const adminCompare = await call(scoreCompare, { method: "GET", token: "admin", query: { station: "NoSuchStation" } });
check("score-compare: admin passes the auth gate (400 = unknown station, no model calls)", adminCompare.statusCode === 400, String(adminCompare.statusCode));

console.log("I. admin ID matching tolerates how people paste it into Vercel");
{
  const saved = process.env.ADMIN_USER_IDS;
  for (const [label, val] of [["quoted + uppercase + spaces", ' "ADMIN-1" , someone-else '], ["semicolon/newline separated", "x;\nadmin-1"], ["single quotes", "'admin-1'"]]) {
    process.env.ADMIN_USER_IDS = val;
    const r = await ask("admin", "osce_start_station");
    check(`admin recognised: ${label}`, r.statusCode === 200 && r.body.adminBypass === true, JSON.stringify(r.body));
  }
  process.env.ADMIN_USER_IDS = "admin-10";
  const near = await ask("admin", "osce_start_station");
  check("near-miss ID (admin-10 vs admin-1) is NOT treated as admin", near.body.adminBypass !== true, JSON.stringify(near.body));
  process.env.ADMIN_USER_IDS = saved;
}
console.log("J. a refused start is logged and does not consume the allowance");
{
  const before = table.find(r => r.user_id === "user-1" && r.feature === "osce_start_station").count;
  const warns = []; const w = console.warn; console.warn = (...a) => { warns.push(a.join(" ")); };
  const r = await ask("u1", "osce_start_station");
  console.warn = w;
  check("429 returned", r.statusCode === 429 && r.body.code === "DAILY_LIMIT_REACHED");
  check("counter unchanged by the refused request", table.find(x => x.user_id === "user-1" && x.feature === "osce_start_station").count === before);
  check("warning logged with user id and adminIdsConfigured", warns.some(l => /DAILY_LIMIT_REACHED/.test(l) && /user-1/.test(l) && /adminIdsConfigured: 1/.test(l)), warns.join("|"));
}

console.log(`\n${fail === 0 ? "ALL PASSED" : "FAILURES"} — ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
