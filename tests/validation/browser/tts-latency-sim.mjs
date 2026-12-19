// Round 5 — server-side TTS latency, OLD (restore/pre-mobile-81dd846) vs NEW (working tree), running the REAL api/tts.js handlers
// against an in-process backend that injects fixed latencies. The numbers are SIMULATED (sandbox cannot reach Supabase / ElevenLabs);
// they show how many sequential waits each version performs, not production wall-clock times.
// Usage: node tts-latency-sim.mjs <oldAppDir> [supabaseRttMs=60] [elGenMs=350] [elSubMs=150] [runs=15]
import path from "path";
const say = (...a) => process.stdout.write(a.join(" ") + "\n"); console.log = () => {}; console.warn = () => {}; console.error = () => {};
const [oldDir, rtt = "60", gen = "350", sub = "150", runs = "15"] = process.argv.slice(2);
const RTT = +rtt, GEN = +gen, SUB = +sub, RUNS = +runs;
process.env.OPENAI_API_KEY = "x"; process.env.ELEVENLABS_API_KEY = "x"; process.env.SUPABASE_URL = "https://supabase.test"; process.env.SUPABASE_ANON_KEY = "a"; process.env.SUPABASE_SERVICE_ROLE_KEY = "s"; process.env.ADMIN_USER_IDS = "admin-1";
let table = [], nextId = 1, stats; const reset = () => { stats = { supabase: 0, elSub: 0, el: 0 }; }; reset();
const sleep = ms => new Promise(r => setTimeout(r, ms)); let cost = null;
const orig = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url); const j = (s, b) => new Response(b === undefined ? null : JSON.stringify(b), { status: s });
  if (url.hostname === "supabase.test") {
    stats.supabase++; await sleep(RTT);
    if (url.pathname.startsWith("/auth/v1/user")) return j(200, { id: "student-1" });
    if (url.pathname === "/rest/v1/ai_usage") {
      const q = k => { const v = url.searchParams.get(k); return v ? v.replace(/^eq\./, "") : null; }; const m = init.method || "GET";
      if (m === "GET") return j(200, table.filter(r => (!q("user_id") || r.user_id === q("user_id")) && (!q("feature") || r.feature === q("feature")) && (!q("usage_date") || r.usage_date === q("usage_date"))).map(r => ({ id: r.id, count: r.count, user_id: r.user_id })));
      if (m === "POST") { const b = JSON.parse(init.body); if (table.some(r => r.user_id === b.user_id && r.feature === b.feature && r.usage_date === b.usage_date)) return j(409, { code: "23505" }); table.push({ id: "r" + nextId++, ...b }); return j(201); }
      if (m === "PATCH") { const b = JSON.parse(init.body); const rows = table.filter(r => r.id === q("id") && (q("count") === null || String(r.count) === q("count"))); rows.forEach(r => { r.count = b.count; }); return j(200, rows.map(r => ({ id: r.id, count: r.count }))); }
    }
    return j(404, {});
  }
  if (url.href === "https://api.elevenlabs.io/v1/user/subscription") { stats.elSub++; await sleep(SUB); return j(200, { character_count: 100, character_limit: 30000, tier: "starter", next_character_count_reset_unix: 1790000000 }); }
  if (url.href.startsWith("https://api.elevenlabs.io/v1/text-to-speech/")) { stats.el++; await sleep(GEN); const h = { "Content-Type": "audio/mpeg" }; if (cost !== null) h["character-cost"] = String(cost); return new Response(new Uint8Array(16000), { status: 200, headers: h }); }
  return orig(input, init);
};
function mkRes(t0) { const r = { statusCode: 200, headers: {}, firstByteMs: null, setHeader(k, v) { r.headers[k] = v; }, status(c) { r.statusCode = c; return r; }, json(b) { r.body = b; r.firstByteMs ??= performance.now() - t0; return r; }, end(b) { r.firstByteMs ??= performance.now() - t0; return r; }, send(b) { return r.end(b); } }; return r; }
async function once(handler, budgetMod, { staleSub }) {
  if (staleSub) budgetMod._resetSubscriptionCache();
  reset(); const t0 = performance.now(); const res = mkRes(t0);
  await handler({ method: "POST", headers: { authorization: "Bearer student-1" }, body: { text: "I have been feeling very low for the last three months and cannot sleep.", category: "Depression", gender: "male", lang: "en" } }, res);
  return { ms: res.firstByteMs, fnMs: performance.now() - t0, status: res.statusCode, ...stats };
}
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const load = async (dir) => ({ tts: (await import(path.join(dir, "api/tts.js") + "?v=" + Math.random())).default, budget: await import(path.join(dir, "api/_ttsBudget.js")) });
const OLD = await load(oldDir), NEW = await load(path.resolve("."));
say(`Simulated latencies: Supabase round-trip ${RTT} ms, ElevenLabs generation ${GEN} ms, ElevenLabs account-usage GET ${SUB} ms, ${RUNS} runs each (medians)\n`);
const rows = [];
for (const [scenario, opts, c] of [["warm, usage cache fresh, settle needed (cost differs from estimate)", { staleSub: false }, 30], ["warm, usage cache fresh, no settle (cost = estimate)", { staleSub: false }, null], ["usage cache stale (every 60 s), settle needed", { staleSub: true }, 30]]) {
  const out = {};
  for (const [name, impl] of [["old", OLD], ["new", NEW]]) {
    table = []; cost = c; const rs = [];
    await once(impl.tts, impl.budget, opts); // warm-up run (JIT, module init)
    for (let i = 0; i < RUNS; i++) { if (name === "new" || true) { rs.push(await once(impl.tts, impl.budget, opts)); } }
    out[name] = { ms: med(rs.map(r => r.ms)), fn: med(rs.map(r => r.fnMs)), supabase: rs[0].supabase, elSub: rs[0].elSub, status: rs[0].status };
  }
  rows.push({ scenario, ...out });
}
for (const r of rows) say(`${r.scenario}\n   OLD: audio sent after ${r.old.ms.toFixed(0)} ms (supabase calls ${r.old.supabase}, EL usage GET ${r.old.elSub}, status ${r.old.status})\n   NEW: audio sent after ${r.new.ms.toFixed(0)} ms (supabase calls ${r.new.supabase}, EL usage GET ${r.new.elSub}, status ${r.new.status}; function finishes at ${r.new.fn.toFixed(0)} ms)\n   saved: ${(r.old.ms - r.new.ms).toFixed(0)} ms (${(100 * (r.old.ms - r.new.ms) / r.old.ms).toFixed(0)} %)\n`);
globalThis.__latencyRows = rows;
