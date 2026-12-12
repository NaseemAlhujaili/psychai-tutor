// Offline self-test for Round 3 (no network, no real OpenAI / ElevenLabs / Supabase). Covers:
//   A. Trainee consistency — evaluates the REAL code extracted from src/App.jsx for all five Trainee stations:
//      Patient Card = station instructions = AI persona = voice gender, deterministic, no random drift.
//   B. Voice selection — existing voice IDs only; male Trainee Depression/Anxiety patients no longer get female voices;
//      Student-level and Arabic voices unchanged.
//   C. Station allowance — default 10 (env-configurable), exactly one charge per consultation (idempotent, concurrent-safe),
//      failed/refused starts and feedback/scoring never consume, admins unlimited, no bypass without an id.
//   D. Wiring — Debug bar removed, consultation id wired through the client, visible refusal path present.
// Run: node tests/validation/round3-selftest.mjs
import fs from "fs";
let pass = 0, fail = 0;
const check = (name, ok, extra = "") => { ok ? pass++ : fail++; console.log((ok ? "  ✓ " : "  ✗ ") + name + (ok ? "" : "  " + extra)); };

process.env.OPENAI_API_KEY = "test-key-not-real";
process.env.ELEVENLABS_API_KEY = "test-el-key";
process.env.SUPABASE_URL = "https://supabase.test";
process.env.SUPABASE_ANON_KEY = "anon-not-real";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service-not-real";
process.env.ADMIN_USER_IDS = "admin-1";
delete process.env.STATION_DAILY_LIMIT;

// ── in-memory Supabase / OpenAI / ElevenLabs stand-ins ───────────────────────
let table = []; let failBackend = false; let nextId = 1; let elevenVoiceCalls = [];
const today = new Date().toISOString().slice(0, 10);
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const j = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status });
  if (url.href.startsWith("https://supabase.test/auth/v1/user")) {
    const t = (init.headers && init.headers.Authorization) || "";
    const id = t.startsWith("Bearer ") ? ({ admin: "admin-1" }[t.slice(7)] ?? t.slice(7)) : null; // "Bearer <anything>" = that user id
    return id ? j(200, { id }) : j(401, {});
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
  if (url.href.startsWith("https://api.elevenlabs.io/v1/text-to-speech/")) {
    elevenVoiceCalls.push(url.pathname.split("/").pop());
    return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
  }
  return originalFetch(input, init);
};

const { default: ai } = await import("../../api/ai.js");
const { default: tts } = await import("../../api/tts.js");
const { getSystemPrompt } = await import("../../api/ai.js");

function mkRes() { const r = { statusCode: 200, body: null, headers: {}, setHeader(k, v) { r.headers[k] = v; }, status(c) { r.statusCode = c; return r; }, json(b) { r.body = b; return r; }, end(b) { if (b) r.body = b; return r; }, send(b) { r.body = b; return r; } }; return r; }
async function post(handler, token, body) { const res = mkRes(); await handler({ method: "POST", headers: token ? { authorization: "Bearer " + token } : {}, body }, res); return res; }
const startReq = (token, consultationId, extra = {}) => post(ai, token, { feature: "osce_start_station", messages: [], meta: { stationTitle: "t", ...(consultationId !== undefined ? { consultationId } : {}) }, ...extra });
const counter = (uid) => table.find(r => r.user_id === uid && r.feature === "osce_start_station")?.count ?? 0;
const uuid = () => (globalThis.crypto?.randomUUID?.() ?? ("c" + Math.random().toString(36).slice(2) + Date.now().toString(36)));

