// Real-Chromium (Playwright) harness shared by the Round 5 mobile tests.
// It serves a bundled build of the app, stubs Supabase (see stubs/) and intercepts /api/ai and /api/tts.
// iOS-Safari's per-element autoplay rule is EMULATED by patching HTMLMediaElement.play (see IOS_POLICY) — this is a simulation, NOT WebKit.
import { createRequire } from "module"; import http from "http"; import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const require = createRequire("/opt/npm-tools/node_modules/"); const { chromium } = require("playwright-core");
const here = path.dirname(fileURLToPath(import.meta.url)); export const TONE = fs.readFileSync(path.join(here, "fixture-tone.mp3"));

export const IOS_POLICY = () => {
  // A media element may start playing only if play() is called during a user gesture, or the element was already unlocked by a gesture-initiated play().
  const unlocked = new WeakSet(); const ids = new WeakMap(); let n = 0; const orig = HTMLMediaElement.prototype.play;
  // "gesture" = synchronously inside a user-input event dispatch (touchend/click/pointerup/keydown); async continuations do NOT count (conservative, like iOS).
  window.__gesture = false; for (const t of ["touchend", "click", "pointerup", "keydown"]) window.addEventListener(t, () => { window.__gesture = true; setTimeout(() => { window.__gesture = false; }, 0); }, true);
  const blobTypes = new Map(); window.__blobTypes = blobTypes; const origCreate = URL.createObjectURL.bind(URL); URL.createObjectURL = b => { const u = origCreate(b); blobTypes.set(u, b.type || ""); return u; };
  window.__playLog = []; window.__mediaElements = new Set(); window.__forceBlock = 0;
  HTMLMediaElement.prototype.play = function () {
    if (!ids.has(this)) ids.set(this, ++n); window.__mediaElements.add(ids.get(this));
    const gesture = window.__gesture; const full = this.src || this.currentSrc || ""; const kind = (blobTypes.get(full) || "").includes("mpeg") ? "tts" : (blobTypes.get(full) || "").includes("wav") ? "silent" : "other"; const src = kind;
    const entry = { el: ids.get(this), gesture: !!gesture, kind, t: Math.round(performance.now()) };
    if (window.__forceBlock > 0 && !gesture) { window.__forceBlock--; entry.result = "blocked(forced)"; window.__playLog.push(entry); return Promise.reject(new DOMException("play() blocked", "NotAllowedError")); }
    if (gesture) unlocked.add(this);
    if (!unlocked.has(this)) { entry.result = "blocked(ios-policy)"; window.__playLog.push(entry); return Promise.reject(new DOMException("play() blocked", "NotAllowedError")); }
    entry.result = "allowed"; window.__playLog.push(entry); return orig.apply(this, arguments);
  };
};

export async function startHarness({ bundleDir, ttsDelayMs = 400, viewport = { width: 390, height: 844 }, mobile = true, emulateIos = true, aiDelayMs = 150, role = "student", roleChosen = true, linked = false, waitFor = "Welcome to PsychAI Tutor" } = {}) {
  const calls = []; let replies = 0;
  const srv = http.createServer((req, res) => { const f = req.url.startsWith("/bundle.js") ? "bundle.js" : "index.html"; res.setHeader("Content-Type", f.endsWith(".js") ? "text/javascript" : "text/html"); res.end(fs.readFileSync(path.join(bundleDir, f))); });
  await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--autoplay-policy=user-gesture-required"] });
  const ctx = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 2 });
  await ctx.addInitScript(([r, c, l]) => { window.__testRole = r; window.__testLinked = l; if (c) localStorage.setItem("role_chosen_student-1", "true"); }, [role, roleChosen, linked]);
  if (emulateIos) await ctx.addInitScript(IOS_POLICY);
  const page = await ctx.newPage(); const errors = []; page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { const t = m.text(); if (t.startsWith("[tts-latency]")) calls.push({ type: "latency-log", text: t }); });
  await page.route("**/api/ai", async r => {
    const body = JSON.parse(r.request().postData() || "{}"); await new Promise(s => setTimeout(s, aiDelayMs));
    if (body.feature === "osce_start_station") return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ charged: true, remaining: 9, used: 1, limit: 10 }) });
    replies++; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ text: `Patient reply number ${replies}. I have been feeling low for a while.`, remaining: 9 }) });
  });
  await page.route("**/api/tts", async r => {
    const m = r.request().method(); calls.push({ type: "tts", method: m, t: Date.now() });
    if (m === "OPTIONS") return r.fulfill({ status: 200, body: "" });
    await new Promise(s => setTimeout(s, ttsDelayMs));
    return r.fulfill({ status: 200, headers: { "Content-Type": "audio/mpeg", "Server-Timing": "auth;dur=40, preflight;dur=120, elevenlabs;dur=300, total;dur=480", "X-TTS-Used": "1", "X-TTS-Limit": "200", "Access-Control-Expose-Headers": "Server-Timing,X-TTS-Used,X-TTS-Limit" }, body: TONE });
  });
  await page.route("**/fonts.googleapis.com/**", r => r.abort()); await page.route("**/fonts.gstatic.com/**", r => r.abort());
  await page.goto(base + "/"); await page.waitForSelector(`text=${waitFor}`, { timeout: 15000 });
  return { page, calls, errors, browser, close: async () => { await browser.close(); srv.close(); }, playLog: () => page.evaluate(() => window.__playLog || []), elements: () => page.evaluate(() => [...(window.__mediaElements || [])]) };
}
