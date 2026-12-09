// PARITY CHECK — proves the validation suite tests the production scoring path and changed nothing in it.
//
//   node tests/validation/parity-check.mjs [baseline-ref]      (default baseline: tag restore/pre-validation-suite)
//
// 1. Generated stations + pipeline are byte-identical to what src/App.jsx would produce (drift check).
// 2. Protected files are unchanged versus the checkpoint: the rubric/UI (src/), voices/TTS, auth, usage limits.
// 3. api/ai.js differs from the checkpoint ONLY by exporting getSystemPrompt (prompts, model, settings untouched).
// 4. The extracted pipeline source still contains the production safeguards (retry, evidence verification, zeroing).

import { execFileSync } from "node:child_process";
import fs from "node:fs";

const base = process.argv[2] || "restore/pre-validation-suite";
let ok = true;
const say = (good, msg) => { console.log((good ? "  ✓ " : "  ✗ ") + msg); if (!good) ok = false; };
const git = (...a) => execFileSync("git", a, { encoding: "utf8" });

console.log(`Baseline: ${base}`);

console.log("\n1. Drift between src/App.jsx and the generated pipeline");
try { execFileSync("node", ["tests/validation/sync-from-app.mjs", "--check"], { encoding: "utf8" }); say(true, "generated modules are up to date with src/App.jsx"); }
catch (e) { say(false, "generated modules are STALE — run: node tests/validation/sync-from-app.mjs\n" + (e.stdout || "") + (e.stderr || "")); }

console.log("\n2. Protected files unchanged versus the checkpoint");
const PROTECTED = ["src", "api/tts.js", "api/tts-check.js", "api/_usageLimit.js", "api/admin-reset.js", "api/score-compare.js", "api/model-check.js", "vite.config.js", "package.json", "src/supabaseClient.js"];
for (const p of PROTECTED) {
  let changed = "";
  try { changed = git("diff", "--name-only", base, "--", p).trim(); } catch { changed = "(path not in baseline)"; }
  say(changed === "", `${p}${changed ? " CHANGED: " + changed : " unchanged"}`);
}

console.log("\n3. api/ai.js — only the export of getSystemPrompt may differ");
{
  const diff = git("diff", "-U0", base, "--", "api/ai.js");
  const changedLines = diff.split("\n").filter(l => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
  const removed = changedLines.filter(l => l.startsWith("-")).map(l => l.slice(1));
  const added = changedLines.filter(l => l.startsWith("+")).map(l => l.slice(1));
  const removedOk = removed.length === 1 && /^function getSystemPrompt\(feature, meta\) \{$/.test(removed[0]);
  const addedCode = added.filter(l => !/^\s*(\/\/|\/\*|\*)/.test(l) && l.trim() !== "");
  const addedOk = addedCode.length === 1 && /^export function getSystemPrompt\(feature, meta\) \{$/.test(addedCode[0]);
  say(removedOk && addedOk, removedOk && addedOk ? "diff = `function` → `export function` (+ comments); prompts, model, limits, handler untouched" : "UNEXPECTED api/ai.js change:\n" + diff);
  const src = fs.readFileSync("api/ai.js", "utf8");
  say(/export default async function handler/.test(src) && /export function getSystemPrompt/.test(src), "default handler and getSystemPrompt are both exported");
}

console.log("\n4. Extracted pipeline retains the production safeguards");
{
  const p = fs.readFileSync("api/_validation/appPipeline.generated.js", "utf8");
  for (const [re, label] of [
    [/function verifyEvidence/, "verifyEvidence"], [/function normaliseForMatch/, "normaliseForMatch (Arabic tashkeel/tatweel)"],
    [/retrying once/, "single retry on invalid evaluator output"], [/hallucinated evidence/, "hallucinated-evidence override"],
    [/competencyLevel = 0;\s*awardedScore = 0;/, "unverified credit zeroed"], [/scoringVersion: isTrainee \? "v1" : "v2"/, "scoringVersion v2 for Student Mode"],
    [/slice\(0, 15000\)/, "15 000-character transcript cap"],
  ]) say(re.test(p), label);
}

console.log("\n5. Files this change adds or modifies (everything else is untouched)");
{
  const tracked = git("diff", "--name-status", base).trim().split("\n").filter(Boolean);
  const untracked = git("ls-files", "--others", "--exclude-standard").trim().split("\n").filter(Boolean).map(f => "A\t" + f + " (untracked)");
  for (const l of [...tracked, ...untracked]) console.log("    " + l);
}

console.log(ok ? "\nPARITY OK" : "\nPARITY FAILED");
process.exit(ok ? 0 : 1);
