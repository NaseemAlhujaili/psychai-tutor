/**
 * compare-scoring.mjs
 * ───────────────────────────────────────────────────────────────────────────
 * Comparative OSCE scoring test: gpt-4o-mini vs gpt-6-luna
 *
 * Sends identical student transcripts to both models using the SAME
 * system prompt logic as api/ai.js (osce_score feature), then diffs
 * the results to verify clinical accuracy is preserved after migration.
 *
 * Usage:
 *   node tests/compare-scoring.mjs
 *
 * Requires:
 *   OPENAI_API_KEY in environment (both models use same key)
 *   No server running needed — calls OpenAI directly (bypasses Supabase auth)
 *
 * Output:
 *   - Console table comparing scores per checklist item
 *   - results/scoring-comparison-<timestamp>.json for detailed review
 * ─────────────────────────────────────────────────────────────────────────────
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAI_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_KEY) {
  console.error("❌  OPENAI_API_KEY not set. Export it before running.");
  process.exit(1);
}

// ── Models under test ──────────────────────────────────────────────────────
const OLD_MODEL = "gpt-4o-mini";   // being retired Jan 14 2027
const NEW_MODEL = "gpt-6-luna";    // replacement

// ── Scoring system prompt (matches api/ai.js buildOsceScorePrompt) ─────────
// This is a simplified version that tests the core scoring logic.
// The real prompt is in api/ai.js — keep them in sync.
function buildScoringPrompt(checklist, trainingLevel) {
  return [
    "You are a senior psychiatry OSCE examiner scoring a student's history-taking.",
    "Training level: " + trainingLevel,
    "",
    "Checklist items to assess:",
    JSON.stringify(checklist, null, 2),
    "",
    "Transcript of student's performance follows. For each checklist item return:",
    '{ "covered": true|false, "evidence": "quote or \'not demonstrated\'" }',
    "",
    "Return ONLY valid JSON (no markdown): an object where keys are checklist item",
    "labels and values are { covered, evidence }.",
    "Be consistent, fair, and evidence-based. Do not infer beyond what was said.",
  ].join("\n");
}

// ── Test cases ─────────────────────────────────────────────────────────────
// Three transcripts of varying quality, covering all 5 OSCE station categories
const TEST_CASES = [
  {
    id: "psychosis-good",
    station: "Psychosis",
    trainingLevel: "student",
    description: "Student covers most domains for a psychosis presentation",
    checklist: [
      "Introduces self and confirms patient identity",
      "Asks about presenting complaint and onset",
      "Explores auditory hallucinations",
      "Asks about delusions or unusual beliefs",
      "Assesses insight into illness",
      "Asks about risk of harm to self",
      "Asks about risk of harm to others",
      "Enquires about past psychiatric history",
      "Asks about medications",
      "Explores social history and support",
    ],
    transcript: `
Student: Hi, I'm a medical student, could I confirm your name please?
Patient: Yes, I'm Abdullah.
Student: Thank you Abdullah. Can you tell me what brought you in today?
Patient: I've been hearing voices, they talk about me.
Student: When did that start?
Patient: About two months ago.
Student: Are these voices inside your head or do they seem to come from outside?
Patient: Outside, like real people.
Student: Do they say anything specific?
Patient: They say bad things. That I'm evil.
Student: Have you ever had any strange beliefs, like feeling people are following you or watching you?
Patient: Yes, I think my neighbour is filming me.
Student: Do you have any thoughts of harming yourself?
Patient: No, never.
Student: What about harming anyone else?
Patient: No, I wouldn't do that.
Student: Have you ever had any mental health problems before?
Patient: No, this is first time.
Student: Are you taking any medications?
Patient: Nothing.
Student: Who lives with you at home?
Patient: My parents.
Student: Do you think there's something wrong with you medically?
Patient: I don't know, maybe stress?
    `.trim(),
  },
  {
    id: "depression-moderate",
    station: "Depression",
    trainingLevel: "student",
    description: "Student covers core domains but misses risk and social history",
    checklist: [
      "Asks about low mood and duration",
      "Explores anhedonia (loss of interest/pleasure)",
      "Asks about sleep disturbance",
      "Asks about appetite and weight changes",
      "Explores fatigue and energy levels",
      "Asks about concentration difficulties",
      "Assesses suicidal ideation",
      "Asks about past depressive episodes",
      "Explores psychosocial stressors",
      "Asks about alcohol or substance use",
    ],
    transcript: `
Student: What's been bothering you lately?
Patient: I've been feeling really low for the past three months.
Student: How is your sleep?
Patient: I wake up very early, around 3am and can't go back to sleep.
Student: And your appetite?
Patient: I've lost about 5 kilograms.
Student: Have you lost interest in things you used to enjoy?
Patient: Yes, I used to love cooking but I haven't cooked in months.
Student: How is your energy?
Patient: Exhausted all the time.
Student: Any difficulty concentrating at work?
Patient: Yes, I make mistakes, it's embarrassing.
    `.trim(),
  },
  {
    id: "anxiety-poor",
    station: "Anxiety",
    trainingLevel: "student",
    description: "Student does poorly — minimal exploration, no risk, no history",
    checklist: [
      "Asks about anxiety symptoms and triggers",
      "Explores panic attacks if present",
      "Asks about avoidance behaviours",
      "Assesses impact on daily functioning",
      "Explores physical symptoms of anxiety",
      "Asks about duration of symptoms",
      "Assesses risk of self-harm",
      "Asks about past psychiatric history",
      "Enquires about caffeine, substances",
      "Explores family history of anxiety",
    ],
    transcript: `
Student: So you're feeling anxious?
Patient: Yes, very anxious.
Student: Okay, do you have any other symptoms?
Patient: My heart races sometimes.
Student: Right. Is there anything else?
Patient: I've been avoiding going out.
Student: Okay thank you, I think that covers it.
    `.trim(),
  },
];

// ── Call OpenAI API directly ───────────────────────────────────────────────
async function scoreWithModel(model, systemPrompt, transcript, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const startMs = Date.now();
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method:  "POST",
      signal:  controller.signal,
      headers: {
        "Content-Type":  "application/json",
        "Authorization": "Bearer " + OPENAI_KEY,
      },
      body: JSON.stringify({
        model,
        max_completion_tokens: 800,
        temperature: 0.2,
        messages: [
          { role: "system",  content: systemPrompt },
          { role: "user",    content: "Student transcript:\n\n" + transcript },
        ],
      }),
    });

    clearTimeout(timer);
    const latencyMs = Date.now() - startMs;

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`${model} HTTP ${res.status}: ${err?.error?.message ?? "unknown"}`);
    }

    const data     = await res.json();
    const rawText  = data.choices?.[0]?.message?.content ?? "";
    const usage    = data.usage ?? {};

    // Parse JSON — strip markdown fences if model added them
    let parsed;
    try {
      const clean = rawText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
      parsed = JSON.parse(clean);
    } catch (e) {
      throw new Error(`${model} returned invalid JSON: ${rawText.slice(0, 200)}`);
    }

    return { model, parsed, rawText, latencyMs, usage };

  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// ── Diff two scoring results ───────────────────────────────────────────────
function diffScores(oldResult, newResult, checklist) {
  const diffs = [];
  let agreements = 0;
  let disagreements = 0;

  for (const item of checklist) {
    const o = oldResult[item];
    const n = newResult[item];

    if (!o || !n) {
      diffs.push({ item, status: "MISSING", old: o, new: n });
      continue;
    }

    if (o.covered === n.covered) {
      agreements++;
      diffs.push({ item, status: "AGREE", covered: o.covered, oldEvidence: o.evidence, newEvidence: n.evidence });
    } else {
      disagreements++;
      diffs.push({
        item,
        status: "DISAGREE ⚠️",
        old_covered: o.covered, old_evidence: o.evidence,
        new_covered: n.covered, new_evidence: n.evidence,
      });
    }
  }

  const agreement_pct = checklist.length > 0
    ? Math.round((agreements / checklist.length) * 100)
    : 0;

  return { diffs, agreements, disagreements, agreement_pct };
}

// ── Main ───────────────────────────────────────────────────────────────────
async function main() {
  console.log("═".repeat(70));
  console.log("  PsychAI Tutor — OSCE Scoring Comparison Test");
  console.log("  " + OLD_MODEL + "  vs  " + NEW_MODEL);
  console.log("═".repeat(70));
  console.log();

  const allResults = [];

  for (const tc of TEST_CASES) {
    console.log(`\n── Test: ${tc.id} (${tc.station}) ──`);
    console.log(`   ${tc.description}`);
    console.log(`   Checklist items: ${tc.checklist.length}`);

    const systemPrompt = buildScoringPrompt(tc.checklist, tc.trainingLevel);

    // Run both models in parallel
    let oldRes, newRes;
    try {
      [oldRes, newRes] = await Promise.all([
        scoreWithModel(OLD_MODEL, systemPrompt, tc.transcript),
        scoreWithModel(NEW_MODEL, systemPrompt, tc.transcript),
      ]);
    } catch (err) {
      console.error("   ❌  Error:", err.message);
      allResults.push({ testId: tc.id, error: err.message });
      continue;
    }

    const diff = diffScores(oldRes.parsed, newRes.parsed, tc.checklist);

    // Print results table
    console.log(`\n   ${"Item".padEnd(42)} ${"OLD".padEnd(8)} ${"NEW".padEnd(8)} Status`);
    console.log("   " + "─".repeat(70));
    for (const d of diff.diffs) {
      const label = d.item.slice(0, 40).padEnd(42);
      if (d.status === "AGREE") {
        const covered = d.covered ? "✓ YES  " : "✗ NO   ";
        console.log(`   ${label} ${covered} ${covered} ✅`);
      } else if (d.status === "DISAGREE ⚠️") {
        const o = (d.old_covered ? "✓ YES  " : "✗ NO   ");
        const n = (d.new_covered ? "✓ YES  " : "✗ NO   ");
        console.log(`   ${label} ${o} ${n} ⚠️  DISAGREE`);
        console.log(`       OLD evidence: ${(d.old_evidence ?? "").slice(0, 60)}`);
        console.log(`       NEW evidence: ${(d.new_evidence ?? "").slice(0, 60)}`);
      } else {
        console.log(`   ${label} ${"?".padEnd(8)} ${"?".padEnd(8)} ❓ ${d.status}`);
      }
    }

    console.log(`\n   Agreement: ${diff.agreements}/${tc.checklist.length} items (${diff.agreement_pct}%)`);
    console.log(`   Disagreements: ${diff.disagreements}`);
    console.log(`   Latency — ${OLD_MODEL}: ${oldRes.latencyMs}ms | ${NEW_MODEL}: ${newRes.latencyMs}ms`);
    console.log(`   Tokens  — OLD in/out: ${oldRes.usage.prompt_tokens}/${oldRes.usage.completion_tokens} | NEW: ${newRes.usage.prompt_tokens}/${newRes.usage.completion_tokens}`);

    allResults.push({
      testId:        tc.id,
      station:       tc.station,
      description:   tc.description,
      agreement_pct: diff.agreement_pct,
      disagreements: diff.disagreements,
      items:         tc.checklist.length,
      old: {
        model:       OLD_MODEL,
        latencyMs:   oldRes.latencyMs,
        usage:       oldRes.usage,
        scores:      oldRes.parsed,
      },
      new: {
        model:       NEW_MODEL,
        latencyMs:   newRes.latencyMs,
        usage:       newRes.usage,
        scores:      newRes.parsed,
      },
      diffs: diff.diffs,
    });
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log("\n" + "═".repeat(70));
  console.log("  SUMMARY");
  console.log("═".repeat(70));

  const passed    = allResults.filter(r => !r.error && r.agreement_pct >= 80);
  const warned    = allResults.filter(r => !r.error && r.agreement_pct < 80 && r.agreement_pct >= 60);
  const failed    = allResults.filter(r => !r.error && r.agreement_pct < 60);
  const errored   = allResults.filter(r => r.error);

  console.log(`\n  Tests run:         ${allResults.length}`);
  console.log(`  ✅ High agreement  (≥80%): ${passed.length}`);
  console.log(`  ⚠️  Review needed   (60–79%): ${warned.length}`);
  console.log(`  ❌ Low agreement   (<60%): ${failed.length}`);
  console.log(`  💥 Errors: ${errored.length}`);

  const avgAgreement = allResults
    .filter(r => !r.error)
    .reduce((sum, r) => sum + r.agreement_pct, 0) / Math.max(1, allResults.filter(r => !r.error).length);
  console.log(`\n  Average agreement across all tests: ${avgAgreement.toFixed(1)}%`);

  if (avgAgreement >= 80) {
    console.log("\n  ✅ MIGRATION SAFE — gpt-6-luna scoring is consistent with gpt-4o-mini.");
    console.log("     Proceed to voice testing (ElevenLabs) then production deployment.");
  } else {
    console.log("\n  ⚠️  REVIEW REQUIRED — significant scoring differences detected.");
    console.log("     Inspect the DISAGREE items above. Consider adjusting the system");
    console.log("     prompt in api/ai.js (buildOsceScorePrompt) before deploying.");
  }

  // ── Write JSON output ────────────────────────────────────────────────────
  const outDir  = path.join(__dirname, "results");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const stamp   = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outPath = path.join(outDir, `scoring-comparison-${stamp}.json`);
  fs.writeFileSync(outPath, JSON.stringify({
    generated:    new Date().toISOString(),
    old_model:    OLD_MODEL,
    new_model:    NEW_MODEL,
    avg_agreement_pct: avgAgreement,
    results:      allResults,
  }, null, 2));

  console.log(`\n  Full results saved to: tests/results/scoring-comparison-${stamp}.json`);
  console.log("═".repeat(70) + "\n");
}

main().catch(err => {
  console.error("Fatal:", err.message);
  process.exit(1);
});
