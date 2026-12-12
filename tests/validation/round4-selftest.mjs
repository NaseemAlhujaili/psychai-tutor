// Offline self-test for Round 4 (no network, no real OpenAI / ElevenLabs / Supabase). Covers:
//   A. Medical Student stations — single source of truth, same patient on card / briefing / persona / voice; scenario text,
//      checklists and rubric byte-identical to the pre-Round-4 checkpoint (scoring data untouched).
//   B. Daily-limit notification — exact English / Arabic wording, configured limit, accurate reset day, both levels.
//   C. ElevenLabs monthly budget guard — ledger, env config, concurrency, settle/release, admins included, fail-safe fallback.
//   D. Voice-model comparison endpoint — admin only, identical voices/settings, budget enforced.
//   E. Wiring and preserved behaviour.
// Run: node tests/validation/round4-selftest.mjs
import fs from "fs";
import { execSync } from "child_process";
let pass = 0, fail = 0;
const check = (name, ok, extra = "") => { ok ? pass++ : fail++; console.log((ok ? "  ✓ " : "  ✗ ") + name + (ok ? "" : "  " + extra)); };

process.env.OPENAI_API_KEY = "test-key-not-real";
process.env.ELEVENLABS_API_KEY = "test-el-key";
process.env.SUPABASE_URL = "https://supabase.test";
process.env.SUPABASE_ANON_KEY = "anon-not-real";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-not-real";
process.env.ADMIN_USER_IDS = "admin-1";
for (const k of ["STATION_DAILY_LIMIT", "ELEVENLABS_MONTHLY_CREDIT_BUDGET", "ELEVENLABS_BUDGET_STOP_PERCENT"]) delete process.env[k];

// ── in-memory Supabase / ElevenLabs stand-ins ────────────────────────────────
let table = []; let failBackend = false; let nextId = 1;
let el = { calls: [], mode: "ok", cost: null, subscription: "unreadable", subUsed: 0, subLimit: 30000, delayMs: 0 };
const resetEl = () => { el = { calls: [], mode: "ok", cost: null, subscription: "unreadable", subUsed: 0, subLimit: 30000, delayMs: 0 }; };
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const j = (status, body, headers) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
  if (url.href.startsWith("https://supabase.test/auth/v1/user")) {
    const t = (init.headers && init.headers.Authorization) || "";
    const id = t.startsWith("Bearer ") ? ({ admin: "admin-1" }[t.slice(7)] ?? t.slice(7)) : null;
    return id && id !== "anon" ? j(200, { id }) : j(401, {});
  }
  if (url.pathname === "/rest/v1/ai_usage") {
    if (failBackend) return j(500, { message: "down" });
    const q = (k) => { const v = url.searchParams.get(k); return v ? v.replace(/^eq\./, "") : null; };
    const method = init.method || "GET";
    if (method === "GET") {
      const rows = table.filter(r => (!q("user_id") || r.user_id === q("user_id")) && (!q("feature") || r.feature === q("feature")) && (!q("usage_date") || r.usage_date === q("usage_date")));
      await new Promise(r => setTimeout(r, 1));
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
    if (method === "DELETE") { table = table.filter(r => r.id !== q("id")); return j(204); }
  }
  if (url.href === "https://api.openai.com/v1/chat/completions") return j(200, { choices: [{ message: { content: "ok-from-model" }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } });
  if (url.href === "https://api.elevenlabs.io/v1/user/subscription") {
    if (el.subscription === "unreadable") return j(403, { detail: "missing permission user_read" });
    return j(200, { character_count: el.subUsed, character_limit: el.subLimit, tier: "starter", next_character_count_reset_unix: 1790000000 });
  }
  if (url.href.startsWith("https://api.elevenlabs.io/v1/text-to-speech/")) {
    el.calls.push({ voice: url.pathname.split("/").pop(), body: JSON.parse(init.body) });
    if (el.delayMs) await new Promise(r => setTimeout(r, el.delayMs));
    if (el.mode !== "ok") return j(el.mode, { detail: "error" });
    const h = { "Content-Type": "audio/mpeg" }; if (el.cost !== null) h["character-cost"] = String(el.cost);
    return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200, headers: h });
  }
  return originalFetch(input, init);
};

