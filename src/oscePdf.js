import { jsPDF } from "jspdf";
import pdfFont from "./assets/oscePdfFont.js";
import { resultText } from "./osceExport.js";

const BLUE = [30, 95, 173];
const INK = [30, 41, 59];
const MUTED = [100, 116, 139];
const isRTL = text => /^[^\p{L}]*\p{Script=Arabic}/u.test(text);

// All report data stays on the user's device. The font is bundled with the app.
export function makeOSCEPdf(snapshot, kind, feedback) {
  const label = kind === "results" ? "OSCE Results" : "OSCE Transcript";
  const results = kind === "results" ? resultText(snapshot, feedback) : null;
  if (kind === "results" && results == null) return null;
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true, putOnlyUsedFonts: true });
  doc.addFileToVFS("PsychAIDejaVu.ttf", pdfFont);
  doc.addFont("PsychAIDejaVu.ttf", "PsychAI", "normal");
  doc.setFont("PsychAI");
  doc.setProperties({ title: "PsychAI Tutor - " + label, subject: "OSCE practice record", creator: "PsychAI Tutor" });
  const left = 16, right = 194, width = right - left;
  let y;
  function page() {
    doc.setFillColor(...BLUE); doc.rect(0, 0, 210, 4, "F");
    doc.setFontSize(9); doc.setTextColor(...BLUE); doc.text("PsychAI Tutor  |  " + label, left, 12);
    doc.setDrawColor(226,232,240); doc.line(left, 16, right, 16);
    y = 23;
  }
  page();
  function ensure(height) { if (y + height > 279) { doc.addPage(); page(); } }
  function lines(text, {size=11, color=INK, gap=2, indent=0}={}) {
    doc.setFontSize(size);
    const step = size * 0.49;
    for (const paragraph of String(text).split("\n")) {
      if (!paragraph) { y += step; continue; }
      const rtl = isRTL(paragraph);
      // Shape the text for measuring; render each logical line so jsPDF can shape and reorder it.
      const wrapped = doc.splitTextToSize(paragraph, width - indent, {fontSize:size});
      for (const line of wrapped) {
        ensure(step);
        doc.setFontSize(size); doc.setTextColor(...color);
        doc.text(line, rtl ? right : left + indent, y, {
          align: rtl ? "right" : "left", isInputVisual: false,
          isInputRtl: rtl, isOutputVisual: true, isOutputRtl: false
        });
        y += step;
      }
    }
    y += gap;
  }
  function section(text) { ensure(15); lines(text, {size:11,color:BLUE,gap:1}); }
  lines(label, {size:21, color:BLUE, gap:3});
  for (const [key, value] of [
    ["Attempt ID", snapshot.attemptId], ["Station", snapshot.station],
    ["Training level", snapshot.trainingLevel], ["Language", snapshot.language],
    ["Completed at (UTC)", snapshot.completedAt],
  ]) lines(key + ": " + value, {size:9,color:MUTED,gap:0});
  y += 3;
  if (kind === "transcript") {
    lines("Practice simulation (not a real patient). No score or examiner feedback is included. Review the dialogue for identifying details before sharing.", {size:9,color:MUTED,gap:4});
    for (const message of snapshot.messages) {
      section(message.role === "user" ? "CANDIDATE" : "PATIENT");
      lines(message.content, {gap:4,indent:2});
    }
  } else {
    // Use the very same guarded, privacy-reviewed results content as the text export.
    const body = results.split("\n").slice(7);
    for (const line of body) {
      if (!line) { y += 2; continue; }
      if (line.endsWith(":")) section(line);
      else lines(line, {gap:2});
    }
  }
  const count = doc.getNumberOfPages();
  for (let i=1; i<=count; i++) {
    doc.setPage(i); doc.setDrawColor(226,232,240); doc.line(left, 283, right, 283);
    doc.setFontSize(8); doc.setTextColor(...MUTED);
    doc.text("Practice record  |  " + i + " / " + count, right, 289, {align:"right"});
  }
  return doc;
}

export function downloadOSCEPdf(snapshot, kind, feedback) {
  const doc = makeOSCEPdf(snapshot, kind, feedback);
  if (!doc) return;
  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "PsychAI-OSCE-" + kind + "-" + snapshot.attemptId.replace(/[^a-zA-Z0-9-]/g, "_") + ".pdf";
  document.body.appendChild(anchor);
  try { anchor.click(); } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