// ═════════════════════════════════════════════════════════════════════════════
console.log("A. Trainee consistency (real code from src/App.jsx)");
const src = fs.readFileSync("src/App.jsx", "utf8");
const colourConsts = (src.match(/^const [A-Z_]+\s*= "#[0-9A-Fa-f]+";$/gm) || []).join("\n");
const a0 = src.indexOf("const ARABIC_NAMES");
const b0 = src.indexOf("function buildTraineePersona(station, profile) {");
const profileCode = src.slice(a0, src.indexOf("\n}\n", b0) + 3);
const s0 = src.indexOf("const OSCE_STATIONS = [");
const stationsCode = src.slice(s0, src.indexOf("\n];\n", s0) + 4);
const M = new Function(colourConsts + "\n" + profileCode + "\n" + stationsCode +
  "\nreturn { OSCE_STATIONS, TRAINEE_PATIENTS, TRAINEE_PERSONA_OVERLAYS, buildTraineeProfile, traineeStemText, buildTraineePersona, generatePatientProfile };")();
const five = M.OSCE_STATIONS.filter(s => ["Psychosis", "Depression", "Mania", "OCD", "Anxiety"].includes(s.category) && M.TRAINEE_PATIENTS[s.category]);
check("all five Trainee stations have a patient record", five.length === 5 && Object.keys(M.TRAINEE_PATIENTS).length === 5, five.length);

