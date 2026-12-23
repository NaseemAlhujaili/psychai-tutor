// Download the completed attempt locally. Never include account IDs, email,
// internal prompts, patient profile, debug metadata, or any additional network call.
export function snapshotOSCE({ attemptId, station, trainingLevel, language, messages, completedAt = new Date().toISOString() }) {
  return {
    attemptId: String(attemptId),
    station: String(station),
    trainingLevel: trainingLevel === "trainee" ? "Trainee" : "Student",
    language: language === "ar" ? "Arabic" : "English",
    completedAt,
    messages: messages.filter(m => m.role === "user" || m.role === "assistant")
      .map(m => ({ role: m.role, content: String(m.content ?? "") })),
  };
}
const base = (snapshot, label) => [
  "PsychAI Tutor — " + label,
  "Attempt ID: " + snapshot.attemptId,
  "Station: " + snapshot.station,
  "Training level: " + snapshot.trainingLevel,
  "Language: " + snapshot.language,
  "Completed at (UTC): " + snapshot.completedAt,
  "",
];
export function transcriptText(snapshot) {
  return [
    ...base(snapshot, "OSCE Transcript"),
    "Practice simulation (not a real patient). No score or examiner feedback is included.",
    "Review the dialogue for any identifying details before sharing it.",
    "",
    ...snapshot.messages.map(m => (m.role === "user" ? "CANDIDATE" : "PATIENT") + ": " + m.content),
    "",
  ].join("\n");
}
export function resultText(snapshot, feedback) {
  if (!feedback || feedback.error || feedback.scoringError || feedback.scoringPending || !feedback.scoring) return null;
  const score = feedback.scoring;
  const lines = [
    ...base(snapshot, "OSCE Results"),
    "Practice feedback only; not a formal examination certificate.",
    "Scoring method: " + (feedback.semanticScoring ? "AI semantic scoring" : "Keyword-based fallback"),
    "Checklist score: " + score.score + "%",
    "Communication: " + (feedback.communicationScore ?? "Not available") + " / 5",
    "Safety: " + (feedback.safetyScore ?? "Not available") + " / 5",
    "Clinical: " + (feedback.clinicalScore ?? "Not available") + " / 5",
    "Overall: " + (typeof feedback.overallPass === "boolean" ? (feedback.overallPass ? "Pass" : "Needs improvement") : "Not available"),
    "",
    "Checklist:",
    ...(score.results ?? []).map(item => {
      const awarded = item.awardedScore ?? (item.covered ? item.weight : 0);
      return String(item.question) + ": " + awarded + " / " + item.weight;
    }),
    "",
  ];
  for (const [label, key] of [
    ["Summary", "summaryComment"], ["Communication", "communicationFeedback"],
    ["Safety", "safetyFeedback"], ["Clinical reasoning", "clinicalFeedback"],
    ["Diagnostic reasoning", "diagnosticReasoning"], ["Risk assessment", "riskAssessmentQuality"],
    ["Formulation", "formulationQuality"], ["Management", "managementQuality"],
  ]) if (typeof feedback[key] === "string" && feedback[key]) lines.push(label + ": " + feedback[key], "");
  for (const [label, key] of [["Strengths", "strengths"], ["Improvements", "improvements"], ["Missed areas", "missedAreas"], ["Critical omissions", "criticalOmissions"]]) {
    if (Array.isArray(feedback[key]) && feedback[key].length) lines.push(label + ":", ...feedback[key].map(s => "- " + s), "");
  }
  return lines.join("\n");
}
export function downloadOSCE(snapshot, kind, feedback) {
  const content = kind === "results" ? resultText(snapshot, feedback) : transcriptText(snapshot);
  if (content == null) return;
  const blob = new Blob(["\uFEFF", content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "PsychAI-OSCE-" + kind + "-" + snapshot.attemptId.replace(/[^a-zA-Z0-9-]/g, "_") + ".txt";
  document.body.appendChild(anchor);
  try { anchor.click(); } finally {
    anchor.remove();
    // Safari may read the Blob asynchronously after the click.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
