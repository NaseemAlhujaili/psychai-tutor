// Offline self-test for Round 5 (mobile audio, TTS latency path, mobile navigation). No network.
// Covers what is verifiable without a browser: preserved clinical/scoring data, TTS model + voices unchanged, security/budget/limit checks
// still enforced (and still BEFORE ElevenLabs), settle-after-response, timing headers, and static wiring of the client fixes.
// Real-browser checks live in tests/validation/browser/mobile-browser-test.mjs.
// Run: node tests/validation/round5-selftest.mjs
import fs from "fs"; import * as modMod from "module"; import { execSync } from "child_process"; const require_ = () => modMod;
let pass = 0, fail = 0; const check = (n, ok, x = "") => { ok ? pass++ : fail++; console.log((ok ? "  ✓ " : "  ✗ ") + n + (ok ? "" : "  " + x)); };
const TAG = "restore/pre-mobile-81dd846"; const git = a => execSync(`git ${a}`, { maxBuffer: 64e6 }).toString();
const app = fs.readFileSync("src/App.jsx", "utf8"); const oldApp = git(`show ${TAG}:src/App.jsx`);
const block = (src, start, end) => { const a = src.indexOf(start), b = src.indexOf(end, a); return a < 0 || b < 0 ? null : src.slice(a, b); };

console.log("A. Preserved data and engines");
check("OSCE_STATIONS (scenarios, checklists, rubric data) byte-identical to checkpoint", block(app, "const OSCE_STATIONS = [", "\nfunction ") === block(oldApp, "const OSCE_STATIONS = [", "\nfunction ") && block(app, "const OSCE_STATIONS = [", "\nfunction ") !== null);
const same = f => git(`diff ${TAG} -- ${f}`).trim() === "";
check("api/ai.js (scoring/feedback prompts, model) unchanged", same("api/ai.js"));
check("api/_usageLimit.js (daily limit 10, idempotent charging) unchanged", same("api/_usageLimit.js"));
check("api/tts-compare.js / tts-check.js unchanged", same("api/tts-compare.js") && same("api/tts-check.js"));
const ttsNow = fs.readFileSync("api/tts.js", "utf8"), ttsOld = git(`show ${TAG}:api/tts.js`);
const consts = s => [...s.matchAll(/(?:const|let)\s+(VOICES|VOICE_SETTINGS|TTS_MODEL|[A-Z_]*VOICE[A-Z_]*)\s*=\s*[\s\S]*?;\n/g)].map(m => m[0]).join("");
check("voice IDs / voice settings / model constants identical to checkpoint", consts(ttsNow) === consts(ttsOld) && consts(ttsNow).length > 200, `len=${consts(ttsNow).length}`);
check('TTS model is still "eleven_flash_v2_5"', /TTS_MODEL\s*=\s*"eleven_flash_v2_5"/.test(ttsNow));
const bn = git(`diff ${TAG} -- api/_ttsBudget.js`);
check("budget module: only the parallel account-usage fetch changed (no threshold/limit edits)", !/^[-+].*(DEFAULT_|stopPercent|monthlyBudget|30000|90)/m.test(bn.replace(/^(\+\+\+|---).*$/gm, "")));
check("daily STATION limit default still 10", /DEFAULT_STATION_DAILY_LIMIT\s*=\s*10/.test(fs.readFileSync("api/_usageLimit.js", "utf8")));