const EXPECT = { // original scenario (persona/stem) — the reference
  Psychosis:  { name: "Faisal",   age: 21, gender: "male",   occ: "university student",       marital: "single",  persona: /university student/ },
  Depression: { name: "Tariq",    age: 42, gender: "male",   occ: "pharmacist",               marital: "married", persona: /pharmacist and father of four/ },
  Mania:      { name: "Omar",     age: 30, gender: "male",   occ: "businessman",              marital: "married", persona: /businessman/ },
  OCD:        { name: "Noura",    age: 24, gender: "female", occ: "pharmacy student",         marital: "single",  persona: /pharmacy student/ },
  Anxiety:    { name: "Mohammed", age: 38, gender: "male",   occ: "secondary school teacher", marital: "married", persona: /secondary school teacher/ },
};
for (const st of five) {
  const e = EXPECT[st.category];
  const p = M.buildTraineeProfile(st);
  const stem = M.traineeStemText(st, p);
  const persona = M.buildTraineePersona(st, p);
  const pron = e.gender === "male" ? { own: /\bhis\b/, other: /\bher\b/ } : { own: /\bher\b/, other: /\bhis\b/ };
  const tag = `${st.category}:`;
  check(`${tag} name/age/gender = original station (${e.name}, ${e.age}, ${e.gender})`, p.firstName === e.name && p.age === e.age && p.gender === e.gender, JSON.stringify([p.firstName, p.age, p.gender]));
  check(`${tag} card occupation = original (${p.occupation})`, p.occupation.toLowerCase() === e.occ, p.occupation);
  check(`${tag} card marital/living agree with each other and the persona background`, p.maritalStatus.toLowerCase() === e.marital && persona.toLowerCase().includes(e.marital) && (e.marital === "married" ? /married/i.test(p.familyContext + p.maritalStatus) : /^lives with/i.test(p.familyContext)), JSON.stringify([p.maritalStatus, p.familyContext]));
  check(`${tag} station instructions state the same age + occupation as the card`, stem.includes(`${e.age}-year-old ${e.occ}`), stem.slice(0, 120));
  check(`${tag} stem pronouns match the patient gender`, pron.own.test(stem) && !pron.other.test(stem), stem.slice(0, 200));
  check(`${tag} AI persona is the original persona, verbatim, with matching name/age/occupation`, persona.startsWith(st.patientPersona) && e.persona.test(persona) && persona.includes(`You are ${e.name}, a ${e.age}-year-old`), persona.slice(0, 100));
  check(`${tag} persona contains no other random occupation/age`, !/(Homemaker|Retired|Accountant|Engineer|Administrative Employee|Sales Representative|Junior Teacher|Business Owner|Manager)\b/.test(persona.replace(/\bbusinessman\b/i, "")) , "");
  check(`${tag} persona includes trainee overlay + hidden personality`, persona.includes("TRAINEE LEVEL") && persona.includes("HIDDEN PERSONALITY NOTE"));
  // determinism: 300 builds identical (previously random on every start)
  const sig = JSON.stringify(p); let stable = true;
  for (let i = 0; i < 300; i++) if (JSON.stringify(M.buildTraineeProfile(st)) !== sig) { stable = false; break; }
  check(`${tag} profile identical across 300 builds (no random drift)`, stable);
  // AI-facing prompts get the same persona + the Arabic/English switch
  const sysEn = getSystemPrompt("osce_msg", { patientName: p.firstName, persona, lang: "en", trainingLevel: "trainee", patientAge: String(p.age), stationTitle: st.title, diagnosis: st.diagnosis });
  const sysAr = getSystemPrompt("osce_msg", { patientName: p.firstName, persona, lang: "ar", trainingLevel: "trainee", patientAge: String(p.age), stationTitle: st.title, diagnosis: st.diagnosis });
  check(`${tag} osce_msg prompt carries the persona in English and Arabic`, sysEn.includes(`You are ${e.name}, a ${e.age}-year-old`) && sysAr.includes(`You are ${e.name}, a ${e.age}-year-old`) && sysAr !== sysEn);
}
// Student level untouched: still uses the randomised profile generator
const sp = M.generatePatientProfile(five[0]);
check("Student level still uses generatePatientProfile (unchanged)", typeof sp.occupation === "string" && sp.age >= 19 && sp.age <= 30);
check("selectStation: trainee → buildTraineeProfile, student → generatePatientProfile", /setPatientProfile\(trainingLevel === "trainee" \? buildTraineeProfile\(s\) : generatePatientProfile\(s\)\)/.test(src));
check("all Trainee stem call sites use the shared helper (no hard-coded stem lookup left)", (src.match(/traineeStemText\(station, patientProfile\)/g) || []).length === 3 && !/\(TRAINEE_STEMS\[station\.category\] \?\?/.test(src));

// ═════════════════════════════════════════════════════════════════════════════
console.log("B. Voice selection (existing IDs only)");
const BILL = "pqHfZKP75CvOlQylNhV4", SARAH = "EXAVITQu4vr4xnSDxMaL", CHARLIE = "IKne3meq5aSn9XLyUdCD", LAURA = "FGY2WhTYpPnrIDTdsKH5", BRIAN = "nPczCjzI2devNBz1zQrb";
const AR_M = "zTcRBBu6y4yOo0AlR0sj", AR_F = "XgwA88S7GusfDYlhZ3jt";
async function voiceFor(body) { elevenVoiceCalls = []; const r = await post(tts, "tts-user-" + Math.random().toString(36).slice(2, 8), { text: "Hello doctor", ...body }); return { status: r.statusCode, voice: elevenVoiceCalls[0] }; }
for (const [cat, gender, level, lang, want, label] of [
  ["Psychosis", "male", "trainee", "en", BILL, "Trainee Psychosis EN → Bill"],
  ["Depression", "male", "trainee", "en", BILL, "Trainee Depression EN (male Tariq) → Bill (was Sarah/female)"],
  ["Mania", "male", "trainee", "en", CHARLIE, "Trainee Mania EN → Charlie"],
  ["OCD", "female", "trainee", "en", LAURA, "Trainee OCD EN (female Noura) → Laura"],
  ["Anxiety", "male", "trainee", "en", BRIAN, "Trainee Anxiety EN (male Mohammed) → Brian (was Laura/female)"],
  ["Depression", "female", "student", "en", SARAH, "Student Depression EN unchanged → Sarah"],
  ["Anxiety", "male", "student", "en", LAURA, "Student Anxiety EN unchanged → Laura"],
  ["Depression", "male", "trainee", "ar", AR_M, "Trainee Depression AR (male) → Arabic male voice"],
  ["OCD", "female", "trainee", "ar", AR_F, "Trainee OCD AR (female) → Lina"],
  ["Mania", "male", "student", "ar", AR_M, "Student Mania AR → Arabic male voice"],
]) {
  const r = await voiceFor({ category: cat, gender, level, lang });
  check(label, r.status === 200 && r.voice === want, JSON.stringify(r));
}

// ═════════════════════════════════════════════════════════════════════════════
console.log("C. Station allowance and charging");
check("default allowance is 10", (await startReq("u-default", uuid())).body.limit === 10);
table = [];
{ // 12 distinct consultations → 10 allowed, 2 refused
  const out = []; for (let i = 0; i < 12; i++) out.push(await startReq("u1", uuid()));
  check("12 distinct consultations → 10 charged, 2 refused (429)", out.filter(r => r.statusCode === 200).length === 10 && out.filter(r => r.statusCode === 429 && r.body.code === "DAILY_LIMIT_REACHED").length === 2);
  check("remaining counter counts down from the configured limit (9 … 0)", out.slice(0, 10).map(r => r.body.remaining).join(",") === "9,8,7,6,5,4,3,2,1,0", out.slice(0, 10).map(r => r.body.remaining).join(","));
  check("counter = exactly 10, refused starts consumed nothing", counter("u1") === 10, String(counter("u1")));
  check("refused starts left no stray consultation markers", table.filter(r => r.user_id === "u1" && r.feature.startsWith("osce_cid:")).length === 10);
}
table = [];
{ // same id repeated sequentially (double click / timer + manual / network retry)
  const id = uuid(); const rs = []; for (let i = 0; i < 6; i++) rs.push(await startReq("u2", id));
  check("same consultation id ×6 → exactly 1 charge", counter("u2") === 1, String(counter("u2")));
  check("repeats return success flagged as replay", rs.every(r => r.statusCode === 200 && r.body.charged === true) && rs[0].body.replay === false && rs.slice(1).every(r => r.body.replay === true));
}
table = [];
{ // concurrent duplicates
  const id = uuid(); const rs = await Promise.all(Array.from({ length: 10 }, () => startReq("u3", id)));
  check("10 concurrent requests, same id → all 200, exactly 1 charge", rs.every(r => r.statusCode === 200) && counter("u3") === 1, `${rs.map(r => r.statusCode)} counter=${counter("u3")}`);
  const rs2 = await Promise.all(Array.from({ length: 14 }, () => startReq("u3", uuid())));
  check("14 concurrent DIFFERENT consultations → exactly 9 more allowed (cap 10 total)", rs2.filter(r => r.statusCode === 200).length === 9 && counter("u3") === 10, `ok=${rs2.filter(r => r.statusCode === 200).length} counter=${counter("u3")}`);
}
table = [];
{ // feedback / scoring / chat never consume station allowance
  await startReq("u4", uuid());
  const before = counter("u4");
  for (const f of ["osce_msg", "osce_completed_station", "osce_completed_station", "osce_score", "osce_score"]) await post(ai, "u4", { feature: f, messages: [{ role: "user", content: "x" }], meta: { checklist: [] } });
  check("chat, feedback, feedback retry and scoring leave the station counter unchanged", counter("u4") === before && before === 1);
}
table = [];
{ // failed start (backend down) consumes nothing; same id works afterwards and charges once
  const id = uuid(); failBackend = true; const bad = await startReq("u5", id); failBackend = false;
  check("backend failure → 503, nothing charged, no marker left", bad.statusCode === 503 && counter("u5") === 0 && !table.some(r => r.user_id === "u5"));
  const r1 = await startReq("u5", id); const r2 = await startReq("u5", id);
  check("retry with the same id after the failure → charged exactly once", r1.statusCode === 200 && r2.statusCode === 200 && counter("u5") === 1);
}
table = [];
{ // charged but response lost (network) → client retries with same id → no second charge
  const id = uuid(); await startReq("u6", id); const retry = await startReq("u6", id);
  check("lost-response retry does not charge again", retry.body.replay === true && counter("u6") === 1);
  const fresh = await startReq("u6", uuid());
  check("intentionally starting a NEW consultation charges one more", fresh.statusCode === 200 && counter("u6") === 2);
}
table = [];
{ // no id → charged every time (cannot be used to bypass); invalid id rejected
  for (let i = 0; i < 3; i++) await startReq("u7", undefined);
  check("requests without an id are charged every time (no bypass)", counter("u7") === 3);
  const bad = await startReq("u7", "../../etc/passwd");
  check("malformed consultation id → 400, nothing charged", bad.statusCode === 400 && bad.body.code === "INVALID_CONSULTATION_ID" && counter("u7") === 3);
}
table = [];
{ // admin unlimited
  const rs = []; for (let i = 0; i < 25; i++) rs.push(await startReq("admin", uuid()));
  check("admin: 25 starts all allowed, unlimited, nothing written", rs.every(r => r.statusCode === 200 && r.body.adminBypass === true && r.body.limit === null) && table.length === 0);
}
table = [];
{ // configurable limit
  process.env.STATION_DAILY_LIMIT = "4";
  const rs = []; for (let i = 0; i < 6; i++) rs.push(await startReq("u8", uuid()));
  check("STATION_DAILY_LIMIT=4 → 4 allowed, then refused; response reports limit 4", rs.filter(r => r.statusCode === 200).length === 4 && rs[5].statusCode === 429 && rs[0].body.limit === 4 && rs[0].body.remaining === 3);
  for (const bad of ["0", "-3", "abc", "", "1.5", "5000"]) { process.env.STATION_DAILY_LIMIT = bad; const r = await startReq("u-bad-" + bad, uuid()); if (r.body.limit !== 10) { check(`invalid STATION_DAILY_LIMIT "${bad}" falls back to 10`, false, JSON.stringify(r.body)); } }
  check("invalid STATION_DAILY_LIMIT values fall back to the default 10", true);
  delete process.env.STATION_DAILY_LIMIT;
}
table = [];
{ // guard still blocks bypass: no start → no chat/feedback/score
  for (const f of ["osce_msg", "osce_completed_station", "osce_score"]) {
    const r = await post(ai, "u9", { feature: f, messages: [{ role: "user", content: "x" }], meta: { checklist: [] } });
    check(`${f} without a started station is still refused`, r.statusCode === 403 && r.body.code === "STATION_NOT_STARTED");
  }
}

// ═════════════════════════════════════════════════════════════════════════════
console.log("D. Client wiring");
check("green Debug bar removed (no overlay, no Debug label)", !/Temporary debug overlay/.test(src) && !/<strong>Debug<\/strong>/.test(src) && !/intervalActive/.test(src));
check("reading timer + auto-start still present", /Timer expired — calling startStation via ref/.test(src) && /setReadingTimer\(120\)/.test(src));
check("consultation id created on station select and on New Attempt", /consultationIdRef\.current = newConsultationId\(\);\s+\/\/ a fresh consultation attempt/.test(src) && /unlockAudio\(\); consultationIdRef\.current = newConsultationId\(\);/.test(src));
check("start request carries the consultation id", /consultationId: \(consultationIdRef\.current = consultationIdRef\.current \|\| newConsultationId\(\)\)/.test(src));
check("refused start returns to the list banner with a localized (EN/AR) message", /function refuseStart\(message\) \{ setLimitError\(message\); setView\("list"\); \}/.test(src) && /لقد استنفدت الحد اليومي للمحطات/.test(src) && /startMessage\("limit", startData\.limit\)/.test(src));
check("no hard-coded '3 stations' wording left in the client", !/limit of 3|3 OSCE stations|\(3 stations\)/.test(src));
check("TTS request tells the server the training level", /level:\s+trainingLevel/.test(src));

console.log(`\n${fail === 0 ? "ALL PASSED" : "FAILURES"} — ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
