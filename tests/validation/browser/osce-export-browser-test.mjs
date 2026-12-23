// Local Chromium test with stubbed Supabase and AI. No real student data or billable calls.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
const readPDF = file => { assert.equal(fs.readFileSync(file).subarray(0, 5).toString(), "%PDF-"); return execFileSync("pdftotext", ["-layout", file, "-"], {encoding:"utf8"}).normalize("NFKC").replace(/[\u202a-\u202e\u2066-\u2069]/g, ""); };
const here = createRequire(import.meta.url);
const shared = createRequire("/opt/npm-tools/node_modules/");
function requireTool(name) { try { return here(name); } catch (_) { return shared(name); } }
const { chromium } = requireTool("playwright-core");
const esbuild = requireTool("esbuild");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "osce-export-browser-"));
const bundle = path.join(temp, "bundle.js");
const stub = path.resolve("tests/validation/browser/stubs/supabaseClient.js");
const opts = {
  entryPoints: [path.resolve("src/main.jsx")], bundle: true, outfile: bundle,
  format: "iife", jsx: "automatic", loader: { ".js": "jsx", ".jsx": "jsx" },
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
  plugins: [{ name: "stub-supabase", setup(b) { b.onResolve({ filter: /supabaseClient\.js$/ }, () => ({ path: stub })); } }],
};
if (fs.existsSync("/opt/npm-tools/node_modules")) opts.nodePaths = ["/opt/npm-tools/node_modules"];
await esbuild.build(opts);
const server = http.createServer((req, res) => {
  if (req.url === "/bundle.js") { res.setHeader("Content-Type", "text/javascript"); res.end(fs.readFileSync(bundle)); }
  else { res.setHeader("Content-Type", "text/html; charset=utf-8"); res.end('<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>'); }
});
await new Promise(r => server.listen(0, r));
const executablePath = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => p && fs.existsSync(p));
let browser;
try {
  browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
  for (const mobile of [true, false]) {
    const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }, hasTouch: mobile, isMobile: mobile, acceptDownloads: true });
    await context.addInitScript(() => { window.__testRole = "student"; localStorage.setItem("role_chosen_student-1", "true"); });
    const page = await context.newPage();
    const errors = []; page.on("pageerror", e => errors.push(e.message));
    let apiCalls = 0; let fail = false;
    await page.route("**/api/ai", async route => {
      apiCalls++;
      const body = route.request().postDataJSON();
      let response = { remaining: 9 };
      if (body.feature === "osce_start_station") response = { ...response, charged: true, used: 1, limit: 10 };
      else if (body.feature === "osce_score") response.text = fail ? "invalid JSON" : JSON.stringify(body.meta.checklist.map(() => ({ competencyLevel: 0, evidence: [], educationalFeedback: "Practice" })));
      else if (body.feature === "osce_completed_station") response.text = JSON.stringify({ communicationScore: 3, safetyScore: 2, clinicalScore: 3, overallPass: false, summaryComment: "Practice feedback", strengths: ["Introduction"], improvements: ["Safety"], missedAreas: ["Risk"] });
      else response.text = "أنا تعبان من فترة";
      await route.fulfill({ json: response });
    });
    await page.route("**/api/tts", route => route.fulfill({ status: 429, json: { code: "TTS_QUOTA_EXCEEDED" } }));
    await page.route("**/fonts.googleapis.com/**", r => r.abort()); await page.route("**/fonts.gstatic.com/**", r => r.abort());
    await page.goto("http://localhost:" + server.address().port);
    await page.getByText("Welcome to PsychAI Tutor").first().waitFor();
    await page.getByRole("button", { name: mobile ? /OSCE$/ : /OSCE Simulator/ }).last().click();
    await page.getByText("TRAINING LEVEL").waitFor();
    await page.getByText("First-Episode Psychosis").first().click();
    await page.getByRole("button", { name: /Start Consultation/ }).click();
    await page.getByText("أنا تعبان من فترة").first().waitFor();
    await page.locator('input:not([type])').last().fill("كيف نومك؟");
    await page.keyboard.press("Enter");
    await page.getByText("كيف نومك؟").first().waitFor();
    await page.waitForFunction(() => document.body.innerText.split("أنا تعبان من فترة").length >= 3);
    fail = mobile;
    await page.getByRole("button", { name: "End & Get Feedback" }).click();
    const download = page.getByRole("button", { name: "Download OSCE Transcript (PDF)" });
    await download.waitFor();
    if (mobile) await page.getByRole("button", { name: /Retry Feedback/ }).first().waitFor();
    else await page.getByRole("button", { name: "Download OSCE Results (PDF)" }).waitFor();
    const before = apiCalls;
    const beforeWrites = await page.evaluate(() => (window.__dbWrites || []).length);
    const event = page.waitForEvent("download"); await download.click();
    const d = await event; const transcript = readPDF(await d.path());
    assert.match(transcript, /CANDIDATE\s+كيف نومك؟/);
    assert.match(transcript, /PATIENT\s+أنا تعبان من فترة/);
    assert.ok(!transcript.includes("student@test.dev") && !transcript.includes("student-1") && !transcript.includes("Practice feedback"));
    assert.match(d.suggestedFilename(), /PsychAI-OSCE-transcript-.*\.pdf$/);
    if (mobile) assert.equal(await page.getByRole("button", { name: "Download OSCE Results (PDF)" }).count(), 0);
    else {
      const resEvent = page.waitForEvent("download"); await page.getByRole("button", { name: "Download OSCE Results (PDF)" }).click();
      const results = await resEvent; const report = readPDF(await results.path());
      assert.ok(report.includes(transcript.match(/Attempt ID: [^\n]+/)[0].trim()));
      assert.match(report, /AI semantic scoring/);
      assert.match(report, /Checklist score: /);
      assert.ok(!report.includes("كيف نومك؟"));
    }
    assert.equal(before, apiCalls);
    assert.equal(beforeWrites, await page.evaluate(() => (window.__dbWrites || []).length));
    assert.deepEqual(errors, []);
    await context.close();
    console.log("PASS " + (mobile ? "Mobile: transcript downloadable despite scoring failure; no results" : "Desktop: separate paired transcript and results downloads") + "; no extra API/DB requests.");
  }
} finally {
  await browser?.close();
  server.close();
  fs.rmSync(temp, { recursive: true, force: true });
}
