// Round 6 — real Chromium: educator banner visibility, two-option role picker, OSCE levels, desktop (1280×800) and mobile (390×844 touch).
// Supabase is stubbed (stubs/supabaseClient.js): profiles.role / educator link are test knobs; writes are recorded in window.__dbWrites.
// Usage: node role-browser-test.mjs <bundleDir> [label]
import { startHarness } from "./harness.mjs";
const [bundleDir, label = "run"] = process.argv.slice(2);
let pass = 0, fail = 0; const out = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
const ok = (n, c, d = "") => { c ? pass++ : fail++; out.push(`${c ? "PASS" : "FAIL"}  ${n}${d ? "  — " + d : ""}`); };
async function guard(n, fn) { try { await fn(); } catch (e) { fail++; out.push(`FAIL  (exception) ${n}: ${String(e.message).split("\n")[0]}`); } }
const BANNER = /Have an invite code from your educator\?/;
const VIEWPORTS = { desktop: { viewport: { width: 1280, height: 800 }, mobile: false }, mobile: { viewport: { width: 390, height: 844 }, mobile: true } };
const bodyText = page => page.locator("body").innerText();

for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  // ── Banner visibility by role (dashboard) ──
  for (const [role, expectBanner, why] of [["educator", false, "educator never sees it"], ["student", true, "student sees it"], [null, true, "role not set → treated as student"], ["resident", true, "legacy 'resident' value → student/trainee"]]) {
    await guard(`${vpName} banner ${role}`, async () => {
      const h = await startHarness({ bundleDir, role, ...vp }); await sleep(1800);   // let the async role + link lookups finish
      const shown = await h.page.getByText(BANNER).count() > 0;
      ok(`${vpName}: role=${role ?? "(none)"} — banner ${expectBanner ? "visible" : "hidden"} (${why})`, shown === expectBanner);
      const navHas = async () => { if (vpName === "desktop") return /Educator View/.test(await bodyText(h.page)); await h.page.locator('button[aria-haspopup="menu"]').tap(); await sleep(250); const t = await h.page.locator('[role="menu"]').innerText(); await h.page.keyboard.press("Escape"); return /Educator/.test(t); };
      if (role !== "educator") ok(`${vpName}: ${role ?? "(none)"} has no Educator navigation item`, !(await navHas()));
      if (role === "educator") { ok(`${vpName}: educator keeps the Educator navigation item`, await navHas()); await h.page.screenshot({ path: `/tmp/r6-${vpName}-educator-home-${label}.png` }); }
      if (role === "student") await h.page.screenshot({ path: `/tmp/r6-${vpName}-student-home-${label}.png` });
      ok(`${vpName}: no JS errors (${role ?? "none"})`, h.errors.length === 0, h.errors.join("; "));
      await h.close();
    });
  }
  await guard(`${vpName} linked student`, async () => {
    const h = await startHarness({ bundleDir, role: "student", linked: true, ...vp }); await sleep(1500);
    ok(`${vpName}: already-linked student — banner hidden (existing behaviour kept)`, await h.page.getByText(BANNER).count() === 0); await h.close();
  });
  await guard(`${vpName} banner functionality`, async () => {
    const h = await startHarness({ bundleDir, role: "student", ...vp }); await sleep(1500);
    const input = h.page.getByPlaceholder("e.g. AB12CD"); ok(`${vpName}: banner keeps its code input and Link button`, await input.count() === 1 && await h.page.getByRole("button", { name: "Link" }).count() === 1);
    await h.page.getByRole("button", { name: "✕" }).first().click(); await sleep(200); ok(`${vpName}: banner ✕ still dismisses it`, await h.page.getByText(BANNER).count() === 0); await h.close();
  });

  // ── Role picker ──
  await guard(`${vpName} picker`, async () => {
    const h = await startHarness({ bundleDir, role: null, roleChosen: false, waitFor: "select your role", ...vp }); const { page } = h;
    const text = await bodyText(page); const cards = page.locator("button");
    ok(`${vpName}: picker shows exactly two role options`, await cards.count() === 2, `buttons=${await cards.count()}`);
    ok(`${vpName}: option 1 is "Educator" (English only)`, /Educator/.test(text) && !/المعلم/.test(text), text.replace(/\s+/g, " ").slice(0, 200));
    ok(`${vpName}: option 2 is "Student / Trainee" (English only)`, /Student \/ Trainee/.test(text) && !/[\u0600-\u06FF]/.test(text));
    const descs = await cards.evaluateAll(els => els.map(e => e.innerText.replace(/\s+/g, " ")));
    ok(`${vpName}: existing descriptions kept`, /Monitor student progress/.test(descs[0]) && /Clerkship, exam and residency training/.test(descs[1]), JSON.stringify(descs));
    ok(`${vpName}: old "Medical Student" / "Resident" options are gone`, !/Medical Student|Resident/.test(text));
    const boxes = await cards.evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, w: r.width, r: r.right }; }));
    ok(`${vpName}: both cards fit inside the viewport`, boxes.every(b => b.x >= 0 && b.r <= vp.viewport.width), JSON.stringify(boxes.map(b => [Math.round(b.x), Math.round(b.w)])));
    const geo = await cards.evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }));
    ok(`${vpName}: the two cards are aligned (same width and height; ${vpName === "desktop" ? "same row" : "stacked, same left edge"})`, geo[0].w === geo[1].w && geo[0].h === geo[1].h && (vpName === "desktop" ? geo[0].y === geo[1].y : geo[0].x === geo[1].x), JSON.stringify(geo));
    await page.screenshot({ path: `/tmp/r6-${vpName}-picker-${label}.png` });
    await page.getByRole("button", { name: /Student \/ Trainee/ }).click(); await sleep(800);
    const w = await page.evaluate(() => window.__dbWrites || []);
    ok(`${vpName}: choosing Student / Trainee stores role "student" (existing value, no new role)`, w.some(x => x.table === "profiles" && x.op === "update" && x.args === '{"role":"student"}'), JSON.stringify(w));
    await sleep(1200); ok(`${vpName}: new student lands on the dashboard and sees the optional link banner`, await page.getByText(BANNER).count() === 1);
    ok(`${vpName}: no JS errors`, h.errors.length === 0, h.errors.join("; ")); await h.close();
  });
  await guard(`${vpName} picker educator`, async () => {
    const h = await startHarness({ bundleDir, role: null, roleChosen: false, waitFor: "select your role", ...vp }); const { page } = h;
    await page.getByRole("button", { name: /Educator/ }).click(); await sleep(1200);
    const w = await page.evaluate(() => window.__dbWrites || []);
    ok(`${vpName}: choosing Educator stores role "educator"`, w.some(x => x.table === "profiles" && x.op === "update" && x.args === '{"role":"educator"}'), JSON.stringify(w));
    ok(`${vpName}: educator goes to the Educator dashboard, no invite-code banner`, /Educator Dashboard/.test(await bodyText(page)) && await page.getByText(BANNER).count() === 0);
    await h.close();
  });
  await guard(`${vpName} existing educator no picker`, async () => {
    const h = await startHarness({ bundleDir, role: "educator", roleChosen: false, ...vp }); await sleep(1200);
    ok(`${vpName}: existing educator account is not asked to pick a role again`, !/select your role/.test(await bodyText(h.page))); await h.close();
  });

  // ── OSCE levels stay separate ──
  await guard(`${vpName} OSCE levels`, async () => {
    const h = await startHarness({ bundleDir, role: "student", ...vp }); const { page } = h;
    const nav = vpName === "desktop" ? page.getByRole("button", { name: /OSCE Simulator/ }).first() : page.getByRole("button", { name: /OSCE$/ }).last();
    await (vpName === "desktop" ? nav.click() : nav.tap()); await page.waitForSelector("text=TRAINING LEVEL");
    const ms = page.getByRole("button", { name: /Medical Student/ }), tr = page.getByRole("button", { name: /Psychiatry Trainee/ });
    ok(`${vpName}: OSCE still offers Medical Student and Psychiatry Trainee levels`, await ms.count() === 1 && await tr.count() === 1);
    const bs = async b => (await b.evaluate(e => getComputedStyle(e).borderColor));
    const msBefore = await bs(ms); await (vpName === "desktop" ? tr.click() : tr.tap()); await sleep(250);
    ok(`${vpName}: Student / Trainee account can switch OSCE level to Psychiatry Trainee`, (await bs(tr)) !== (await bs(ms)) && (await bs(ms)) !== msBefore);
    ok(`${vpName}: Medical Student scenarios list still renders`, /First-Episode Psychosis/.test(await bodyText(page)) || (await page.locator("text=min").count()) > 0);
    await h.close();
  });
  await guard(`${vpName} profile`, async () => {
    for (const [role, expect] of [["educator", /Educator \/ Faculty/], ["student", /Student \/ Trainee/]]) {
      const h = await startHarness({ bundleDir, role, ...vp }); const { page } = h;
      if (vpName === "desktop") await page.getByRole("button", { name: /My Profile/ }).first().click(); else { await page.locator('button[aria-haspopup="menu"]').tap(); await sleep(200); await page.locator('[role="menu"] button', { hasText: "My Profile" }).tap(); }
      await sleep(600); ok(`${vpName}: profile page shows role "${role === "educator" ? "Educator / Faculty" : "Student / Trainee"}"`, expect.test(await bodyText(page))); await h.close();
    }
  });
}
console.log(`\n=== role-browser-test [${label}] — real Chromium, desktop 1280×800 + mobile 390×844; Supabase stubbed ===`);
console.log(out.join("\n")); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
