import assert from "node:assert/strict";
import { snapshotOSCE, transcriptText, resultText, downloadOSCE } from "../../src/osceExport.js";
const messages = [
  { role: "assistant", content: "مرحباً بك" },
  { role: "user", content: "كيف نومك؟\nهل تأكل جيدًا؟" },
  { role: "assistant", content: "לא / Hello " + "x".repeat(18000) },
  { role: "system", content: "PRIVATE PROMPT" },
];
const snapshot = snapshotOSCE({
  attemptId: "abc-123", station: "Depression", trainingLevel: "student", language: "ar",
  messages, completedAt: "2026-12-23T12:00:00Z", userId: "PRIVATE USER",
});
messages[0].content = "changed later";
const transcript = transcriptText(snapshot);
assert.ok(transcript.includes("PATIENT: مرحباً بك"));
assert.ok(transcript.includes("CANDIDATE: كيف نومك؟\nهل تأكل جيدًا؟"));
assert.ok(transcript.includes("x".repeat(18000)), "full transcript, not scorer truncation");
assert.ok(!transcript.includes("PRIVATE"));
assert.ok(!transcript.includes("changed later"));
assert.match(transcript, /Attempt ID: abc-123/);
assert.match(transcript, /Training level: Student/);
assert.match(transcript, /Language: Arabic/);
const feedback = { semanticScoring: true, communicationScore: 4, safetyScore: 3, clinicalScore: 5, overallPass: true, scoring: { score: 80, results: [{ question: "Risk", weight: 4, awardedScore: 2 }] }, debugMeta: { transcriptSent: "PRIVATE EVALUATOR" } };
const result = resultText(snapshot, feedback);
assert.match(result, /Attempt ID: abc-123/);
assert.match(result, /Checklist score: 80%/);
assert.match(result, /Risk: 2 \/ 4/);
assert.match(result, /AI semantic scoring/);
assert.ok(!result.includes("PRIVATE EVALUATOR"));
assert.ok(!result.includes("مرحباً"));
assert.equal(resultText(snapshot, { ...feedback, scoringError: true }), null);
assert.equal(resultText(snapshot, { ...feedback, scoringPending: true }), null);
assert.match(resultText(snapshot, { ...feedback, semanticScoring: false }), /Keyword-based fallback/);
assert.match(transcriptText(snapshotOSCE({ ...snapshot, trainingLevel: "trainee", language: "en" })), /Training level: Trainee/);
let created, clicked = 0, removed = 0, filename;
const originalTimeout = globalThis.setTimeout;
globalThis.setTimeout = () => 0;
globalThis.document = { body: { appendChild() {} }, createElement() { return { click() { clicked++; filename = this.download; }, remove() { removed++; } }; } };
const origCreate = URL.createObjectURL;
URL.createObjectURL = blob => { created = blob; return "blob:test"; };
try {
  downloadOSCE(snapshot, "transcript");
  assert.equal(clicked, 1);
  assert.equal(removed, 1);
  assert.equal(filename, "PsychAI-OSCE-transcript-abc-123.txt");
  assert.equal(await created.text(), transcript);
  downloadOSCE(snapshot, "results", feedback);
  assert.equal(clicked, 2);
  assert.equal(filename, "PsychAI-OSCE-results-abc-123.txt");
  assert.equal(await created.text(), result);
  downloadOSCE(snapshot, "results", { ...feedback, scoringPending: true });
  assert.equal(clicked, 2);
} finally {
  URL.createObjectURL = origCreate;
  globalThis.setTimeout = originalTimeout;
  delete globalThis.document;
}
console.log("OSCE export self-test passed: full immutable transcript, Arabic/English Unicode, private metadata exclusion, separate matching results, pending/error guard, download filenames and payloads.");