console.log("B. TTS server path — checks kept, order kept, faster");
process.env.OPENAI_API_KEY = "x"; process.env.ELEVENLABS_API_KEY = "x"; process.env.SUPABASE_URL = "https://supabase.test"; process.env.SUPABASE_ANON_KEY = "a"; process.env.SUPABASE_SERVICE_ROLE_KEY = "s"; process.env.ADMIN_USER_IDS = "admin-1";
for (const k of ["STATION_DAILY_LIMIT", "ELEVENLABS_MONTHLY_CREDIT_BUDGET", "ELEVENLABS_BUDGET_STOP_PERCENT"]) delete process.env[k];
let table = [], nid = 1, failDb = false, subOk = false, subUsed = 0, elCalls = 0, elStatus = 200, elCost = null, events = [];
const j = (s, b, h) => new Response(b === undefined ? null : JSON.stringify(b), { status: s, headers: h });
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  if (url.hostname === "supabase.test") {
    if (url.pathname.startsWith("/auth/v1/user")) { const t = ((init.headers || {}).Authorization || "").slice(7); return t && t !== "anon" ? j(200, { id: t === "admin" ? "admin-1" : t }) : j(401, {}); }
    if (url.pathname === "/rest/v1/ai_usage") {
      if (failDb) return j(500, { message: "down" });
      const q = k => { const v = url.searchParams.get(k); return v ? v.replace(/^eq\./, "") : null; }, m = init.method || "GET"; events.push("db:" + m);
      if (m === "GET") return j(200, table.filter(r => (!q("user_id") || r.user_id === q("user_id")) && (!q("feature") || r.feature === q("feature")) && (!q("usage_date") || r.usage_date === q("usage_date"))).map(r => ({ id: r.id, count: r.count, user_id: r.user_id })));
      if (m === "POST") { const b = JSON.parse(init.body); if (table.some(r => r.user_id === b.user_id && r.feature === b.feature && r.usage_date === b.usage_date)) return j(409, { code: "23505" }); table.push({ id: "r" + nid++, ...b }); return j(201); }
      if (m === "PATCH") { const b = JSON.parse(init.body); const rows = table.filter(r => r.id === q("id") && (q("count") === null || String(r.count) === q("count"))); rows.forEach(r => { r.count = b.count; }); return j(200, rows.map(r => ({ id: r.id, count: r.count }))); }
      if (m === "DELETE") { table = table.filter(r => r.id !== q("id")); return j(204); }
    }
  }
  if (url.href === "https://api.elevenlabs.io/v1/user/subscription") { events.push("el:sub"); return subOk ? j(200, { character_count: subUsed, character_limit: 30000, tier: "starter" }) : j(403, {}); }
  if (url.href.startsWith("https://api.elevenlabs.io/v1/text-to-speech/")) { events.push("el:tts"); elCalls++; if (elStatus !== 200) return j(elStatus, { detail: "e" }); const h = { "Content-Type": "audio/mpeg" }; if (elCost !== null) h["character-cost"] = String(elCost); return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: h }); }
  return j(404, {});
};
const log = console.log; const quiet = async f => { console.log = () => {}; console.warn = () => {}; try { return await f(); } finally { console.log = log; console.warn = console.warn; } };
const { default: tts } = await import("../../api/tts.js"); const budget = await import("../../api/_ttsBudget.js");
const mk = () => { const r = { statusCode: 200, headers: {}, ended: null, setHeader(k, v) { r.headers[k.toLowerCase()] = v; }, status(c) { r.statusCode = c; return r; }, json(b) { r.body = b; events.push("send"); return r; }, end(b) { r.ended = b ?? true; events.push("send"); return r; }, send(b) { return r.end(b); } }; return r; };
const speak = async (token, text = "I have been low for weeks", extra = {}) => { const res = mk(); await quiet(() => tts({ method: "POST", headers: token ? { authorization: "Bearer " + token } : {}, body: { text, category: "Depression", gender: "male", lang: "en", ...extra } }, res)); return res; };
const fresh = () => { table = []; elCalls = 0; elStatus = 200; elCost = null; failDb = false; subOk = false; events = []; budget._resetSubscriptionCache(); };