const { default: ai } = await import("../../api/ai.js");
const { default: tts } = await import("../../api/tts.js");
const { default: compare, COMPARE_SAMPLES } = await import("../../api/tts-compare.js");
const { default: ttsCheck } = await import("../../api/tts-check.js");
const budget = await import("../../api/_ttsBudget.js");

function mkRes() { const r = { statusCode: 200, body: null, headers: {}, setHeader(k, v) { r.headers[k] = v; }, status(c) { r.statusCode = c; return r; }, json(b) { r.body = b; return r; }, end(b) { if (b) r.body = b; return r; }, send(b) { r.body = b; return r; } }; return r; }
async function call(handler, token, body, method = "POST") { const res = mkRes(); await handler({ method, headers: token ? { authorization: "Bearer " + token } : {}, body }, res); return res; }
const speak = (token, text = "Hello doctor", extra = {}) => call(tts, token, { text, category: "Psychosis", gender: "male", lang: "en", ...extra });
const ledger = () => table.filter(r => r.feature === "el_credits").reduce((n, r) => n + r.count, 0);
const month = new Date().toISOString().slice(0, 7) + "-01";
const reset = () => { table = []; resetEl(); failBackend = false; };
const uuid = () => (globalThis.crypto?.randomUUID?.() ?? ("c" + Math.random().toString(36).slice(2) + Date.now().toString(36)));

// ═════════════════════════════════════════════════════════════════════════════
console.log("A. Medical Student stations (real code from src/App.jsx)");
const src = fs.readFileSync("src/App.jsx", "utf8");
const colourConsts = (src.match(/^const [A-Z_]+\s*= "#[0-9A-Fa-f]+";$/gm) || []).join("\n");
const a0 = src.indexOf("const ARABIC_NAMES");
const b0 = src.indexOf("function buildTraineePersona(station, profile) {");
const profileCode = src.slice(a0, src.indexOf("\n}\n", b0) + 3);
const s0 = src.indexOf("const OSCE_STATIONS = [");
const stationsCode = src.slice(s0, src.indexOf("\n];\n", s0) + 4);
const M = new Function(colourConsts + "\n" + profileCode + "\n" + stationsCode +
  "\nreturn { OSCE_STATIONS, STATION_PATIENTS, buildStationProfile, buildStudentPersona, buildTraineePersona, traineeStemText };")();
const five = M.OSCE_STATIONS.filter(s => M.STATION_PATIENTS[s.category]);
check("five stations, each with exactly one patient record", five.length === 5 && Object.keys(M.STATION_PATIENTS).length === 5);

