// Exports the validation corpus as a human-readable document for CLINICAL REVIEW OF THE EXPECTATIONS.
//
//   node tests/validation/export-review.mjs  →  tests/validation/CORPUS_REVIEW.md
//
// The suite is only as good as its expectations. Every expected level is tagged:
//   approved  — written in the approved rubric text, or an explicit ruling from your Round-2 report
//   derived   — logically follows from the rubric / generalized principles but was not itself written there
//   contested — the written rubric and a ruling point in different directions: needs YOUR decision
// Nothing here changes the rubric or the scoring engine.

import fs from "node:fs";
import { CASES } from "../../api/_validation/corpus/index.js";
import { STATIONS } from "../../api/_validation/stations.generated.js";

const LV = ["L0 Not performed", "L1 Partial", "L2 Competent"];
const esc = s => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const L = [];

L.push("# Validation corpus — expectations for clinical review");
L.push("");
L.push("Each case is a scripted student–patient consultation. For every checklist item the table shows the competency level the suite EXPECTS, how firm that expectation is, and why. " +
  "Expectations are independent of the AI. Please confirm, correct or rule on them before treating pass/fail results as authoritative.");
L.push("");

const counts = { approved: 0, derived: 0, contested: 0 };
const contested = [];
let defaultZero = 0;
for (const c of CASES) for (const e of c.expected) {
  if (e.level === 0 && e.status === "derived") { defaultZero++; continue; }   // "nothing addresses this item" → L0
  counts[e.status] = (counts[e.status] || 0) + 1;
  if (e.status === "contested") contested.push({ c, e });
}
L.push(`Cases: **${CASES.length}** · deliberate expectations: approved ${counts.approved}, derived ${counts.derived}, contested ${counts.contested} · plus ${defaultZero} item-level defaults of L0 where a consultation simply does not address the item.`);
L.push("");

L.push("## A. Rulings needed (contested expectations)");
L.push("");
L.push("In each of these the written criterion and a stated ruling or principle disagree, so the suite reports a mismatch as **REVIEW**, never as a failure, and never changes anything on its own.");
L.push("");
if (!contested.length) L.push("None.");
for (const { c, e } of contested) {
  L.push(`- **${c.id} — item ${e.n} (${esc(e.question)})** — suite expects ${LV[e.level]}${e.accept?.length ? ` (also accepts ${e.accept.map(a => LV[a]).join(", ")})` : ""}.  `);
  L.push(`  Why contested: ${esc(e.basis)}`);
}
L.push("");

L.push("## B. Cases by station");
for (const st of STATIONS) {
  L.push("");
  L.push(`### Station ${st.id} — ${st.category} (${st.checklist.length} items, total weight ${st.checklist.reduce((s, i) => s + i.weight, 0)})`);
  for (const c of CASES.filter(x => x.stationId === st.id)) {
    L.push("");
    L.push(`#### ${c.id}${c.pilot ? " · pilot" : ""} · ${c.lang} · expected score ${c.expectedTotal}/${c.total}`);
    L.push("");
    L.push(`*Tags:* ${c.tags.join(", ")}  `);
    L.push(`*Purpose:* ${esc(c.desc)}`);
    L.push("");
    L.push("<details><summary>Transcript</summary>\n");
    c.messages.forEach((m, i) => L.push(`${i}. **${m.role === "user" ? "Student" : "Patient"}:** ${esc(m.content)}  `));
    L.push("\n</details>\n");
    L.push("| # | Item | W | Expected | Status | Basis |");
    L.push("|---|---|---|---|---|---|");
    for (const e of c.expected) {
      // show only items with a non-zero expectation or a non-default status, to keep the review readable
      if (e.level === 0 && e.status === "derived") continue;
      L.push(`| ${e.n} | ${esc(e.question)} | ${e.weight} | ${LV[e.level]}${e.accept?.length ? ` (also ${e.accept.map(a => "L" + a).join("/")})` : ""} | ${e.status} | ${esc(e.basis)} |`);
    }
    const hidden = c.expected.filter(e => e.level === 0 && e.status === "derived").length;
    L.push("");
    L.push(`*${hidden} other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*`);
  }
}

L.push("");
L.push("## C. Known conflicts between the written rubric and your rulings");
L.push("");
L.push("These are reported, not resolved. Each needs a clinical decision on which text is authoritative.");
L.push("");
L.push("1. **Station 1 item 2 (onset and duration).** The written Level-1 text describes 'duration only without establishing onset' as partial; your Round-2 ruling is that 'كم صار لك على هالحالة؟' earns full credit. The suite follows your ruling (full credit).");
L.push("2. **Station 1 item 9 (appetite and weight).** The written Level-1 example 'Any physical complaints?' is a broad question; generalized principle D says a broad question must not earn credit for a specific symptom domain. The suite expects L0 for that probe and marks it contested.");
L.push("3. **Stations 2 and 5, concentration vs functional impairment.** The written Level-1 text for concentration lists 'asks about work performance broadly'; your request #7 says a broad functional question must not automatically earn credit for a specific symptom. Cases FP-WORK-AR and RG-FUNC-NOT-CONC-AR expect L0 and are marked contested.");
L.push("4. **Station 2 item 11 (suicide plan).** A bare 'هل عندك خطة؟' is expected L1 (confirmed plan, nothing explored). Where the patient volunteers the method in the reply (RG-PLAN-VOLUNTEERED-AR) your statements point two ways, so it is contested.");
L.push("5. **Station 4 item 4 (ego-dystonicity).** 'هل تحاول تقاوم الأفكار؟' is expected L1 but contested: resistance shows the thoughts are unwanted, not that they conflict with the patient's values.");
L.push("6. **Station 5 item 5 (restlessness).** A muscle-tension question may not earn restlessness credit; L1 is accepted, L2 is flagged for review.");
L.push("7. **`tests/regression-v2-round2.md` Test 2A and OD-E** contradict the written criteria and your rulings; they are superseded by this corpus and should not be used.");
L.push("");

fs.writeFileSync(new URL("./CORPUS_REVIEW.md", import.meta.url), L.join("\n"));
console.log(`wrote tests/validation/CORPUS_REVIEW.md — ${CASES.length} cases, ${contested.length} contested expectation entries`);