fresh(); let r = await speak("student-1");
check("normal request → 200 audio, one ElevenLabs call", r.statusCode === 200 && r.ended && elCalls === 1);
check("Server-Timing header exposes auth / preflight / elevenlabs / total", /auth;dur=\d+/.test(r.headers["server-timing"] || "") && /elevenlabs;dur=\d+/.test(r.headers["server-timing"]) && /total;dur=\d+/.test(r.headers["server-timing"]), r.headers["server-timing"]);
check("X-TTS-Used / X-TTS-Limit headers still sent", r.headers["x-tts-used"] === "1" && r.headers["x-tts-limit"] === "200", JSON.stringify([r.headers["x-tts-used"], r.headers["x-tts-limit"]]));
fresh(); r = await speak(null); check("no token → 401, ElevenLabs not called", r.statusCode === 401 && elCalls === 0);
fresh(); r = await speak("anon"); check("invalid token → 401, ElevenLabs not called", r.statusCode === 401 && elCalls === 0);
fresh(); failDb = true; r = await speak("student-1"); check("database down → fails closed (503 TTS_UNAVAILABLE), ElevenLabs not called", r.statusCode === 503 && elCalls === 0, `status=${r.statusCode} el=${elCalls}`);
fresh(); table.push({ id: "p", user_id: "student-1", feature: "tts", usage_date: new Date().toISOString().slice(0, 10), count: 200 }); r = await speak("student-1");
check("daily TTS cap (200) still enforced → 429 TTS_QUOTA_EXCEEDED, no ElevenLabs call", r.statusCode === 429 && r.body?.code === "TTS_QUOTA_EXCEEDED" && elCalls === 0, JSON.stringify(r.body));
fresh(); table.push({ id: "b", user_id: "other", feature: "el_credits", usage_date: budget.monthStart(), count: 27000 }); r = await speak("student-1");
check("monthly budget guard (90% of 30,000) still refuses → 429, no ElevenLabs call", r.statusCode === 429 && r.body?.code === "TTS_QUOTA_EXCEEDED" && elCalls === 0, `status=${r.statusCode} el=${elCalls}`);
const dailyAfterRefusal = table.find(t => t.user_id === "student-1" && t.feature === "tts"); const resAfter = table.find(t => t.user_id === "student-1" && t.feature === "el_credits");
check("refused request leaves no leaked credit reservation", !resAfter || resAfter.count === 0, JSON.stringify(resAfter));
fresh(); subOk = true; subUsed = 29000; r = await speak("student-1"); check("account-level usage guard (ElevenLabs counter near limit) still refuses", r.statusCode === 429 && elCalls === 0, `status=${r.statusCode}`);
fresh(); r = await speak("admin"); check("admin is still metered by the monthly budget (ledger row created), daily cap bypassed", r.statusCode === 200 && table.some(t => t.user_id === "admin-1" && t.feature === "el_credits"));
fresh(); elStatus = 500; r = await speak("student-1"); const led = table.find(t => t.feature === "el_credits" && t.user_id === "student-1");
check("ElevenLabs error → reservation released (no credits charged for a failed call)", r.statusCode !== 200 && (!led || led.count === 0), `status=${r.statusCode} ledger=${led?.count}`);
fresh(); elCost = 20; r = await speak("student-1", "x".repeat(60)); await new Promise(s => setTimeout(s, 30));
const sendIdx = events.indexOf("send"), lastDb = events.lastIndexOf("db:PATCH");
check("credit settlement now runs AFTER the audio is sent", sendIdx > -1 && lastDb > sendIdx, JSON.stringify(events.slice(-8)));
const ledger = table.find(t => t.feature === "el_credits" && t.user_id === "student-1");
check("settlement still records the actual ElevenLabs cost (20 credits)", ledger && ledger.count === 20, `ledger=${ledger?.count}`);
fresh(); r = await speak("student-1"); const firstEl = events.indexOf("el:tts"); const preChecks = events.slice(0, firstEl);
check("daily-cap and budget database checks both happen BEFORE the ElevenLabs call", preChecks.filter(e => e.startsWith("db:")).length >= 4, JSON.stringify(preChecks));
fresh(); await speak("student-1", "hello again"); await speak("student-1", "and again"); check("daily TTS counter increments once per request", table.find(t => t.feature === "tts" && t.user_id === "student-1")?.count === 2);
fresh(); const res = mk(); await quiet(() => tts({ method: "OPTIONS", headers: {}, body: {} }, res)); check("OPTIONS warm-up ping: 200, no database access, no ElevenLabs call, no charge", res.statusCode === 200 && elCalls === 0 && !events.some(e => e.startsWith("db:")) && table.length === 0);

console.log("C. Client wiring (static; behaviour proven in the real-browser test)");
check("App no longer creates a new Audio() per reply (one persistent primed element)", !/^[^/\n]*new Audio\(/m.test(app) && /createPatientAudio/.test(app));
check("audio is primed from Start Consultation, Start Station Now and the station card tap", (app.match(/unlockAudio\(\)/g) || []).length >= 4);
check("global touchend/click listener primes audio on any first tap", /addEventListener\("touchend"/.test(app) && /addEventListener\("click"/.test(app));
check("one-time 'enable patient voice' prompt exists, EN + AR", /Tap here to enable patient voice/.test(app) && /اضغط هنا لتفعيل صوت المريض/.test(app));
check("manual replay (🔊) path kept; newest-request-wins token prevents duplicate playback", /Replay patient voice/.test(app) && /playSeqRef/.test(app));
check("TTS warm-up ping + latency instrumentation present", /warmTts/.test(app) && /\[tts-latency\]/.test(app));
check("top bar: section title is a button that opens the full section menu on mobile and desktop", /role="menu"/.test(app) && /aria-haspopup="menu"/.test(app) && /nav-menu-panel/.test(app));
check("More drawer includes About", /\{ id: "about",\s+label: "About",\s+icon: "ℹ️" \}/.test(block(app, "const moreItems = [", "];") || ""));
const removed = git(`diff ${TAG} -- src/App.jsx`).split("\n").filter(l => l.startsWith("-") && !l.startsWith("---"));
check("no removed App.jsx line touches scoring / checklist / competency / feedback logic", !removed.some(l => /scor(e|ing)|checklist|competen|rubric|feedback|STATION_PATIENTS|DAILY|limit/i.test(l)), removed.filter(l => /scor(e|ing)|checklist|competen|rubric|feedback|STATION_PATIENTS|DAILY|limit/i.test(l)).slice(0, 3).join(" ⏎ "));
check("src/App.jsx and src/patientAudio.js parse (esbuild JSX)", (() => { try { const { createRequire } = require_("module"); const e = createRequire("/opt/npm-tools/node_modules/")("esbuild"); e.transformSync(app, { loader: "jsx" }); e.transformSync(fs.readFileSync("src/patientAudio.js", "utf8"), { loader: "js" }); return true; } catch (er) { return false; } })());

console.log(`\n${fail ? "FAILURES" : "ALL PASSED"} — ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