const EXPECT = {
  Psychosis:  { name: "Faisal",   age: 21, gender: "male",   occ: "university student",       marital: "single",  pron: "male" },
  Depression: { name: "Tariq",    age: 42, gender: "male",   occ: "pharmacist",               marital: "married", pron: "male" },
  Mania:      { name: "Omar",     age: 30, gender: "male",   occ: "businessman",              marital: "married", pron: "male" },
  OCD:        { name: "Noura",    age: 24, gender: "female", occ: "pharmacy student",         marital: "single",  pron: "female" },
  Anxiety:    { name: "Mohammed", age: 38, gender: "male",   occ: "secondary school teacher", marital: "married", pron: "male" },
};
for (const st of five) {
  const e = EXPECT[st.category]; const tag = `${st.category}:`;
  const p = M.buildStationProfile(st);
  const persona = M.buildStudentPersona(st, p);
  const text = [st.presenting, st.briefing].join(" ");
  check(`${tag} Student card = original patient (${e.name}, ${e.age}, ${e.gender}, ${e.occ}, ${e.marital})`,
    p.firstName === e.name && p.age === e.age && p.gender === e.gender && p.occupation.toLowerCase() === e.occ && p.maritalStatus.toLowerCase() === e.marital, JSON.stringify(p));
  check(`${tag} persona = original persona verbatim, same name/age/occupation as the card`, persona.startsWith(st.patientPersona) && persona.includes(`You are ${e.name}, a ${e.age}-year-old ${e.occ}`), persona.slice(0, 90));
  check(`${tag} persona social background agrees with the card (${p.maritalStatus} / ${p.familyContext})`,
    persona.includes("SOCIAL BACKGROUND") && persona.toLowerCase().includes("you are " + e.marital) && (e.marital === "single" ? /live at home with your family/.test(persona) : /live with your wife/.test(persona)));
  check(`${tag} persona keeps hidden personality note, no Trainee overlay`, persona.includes("HIDDEN PERSONALITY NOTE") && !persona.includes("TRAINEE LEVEL"));
  const male = /\b(he|his|him)\b/i, female = /\b(she|her)\b/i;
  const pron = e.pron === "male" ? male : female, opp = e.pron === "male" ? /\b(her)\b/i : /\b(his|him)\b/i;
  check(`${tag} presenting/briefing text uses ${e.pron} pronouns for the patient`, pron.test(text) || !female.test(text) && !male.test(text), text.slice(0, 120));
  // Patient-card pronouns vs briefing: briefing never refers to the patient with the opposite gender
  check(`${tag} briefing has no opposite-gender reference to the patient`, !opp.test(st.briefing), st.briefing.slice(-160));
  const sig = JSON.stringify(p); let stable = true; for (let i = 0; i < 300; i++) if (JSON.stringify(M.buildStationProfile(st)) !== sig) { stable = false; break; }
  check(`${tag} identical card on 300 starts (no random drift)`, stable);
}
// Trainee path still consistent with Student path (same patient, same background)
for (const st of five) {
  const p = M.buildStationProfile(st);
  check(`${st.category}: Student and Trainee personas share the same patient + background`, M.buildTraineePersona(st, p).includes(M.STATION_PATIENTS[st.category].background) && M.buildStudentPersona(st, p).includes(M.STATION_PATIENTS[st.category].background));
}
// Scoring data untouched: the whole OSCE_STATIONS literal (checklists, weights, personas, briefings, learning objectives) is byte-identical
let before = null;
try { before = execSync("git show restore/pre-round4-016d84a:src/App.jsx", { maxBuffer: 64 * 1024 * 1024 }).toString(); } catch (e) { /* tag unavailable */ }
if (before) {
  const sb = before.indexOf("const OSCE_STATIONS = ["); const stationsBefore = before.slice(sb, before.indexOf("\n];\n", sb) + 4);
  check("OSCE_STATIONS (checklists, weights, personas, briefings, objectives) byte-identical to the pre-Round-4 checkpoint", stationsBefore === stationsCode, `before ${stationsBefore.length} / now ${stationsCode.length}`);
  const rubric = (t) => t.slice(t.indexOf("function buildTraineePersona"), t.indexOf("function buildTraineePersona") + 0) + (t.match(/const TRAINEE_PERSONA_OVERLAYS = \{[\s\S]*?\n\};/)?.[0] ?? "");
  check("Trainee persona overlays unchanged", rubric(before) === rubric(src) && rubric(src).length > 100);
} else check("git checkpoint tag restore/pre-round4-016d84a available for the byte-identity check", false);

// Voices follow the patient gender for BOTH levels, English and Arabic (real tts handler, mocked ElevenLabs)
const BILL = "pqHfZKP75CvOlQylNhV4", SARAH = "EXAVITQu4vr4xnSDxMaL", CHARLIE = "IKne3meq5aSn9XLyUdCD", LAURA = "FGY2WhTYpPnrIDTdsKH5", BRIAN = "nPczCjzI2devNBz1zQrb";
const AR_M = "zTcRBBu6y4yOo0AlR0sj", AR_F = "XgwA88S7GusfDYlhZ3jt";
const EN_EXPECT = { Psychosis: BILL, Depression: BILL, Mania: CHARLIE, OCD: LAURA, Anxiety: BRIAN };
for (const level of ["student", "trainee"]) for (const st of five) for (const lang of ["en", "ar"]) {
  reset(); const p = M.buildStationProfile(st);
  const r = await speak("v-" + Math.random().toString(36).slice(2, 8), "Hello", { category: st.category, gender: p.gender, lang, level });
  const want = lang === "ar" ? (p.gender === "male" ? AR_M : AR_F) : EN_EXPECT[st.category];
  check(`voice ${level}/${st.category}/${lang} (${p.gender}) → ${lang === "ar" ? (p.gender === "male" ? "Arabic male" : "Arabic female") : "gender-matched English voice"} on Flash v2.5`, r.statusCode === 200 && el.calls[0]?.voice === want && el.calls[0]?.body.model_id === "eleven_flash_v2_5", JSON.stringify([r.statusCode, el.calls[0]?.voice]));
}

