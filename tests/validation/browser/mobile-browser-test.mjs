// Round 5 — real Chromium mobile-viewport tests: nav + audio. Usage: node mobile-browser-test.mjs <bundleDir> <label>
// "Audio policy" is EMULATED (iOS-style per-element rule patched into HTMLMediaElement.play) on top of Chrome's real autoplay policy. It is NOT iOS Safari/WebKit.
import { startHarness } from "./harness.mjs";
const [bundleDir, label = "run"] = process.argv.slice(2);
let pass = 0, fail = 0; const results = [];
const ok = (name, cond, detail = "") => { cond ? pass++ : fail++; results.push(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
async function guard(fn) { try { await fn(); } catch (e) { fail++; results.push('FAIL  (exception) ' + String(e.message).split('\n')[0]); } }
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function openOsceStation(h, { title = "First-Episode Psychosis" } = {}) {
  const { page } = h;
  await page.getByRole("button", { name: /OSCE$/ }).last().tap(); await page.waitForSelector("text=TRAINING LEVEL");
  await page.getByText(title).first().tap();
}
async function startConsultation(h) { await h.page.getByRole("button", { name: /Start Consultation/ }).tap(); await h.page.waitForSelector("text=Patient reply number 1", { timeout: 10000 }); }
const realPlays = async h => (await h.playLog()).filter(e => e.kind === "tts");

/* ───────── A. Navigation (390×844, touch) ───────── */
await guard(async () => {
  const h = await startHarness({ bundleDir }); const { page } = h;
  const topBtn = page.locator('button[aria-haspopup="menu"]');
  ok("A1 top-bar section title is a real button on mobile (aria-haspopup=menu)", await topBtn.count() === 1 && await topBtn.isVisible());
  await topBtn.tap(); await sleep(250);
  const menu = page.locator('[role="menu"]'); ok("A2 tapping 'Dashboard' opens the section menu", await menu.isVisible());
  const labels = (await menu.locator("button").allInnerTexts()).map(s => s.replace(/\s+/g, " ").trim());
  const want = ["Dashboard", "Clinical Cases", "OSCE Simulator", "MSE Trainer", "Differential Dx", "MCQ Practice", "Reference", "Analytics", "My Profile", "Feedback", "About"];
  ok("A3 menu lists every navigation section", want.every(w => labels.some(l => l.includes(w))), labels.join(" | "));
  const box = await menu.locator("div").first().boundingBox(); ok("A4 menu grid spans the screen width (no shrink)", box && box.width > 330, `width=${box && Math.round(box.width)}`);
  await page.screenshot({ path: `/tmp/r5-nav-menu-${label}.png` });
  const targets = [["Clinical Cases", "Clinical Cases"], ["OSCE Simulator", "OSCE Simulator"], ["MSE Trainer", "MSE"], ["My Profile", "Profile"], ["Feedback", "Feedback"], ["About", "About"], ["Dashboard", "Welcome to PsychAI Tutor"]];
  for (const [btn, expectText] of targets) {
    if (!(await menu.isVisible())) { await page.locator('button[aria-haspopup="menu"]').tap(); await sleep(200); }
    await page.locator('[role="menu"] button', { hasText: btn }).first().tap(); await sleep(350);
    const body = await page.locator("body").innerText();
    const topLabel = (await page.locator('button[aria-haspopup="menu"]').innerText()).replace(/\s+/g, " ");
    ok(`A5 menu → ${btn} navigates`, body.includes(expectText) && !(await menu.isVisible()) && topLabel.includes(btn), `top bar now shows "${topLabel.trim()}"`);
  }
  // overlay tap & Escape close
  await page.locator('button[aria-haspopup="menu"]').tap(); await sleep(200);
  await page.mouse.click(195, 800); await sleep(250); ok("A6 tapping outside the menu closes it", !(await menu.isVisible()));
  await page.locator('button[aria-haspopup="menu"]').tap(); await sleep(200); await page.keyboard.press("Escape"); await sleep(250);
  ok("A7 Escape closes the menu", !(await menu.isVisible()));
  // bottom nav
  for (const [btn, expectText] of [["Home", "Welcome to PsychAI Tutor"], ["Cases", "Clinical Cases"], ["OSCE", "OSCE Simulator"], ["MSE", "MSE"]]) {
    await page.locator("nav button, button", { hasText: new RegExp(`${btn}$`) }).last().tap(); await sleep(300);
    ok(`A8 bottom nav ${btn}`, (await page.locator("body").innerText()).includes(expectText));
  }
  await page.getByRole("button", { name: /More$/ }).last().tap(); await sleep(300);
  const moreText = await page.locator("body").innerText();
  ok("A9 More drawer opens and now lists About", /About/.test(moreText));
  const aboutBtn = page.getByRole("button", { name: /About/ }).last(); await aboutBtn.tap(); await sleep(350);
  ok("A10 More → About navigates", /About/.test(await page.locator("body").innerText()));
  ok("A11 no JS errors during nav tests", h.errors.length === 0, h.errors.join("; "));
  await h.close();
});
/* A-desktop: same dropdown works at laptop width; layout unchanged */
await guard(async () => {
  const h = await startHarness({ bundleDir, viewport: { width: 1280, height: 800 }, mobile: false }); const { page } = h;
  const btn = page.locator('button[aria-haspopup="menu"]'); const menu = page.locator('[role="menu"]');
  const hdrBefore = await page.locator("header").boundingBox(); const sideVisible = await page.getByRole("button", { name: /OSCE Simulator/ }).first().isVisible();
  ok("D1 desktop: section title button present and visible", await btn.count() === 1 && await btn.isVisible());
  ok("D2 desktop: sidebar still visible, bottom nav still hidden", sideVisible && !(await page.getByRole("button", { name: /More$/ }).last().isVisible()));
  await btn.click(); await sleep(250);
  ok("D3 desktop: clicking 'Dashboard' opens the dropdown", await menu.isVisible());
  const labels = (await menu.locator("button").allInnerTexts()).map(x => x.replace(/\s+/g, " ").trim());
  const want = ["Dashboard", "Clinical Cases", "OSCE Simulator", "MSE Trainer", "Differential Dx", "MCQ Practice", "Reference", "Analytics", "My Profile", "Feedback", "About"];
  ok("D4 desktop: dropdown lists every navigation section", want.every(w => labels.some(l => l.includes(w))), labels.join(" | "));
  const panel = await menu.locator(".nav-menu-panel").boundingBox();
  ok("D5 desktop: panel is a compact popover right of the sidebar (not full width)", panel && panel.width <= 460 && panel.x >= 220, JSON.stringify(panel && { x: Math.round(panel.x), w: Math.round(panel.width) }));
  await page.screenshot({ path: `/tmp/r5b-desktop-menu-${label}.png` });
  for (const [name, expectText] of [["Clinical Cases", "Clinical Cases"], ["OSCE Simulator", "OSCE Simulator"], ["MSE Trainer", "MSE"], ["My Profile", "Profile"], ["Feedback", "Feedback"], ["About", "About"], ["Dashboard", "Welcome to PsychAI Tutor"]]) {
    if (!(await menu.isVisible())) { await btn.click(); await sleep(200); }
    await page.locator('[role="menu"] button', { hasText: name }).first().click(); await sleep(350);
    const top = (await btn.innerText()).replace(/\s+/g, " ");
    ok(`D6 desktop menu → ${name} navigates`, (await page.locator("body").innerText()).includes(expectText) && !(await menu.isVisible()) && top.includes(name), `top bar: "${top.trim()}"`);
  }
  await btn.click(); await sleep(200); await page.mouse.click(900, 600); await sleep(250); ok("D7 desktop: click outside closes the dropdown", !(await menu.isVisible()));
  await btn.click(); await sleep(200); await page.keyboard.press("Escape"); await sleep(250); ok("D8 desktop: Escape closes the dropdown", !(await menu.isVisible()));
  await page.getByRole("button", { name: /Clinical Cases/ }).first().click(); await sleep(300);
  ok("D9 desktop: the sidebar still navigates as before", (await page.locator("body").innerText()).includes("Clinical Cases"));
  const hdrAfter = await page.locator("header").boundingBox(); ok("D10 desktop: header size unchanged (56 px)", hdrBefore.height === 56 && hdrAfter.height === 56);
  ok("D11 no JS errors on desktop", h.errors.length === 0, h.errors.join("; "));
  await h.close();
});
/* A-tablet: just above the breakpoint */
await guard(async () => {
  const h = await startHarness({ bundleDir, viewport: { width: 701, height: 900 }, mobile: false }); const { page } = h;
  await page.locator('button[aria-haspopup="menu"]').click(); await sleep(250);
  const panel = await page.locator('[role="menu"] .nav-menu-panel').boundingBox();
  ok("D12 701 px wide: dropdown opens and stays inside the viewport", await page.locator('[role="menu"]').isVisible() && panel.x + panel.width <= 701 + 1, JSON.stringify(panel && { x: Math.round(panel.x), w: Math.round(panel.width) }));
  await h.close();
});

/* ───────── B. Audio (emulated iOS per-element policy + real Chrome policy) ───────── */
// B1 Medical Student: tap card → tap Start Consultation → greeting autoplays; later replies autoplay; no prompt
await guard(async () => {
  const h = await startHarness({ bundleDir }); const { page } = h;
  await openOsceStation(h); await startConsultation(h); await sleep(1400);
  let plays = await realPlays(h);
  ok("B1 opening greeting audio started without any extra tap", plays.some(p => p.result === "allowed"), JSON.stringify(plays.map(p => p.result)));
  ok("B2 no 'tap to enable voice' prompt needed after Start Consultation", !(await page.getByText(/Tap here to enable patient voice/).count()));
  const before = plays.length;
  await page.locator("input:not([type])").last().fill("How have you been sleeping?"); await page.keyboard.press("Enter");
  await page.waitForSelector("text=Patient reply number 2", { timeout: 10000 }); await sleep(1500);
  plays = await realPlays(h);
  ok("B3 second reply (async, no gesture) autoplays", plays.length > before && plays[plays.length - 1].result === "allowed" && plays[plays.length - 1].gesture === false, JSON.stringify(plays.slice(-1)));
  ok("B4 no prompt after later replies", !(await page.getByText(/Tap here to enable patient voice/).count()));
  ok("B5 single persistent audio element (no duplicate players)", (await h.elements()).length === 1, `elements=${(await h.elements()).length}`);
  // manual replay
  const nBefore = (await realPlays(h)).length;
  await page.getByTitle("Replay patient voice").first().tap(); await sleep(700);
  ok("B6 manual replay (🔊) still works", (await realPlays(h)).length === nBefore + 1);
  // overlap: two rapid messages → only newest plays to completion; one element
  await page.locator("input:not([type])").last().fill("Any thoughts of harming yourself?"); await page.keyboard.press("Enter");
  await page.waitForSelector("text=Patient reply number 3", { timeout: 10000 }); await sleep(1500);
  ok("B7 still one audio element after several replies + replay", (await h.elements()).length === 1);
  const lat = await page.evaluate(() => window.__ttsLatency || []);
  ok("B8 client latency marks recorded (window.__ttsLatency)", lat.length >= 3 && lat.every(r => typeof r.totalMs === "number"), `rows=${lat.length} sample=${JSON.stringify(lat[0] || {})}`);
  ok("B9 warm-up OPTIONS ping sent before first TTS POST", h.calls.some(c => c.type === "tts" && c.method === "OPTIONS"));
  ok("B10 no JS errors in audio flow", h.errors.length === 0, h.errors.join("; "));
  await page.screenshot({ path: `/tmp/r5-chat-${label}.png` });
  await h.close();
});
// B11 forced block → one-time prompt → tap → plays; later replies autoplay with no further taps
await guard(async () => {
  const h = await startHarness({ bundleDir }); const { page } = h;
  await openOsceStation(h);
  await page.evaluate(() => { window.__forceBlock = 1; });   // simulate a browser refusing the first non-gesture play
  await startConsultation(h); await sleep(1400);
  const prompt = page.getByText(/Tap here to enable patient voice/);
  ok("B11 when the browser blocks autoplay, a one-time prompt appears", await prompt.count() === 1);
  if (await prompt.count()) { await prompt.tap(); await sleep(700); }
  const plays = await realPlays(h);
  ok("B12 tapping the prompt plays the waiting greeting", plays.some(p => p.result === "allowed" && p.gesture), JSON.stringify(plays.map(p => `${p.result}/${p.gesture}`)));
  ok("B13 prompt disappears after activation", !(await page.getByText(/Tap here to enable patient voice/).count()));
  await page.locator("input:not([type])").last().fill("Tell me more."); await page.keyboard.press("Enter");
  await page.waitForSelector("text=Patient reply number 2", { timeout: 10000 }); await sleep(1500);
  const after = await realPlays(h); const last = after[after.length - 1];
  ok("B14 subsequent reply autoplays with NO further tap and NO prompt", last.result === "allowed" && !last.gesture && !(await page.getByText(/Tap here to enable patient voice/).count()), JSON.stringify(last));
  await h.close();
});
// B15 Trainee: reading screen auto-start (no tap at expiry) — gesture only on the station card
await guard(async () => {
  const h = await startHarness({ bundleDir }); const { page } = h;
  await page.getByRole("button", { name: /OSCE$/ }).last().tap(); await page.waitForSelector("text=TRAINING LEVEL");
  await page.getByText("Psychiatry Trainee").first().tap(); await sleep(200);
  await page.clock.install(); 
  await page.getByText("First-Episode Psychosis").first().tap(); await sleep(400);
  const inReading = await page.getByText(/Reading Time/).count();
  ok("B15 trainee station opens the reading phase", inReading >= 1);
  await page.clock.runFor(125000); await sleep(200); await page.clock.resume();
  try { await page.waitForSelector("text=Patient reply number 1", { timeout: 10000 }); } catch {}
  await sleep(1500);
  const plays = await realPlays(h);
  ok("B16 reading-timer auto-start: opening audio autoplays (unlocked by the earlier station-card tap)", plays.some(p => p.result === "allowed" && p.gesture === false), JSON.stringify(plays.map(p => `${p.result}/${p.gesture}`)));
  ok("B17 no prompt needed", !(await page.getByText(/Tap here to enable patient voice/).count()));
  await h.close();
});

console.log(`\n=== mobile-browser-test [${label}] — real Chromium 390×844 touch; iOS policy EMULATED ===`);
console.log(results.join("\n")); console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