// ═════════════════════════════════════════════════════════════════════════════
console.log("B. Daily-limit notification");
const startMsgCode = src.slice(src.indexOf("  function startMessage("), src.indexOf("  async function startStation()"));
const mkMsg = (lang) => new Function("conversationLang", startMsgCode + "\nreturn startMessage;")(lang);
const EN10 = "You have reached your daily limit of 10 stations. You can start new stations tomorrow at 3:00 AM (Saudi time).";
const AR10 = "لقد وصلت إلى الحد اليومي المسموح به وهو 10 محطات. يمكنك بدء محطات جديدة غدًا الساعة 3 صباحًا بتوقيت السعودية.";
const realNow = Date.now;
const atUtc = (iso, fn) => { Date.now = () => Date.parse(iso); try { return fn(); } finally { Date.now = realNow; } };
const nextMidnight = (iso) => { const d = new Date(iso); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)).toISOString(); };
{
  const at = "2026-12-12T10:00:00Z"; // 13:00 Saudi → reset is tomorrow 03:00 Saudi
  check("English message — exact wording requested by the user", atUtc(at, () => mkMsg("en")("limit", 10, nextMidnight(at))) === EN10);
  check("Arabic message — exact wording requested by the user", atUtc(at, () => mkMsg("ar")("limit", 10, nextMidnight(at))) === AR10);
  const at2 = "2026-12-12T22:30:00Z"; // 01:30 Saudi on Dec 13 → reset is TODAY 03:00 Saudi
  const m2 = atUtc(at2, () => mkMsg("en")("limit", 10, nextMidnight(at2)));
  check("between 00:00 and 03:00 Saudi time the message says 'today' (accurate reset day)", m2 === EN10.replace("tomorrow", "today"), m2);
  check("Arabic equivalent says اليوم in that window", atUtc(at2, () => mkMsg("ar")("limit", 10, nextMidnight(at2))) === AR10.replace("غدًا", "اليوم"));
  check("message shows the server-configured limit (e.g. 4), not a hard-coded 10", atUtc(at, () => mkMsg("en")("limit", 4, nextMidnight(at))).includes("daily limit of 4 stations") && atUtc(at, () => mkMsg("ar")("limit", 4, nextMidnight(at))).includes("وهو 4 محطات"));
  check("limit of 1 / 2 read naturally in Arabic and English", mkMsg("en")("limit", 1, nextMidnight(at)).includes("1 station.") && mkMsg("ar")("limit", 1, nextMidnight(at)).includes("محطة واحدة") && mkMsg("ar")("limit", 2, nextMidnight(at)).includes("محطتين"));
}
reset();
{ // server refusal carries limit + reset time for both levels (same endpoint)
  process.env.STATION_DAILY_LIMIT = "10";
  for (let i = 0; i < 10; i++) await call(ai, "s1", { feature: "osce_start_station", messages: [], meta: { stationTitle: "t", consultationId: uuid() } });
  const r = await call(ai, "s1", { feature: "osce_start_station", messages: [], meta: { stationTitle: "t", consultationId: uuid() } });
  check("11th start → 429 DAILY_LIMIT_REACHED with limit 10 and the next 00:00 UTC reset time", r.statusCode === 429 && r.body.code === "DAILY_LIMIT_REACHED" && r.body.limit === 10 && r.body.resetAt === nextMidnight(new Date().toISOString()), JSON.stringify(r.body));
  // already-started consultations keep working after the limit is reached
  const f = await call(ai, "s1", { feature: "osce_completed_station", messages: [{ role: "user", content: "x" }], meta: { checklist: [] } });
  const m = await call(ai, "s1", { feature: "osce_msg", messages: [{ role: "user", content: "hello" }], meta: { patientName: "Faisal", persona: "p", lang: "en" } });
  check("at the limit: patient chat and feedback for a started station still work (not blocked)", m.statusCode === 200 && f.statusCode !== 429 && f.statusCode !== 403, `${m.statusCode} ${f.statusCode}`);
  const replay = await call(ai, "s1", { feature: "osce_start_station", messages: [], meta: { stationTitle: "t", consultationId: "dup-check-1234" } });
  check("a NEW start at the limit stays refused", replay.statusCode === 429);
  delete process.env.STATION_DAILY_LIMIT;
}

// ═════════════════════════════════════════════════════════════════════════════
console.log("C. ElevenLabs monthly budget guard");
reset();
{
  check("defaults: budget 30,000 credits, stop at 90% = 27,000", budget.monthlyBudget() === 30000 && budget.stopPercent() === 90 && budget.stopThreshold() === 27000);
  process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET = "50000"; process.env.ELEVENLABS_BUDGET_STOP_PERCENT = "80";
  check("configurable by env vars without code changes (50,000 / 80% → 40,000)", budget.monthlyBudget() === 50000 && budget.stopThreshold() === 40000);
  for (const bad of ["0", "-5", "abc", "", "1.5"]) { process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET = bad; if (budget.monthlyBudget() !== 30000) check(`invalid budget "${bad}" → default`, false); }
  process.env.ELEVENLABS_BUDGET_STOP_PERCENT = "500"; check("invalid stop percent → 90", budget.stopPercent() === 90);
  delete process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET; delete process.env.ELEVENLABS_BUDGET_STOP_PERCENT;
  check("Flash costs half per character, Multilingual full", budget.estimateCredits(100, "eleven_flash_v2_5") === 50 && budget.estimateCredits(100, "eleven_multilingual_v2") === 100);
}
reset();
{ // tracking
  const r = await speak("u1", "Hello doctor"); // 12 chars
  check("successful call → audio returned, 6 credits (12 chars × 0.5, Flash v2.5) recorded server-side for this month", r.statusCode === 200 && ledger() === 6 && table.some(x => x.feature === "el_credits" && x.usage_date === month && x.user_id === "u1"), `ledger=${ledger()}`);
  check("production model is eleven_flash_v2_5, voice ID and voice settings unchanged", el.calls[0].body.model_id === "eleven_flash_v2_5" && el.calls[0].voice === BILL && JSON.stringify(el.calls[0].body.voice_settings) === JSON.stringify({ stability: 0.75, similarity_boost: 0.65, style: 0.10, use_speaker_boost: true }));
  reset(); el.cost = 7; await speak("u1", "Hello doctor");
  check("ledger uses the ACTUAL cost reported by ElevenLabs (character-cost header 7, not the 6 estimate)", ledger() === 7, `ledger=${ledger()}`);
  reset(); el.mode = 500; const f1 = await speak("u1", "Hello doctor");
  check("ElevenLabs error → reservation released (0 credits), client gets a fallback code", f1.statusCode === 502 && f1.body.code === "TTS_UNAVAILABLE" && ledger() === 0, `ledger=${ledger()}`);
  reset(); el.mode = 402; const f2 = await speak("u1", "Hello doctor");
  check("ElevenLabs quota error (402) → TTS_QUOTA_EXCEEDED fallback and nothing counted", f2.statusCode === 429 && f2.body.code === "TTS_QUOTA_EXCEEDED" && ledger() === 0);
}
reset();
{ // threshold
  process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET = "100"; process.env.ELEVENLABS_BUDGET_STOP_PERCENT = "100";
  const t40 = "x".repeat(80); // 80 chars = 40 Flash credits
  const r1 = await speak("u1", t40), r2 = await speak("u2", t40), r3 = await speak("u3", t40);
  check("calls up to the threshold succeed (2 × 40 credits ≤ 100)", r1.statusCode === 200 && r2.statusCode === 200 && ledger() === 80);
  check("call that would cross the threshold → 429 TTS_QUOTA_EXCEEDED (browser speech), ElevenLabs NOT called, ledger unchanged", r3.statusCode === 429 && r3.body.code === "TTS_QUOTA_EXCEEDED" && r3.body.reason === "MONTHLY_BUDGET" && el.calls.length === 2 && ledger() === 80, JSON.stringify([r3.statusCode, r3.body, el.calls.length, ledger()]));
  const ra = await speak("admin", t40);
  check("admin accounts are NOT exempt from the monthly budget", ra.statusCode === 429 && ra.body.reason === "MONTHLY_BUDGET");
  const small = await speak("u4", "x".repeat(40));
  check("a smaller request that still fits is allowed (ledger 100 = threshold)", small.statusCode === 200 && ledger() === 100);
  const full = await speak("u4", "x");
  check("exactly at the threshold, the next request is refused", full.statusCode === 429);
  delete process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET; delete process.env.ELEVENLABS_BUDGET_STOP_PERCENT;
}
reset();
{ // concurrency: 12 users × 30 credits against a 100-credit threshold
  process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET = "100"; process.env.ELEVENLABS_BUDGET_STOP_PERCENT = "100"; el.delayMs = 5;
  const rs = await Promise.all(Array.from({ length: 12 }, (_, i) => speak("c" + i, "y".repeat(60))));
  const ok = rs.filter(r => r.statusCode === 200).length;
  check("12 concurrent requests: committed spend never exceeds the threshold (≤ 3 × 30 = 90 ≤ 100)", ok <= 3 && el.calls.length * 30 <= 100 && ledger() <= 100, `ok=${ok} calls=${el.calls.length} final=${ledger()}`);
  check("only paid-for requests reach ElevenLabs; final ledger = credits actually spent", ok <= 3 && el.calls.length === ok && ledger() === ok * 30, `ok=${ok} calls=${el.calls.length} ledger=${ledger()}`);
  check("every refused request got the browser-fallback code", rs.filter(r => r.statusCode !== 200).every(r => r.statusCode === 429 && r.body.code === "TTS_QUOTA_EXCEEDED"));
  const room = 100 - ledger();
  const after = await speak("c-after", "z".repeat(Math.max(1, Math.min(10, room)) * 2));
  check("no stuck reservations: capacity left after the storm is still usable", room < 1 || after.statusCode === 200, `room=${room} status=${after.statusCode}`);
  delete process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET; delete process.env.ELEVENLABS_BUDGET_STOP_PERCENT; el.delayMs = 0;
}
reset();
{ // fail-safe: ledger down
  failBackend = true; const r = await speak("u1", "Hello");
  check("ledger unavailable → 503 TTS_UNAVAILABLE (browser speech) and ElevenLabs is NOT called", r.statusCode === 503 && r.body.code === "TTS_UNAVAILABLE" && el.calls.length === 0);
  failBackend = false;
}
reset();
{ // account counter second guard
  el.subscription = "readable"; el.subUsed = 26990; el.subLimit = 30000; budget._resetSubscriptionCache();
  const r = await speak("u1", "x".repeat(40));
  check("ElevenLabs account counter near the limit (26,990/30,000) → refused before the plan is exhausted", r.statusCode === 429 && r.body.reason === "ACCOUNT_USAGE" && el.calls.length === 0 && ledger() === 0, JSON.stringify(r.body));
  el.subUsed = 100; budget._resetSubscriptionCache();
  const ok = await speak("u1", "Hello");
  check("account counter healthy → allowed", ok.statusCode === 200);
  el.subscription = "unreadable"; budget._resetSubscriptionCache();
  const ok2 = await speak("u2", "Hello");
  check("key cannot read the account counter → ledger-only mode still works", ok2.statusCode === 200);
}
reset();
{ // existing per-user behaviour preserved
  check("unauthenticated TTS still refused", (await speak("anon")).statusCode === 401);
  const r = await speak("u9", "Hello doctor", { category: "Mania", gender: "male", lang: "ar" });
  check("autoplay path unchanged: audio/mpeg response with usage headers", r.statusCode === 200 && r.headers["Content-Type"] === "audio/mpeg" && r.headers["X-TTS-Used"] === "1");
  const long = await speak("u9", "a. ".repeat(400));
  check("long replies are still shortened to 500 chars before billing", long.statusCode === 200 && el.calls.at(-1).body.text.length <= 500);
}
reset();
{ const r = await speak("admin", "Hello"); check("admin tracked in the ledger too (counts toward the shared budget)", r.statusCode === 200 && ledger() === 3); }
reset();
{ // admin status endpoint
  await speak("u1", "Hello doctor");
  const non = await call(ttsCheck, "u1", {}, "GET");
  const adm = await call(ttsCheck, "admin", {}, "GET");
  check("tts-check stays admin-only and now reports the monthly budget", non.statusCode === 403 && adm.body?.budget?.usedByApp === 6 && adm.body.budget.stopAt === 27000 && adm.body.budget.voiceActive === true, JSON.stringify(adm.body?.budget));
}

// ═════════════════════════════════════════════════════════════════════════════
console.log("D. Voice-model comparison endpoint");
reset();
{
  check("five Saudi-Arabic sample sentences, all Arabic script", COMPARE_SAMPLES.length === 5 && COMPARE_SAMPLES.every(s => /[؀-ۿ]/.test(s.text)));
  check("unauthenticated → 401, non-admin → 403 (GET and POST)", (await call(compare, "anon", {}, "GET")).statusCode === 401 && (await call(compare, "u1", {}, "GET")).statusCode === 403 && (await call(compare, "u1", { sampleId: 1, voice: "male", model: "flash" })).statusCode === 403 && el.calls.length === 0);
  const g = await call(compare, "admin", {}, "GET");
  check("GET lists samples, the production Arabic voice IDs, and a cost estimate — spends nothing", g.statusCode === 200 && g.body.voices.male === AR_M && g.body.voices.female === AR_F && Math.abs(g.body.estimate.flashCreditsAllSamplesBothVoices * 2 - g.body.estimate.multilingualCreditsAllSamplesBothVoices) <= 6 && el.calls.length === 0 && ledger() === 0);
  const chars = COMPARE_SAMPLES.reduce((n, s) => n + s.text.length, 0);
  console.log(`    (all clips: ${chars} chars × 2 voices → ${g.body.estimate.multilingualCreditsAllSamplesBothVoices} credits Multilingual + ${g.body.estimate.flashCreditsAllSamplesBothVoices} Flash)`);
  const pairs = [];
  for (const voice of ["male", "female"]) for (const s of COMPARE_SAMPLES) for (const model of ["multilingual", "flash"]) { const r = await call(compare, "admin", { sampleId: s.id, voice, model }); pairs.push({ voice, s, model, r, c: el.calls.at(-1) }); }
  check("all 20 clips generated (5 sentences × 2 voices × 2 models)", pairs.length === 20 && pairs.every(p => p.r.statusCode === 200 && p.r.body.audioBase64 && p.r.body.ttfbMs >= 0 && p.r.body.totalMs >= p.r.body.ttfbMs));
  check("each pair uses the same voice ID and the same text; only the model differs", ["male", "female"].every(v => COMPARE_SAMPLES.every(s => { const a = pairs.find(p => p.voice === v && p.s.id === s.id && p.model === "multilingual").c, b = pairs.find(p => p.voice === v && p.s.id === s.id && p.model === "flash").c; return a.voice === b.voice && a.voice === (v === "male" ? AR_M : AR_F) && a.body.text === b.body.text && a.body.model_id === "eleven_multilingual_v2" && b.body.model_id === "eleven_flash_v2_5" && JSON.stringify(a.body.voice_settings) === JSON.stringify(b.body.voice_settings); })));
  check("clips are counted in the monthly ledger (Flash at half price)", ledger() === g.body.estimate.multilingualCreditsAllSamplesBothVoices + g.body.estimate.flashCreditsAllSamplesBothVoices, `ledger=${ledger()}`);
  check("bad input → 400, no spend", (await call(compare, "admin", { sampleId: 99, voice: "male", model: "flash" })).statusCode === 400 && (await call(compare, "admin", { sampleId: 1, voice: "male", model: "other" })).statusCode === 400);
  reset(); el.mode = 500; const bad = await call(compare, "admin", { sampleId: 1, voice: "male", model: "flash" });
  check("ElevenLabs failure → clean error, reservation released", bad.statusCode === 502 && ledger() === 0);
  reset(); process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET = "10"; process.env.ELEVENLABS_BUDGET_STOP_PERCENT = "100";
  const blocked = await call(compare, "admin", { sampleId: 1, voice: "male", model: "multilingual" });
  check("budget guard also stops the comparison (no credits spent)", blocked.statusCode === 429 && el.calls.length === 0);
  delete process.env.ELEVENLABS_MONTHLY_CREDIT_BUDGET; delete process.env.ELEVENLABS_BUDGET_STOP_PERCENT;
}

// ═════════════════════════════════════════════════════════════════════════════
console.log("E. Wiring and preserved behaviour");
const prodModel = fs.readFileSync("api/tts.js", "utf8");
check("production TTS model is eleven_flash_v2_5 (approved) and credit estimate is derived from it", /const TTS_MODEL\s*=\s*"eleven_flash_v2_5"/.test(prodModel) && /estimateCredits\(spokenText\.length, TTS_MODEL\)/.test(prodModel) && budget.estimateCredits(200, "eleven_flash_v2_5") === 100);
check("client still falls back to browser speech on TTS_QUOTA_EXCEEDED / TTS_UNAVAILABLE / 429 / 503", /errCode === "TTS_QUOTA_EXCEEDED" \|\| errCode === "TTS_UNAVAILABLE" \|\| res\.status === 429 \|\| res\.status === 503/.test(src));
check("both levels build the persona from the single source", /buildStudentPersona\(station, patientProfile\)/.test(src) && !/buildPersonaWithProfile\(station, patientProfile\)/.test(src));
check("limit banner renders RTL-safe (dir=auto) and no remaining-counter/progress UI was added", /<span dir="auto">\{limitError\}<\/span>/.test(src) && (src.match(/remaining today/g) || []).length === (before.match(/remaining today/g) || []).length);
const page = fs.readFileSync("public/voice-compare.html", "utf8");
check("comparison page: noindex; page load only reads the estimate (GET); credits are spent only by the Generate buttons (POST)", /noindex/.test(page) && (page.match(/api\("GET"\)/g) || []).length === 1 && (page.match(/api\("POST"/g) || []).length === 1 && /async function generate\(/.test(page));
try { new Function(page.match(/<script>([\s\S]*)<\/script>/)[1]); check("comparison page script parses", true); } catch (e) { check("comparison page script parses", false, e.message); }

console.log("F. Flash v2.5 switch — nothing else moved");
{
  let old = null; try { old = execSync("git show restore/pre-flash-7c6a497:api/tts.js", { maxBuffer: 16 * 1024 * 1024 }).toString(); } catch (e) {}
  const block = (t, name) => t.match(new RegExp("(?:export )?const " + name + " = \\{[\\s\\S]*?\\};"))?.[0];
  for (const name of ["ENGLISH_VOICE_MAP", "ENGLISH_VOICE_SETTINGS", "ARABIC_VOICES", "ARABIC_VOICE_SETTINGS"])
    check(`${name} (voice IDs / settings) identical to the pre-switch checkpoint`, !!old && !!block(old, name) && block(old, name) === block(prodModel, name));
  let appDiff = "x"; try { appDiff = execSync("git diff restore/pre-flash-7c6a497 -- src/App.jsx api/ai.js api/_usageLimit.js").toString(); } catch (e) {}
  check("client (autoplay, timers, limit message) and scoring/usage server code unchanged by the model switch", appDiff === "", appDiff.slice(0, 80));
  reset(); const en = await speak("f1", "a".repeat(250), { category: "Mania", gender: "male", lang: "en" });
  check("250-character English reply bills 125 credits (Flash 0.5/char)", en.statusCode === 200 && ledger() === 125 && el.calls[0].body.model_id === "eleven_flash_v2_5", `ledger=${ledger()}`);
  reset(); const ar = await speak("f1", "ب".repeat(400), { category: "Depression", gender: "male", lang: "ar" });
  check("400-character Arabic reply bills 200 credits; 500-char cap still applies", ar.statusCode === 200 && ledger() === 200 && el.calls[0].voice === AR_M);
  reset(); el.mode = 402; const q = await speak("f1", "Hello doctor");
  check("credits exhausted at ElevenLabs → quota code → browser speech fallback, nothing billed", q.statusCode === 429 && q.body.code === "TTS_QUOTA_EXCEEDED" && ledger() === 0);
  reset();
  const sustain = Math.floor(27000 / (21 * 250 * 0.5));
  console.log(`    (capacity at 90% of 30,000 credits ≈ ${sustain} typical voiced consultations/month: 21 replies × 250 chars × 0.5)`);
}

console.log(`\n${fail === 0 ? "ALL PASSED" : "FAILURES"} — ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
