// Comparison, aggregation and report rendering for the clinical validation suite.
//
// This module is PURE: it never calls a model and never changes the rubric or the scoring engine.
// It compares what the live scorer returned against the independent expectations in the corpus and
// classifies every discrepancy so that a clinician can rule on it.
//
// Verdicts
//   item:  match | accepted | false_positive | false_negative | review
//   case:  PASS | REVIEW | FAIL | ERROR
//   REVIEW = a mismatch whose expectation is `contested` (the written rubric and a clinical ruling
//            point in different directions) or a Level-1 credit on an item whose written Level-1
//            text is a "broad question" and whose expectation is not an explicit ruling.
//            These are never counted as failures and never auto-corrected.

import { getCase } from "./corpus/index.js";

// Approximate gpt-6-luna pricing quoted in api/ai.js comments (USD per 1M tokens). Estimates only.
export const PRICE_PER_M = { input: 0.10, output: 0.50 };

export const LEVEL_NAME = ["Not performed", "Partial", "Competent"];
const SEVERITY = { PASS: 0, REVIEW: 1, FAIL: 2, ERROR: 3 };

// Topics from the validation request (requirement 6) mapped to corpus tags.
export const REGRESSION_TOPICS = [
  { tag: "onset-duration", label: "Onset / duration" },
  { tag: "appetite-weight", label: "Appetite / weight" },
  { tag: "suicide-plan", label: "Suicide planning" },
  { tag: "mania-risk", label: "Mania risk assessment (self + others)" },
  { tag: "mania-sleep", label: "Mania sleep vs fatigue" },
  { tag: "ego-dystonicity", label: "OCD ego-dystonicity" },
  { tag: "ocd-vs-worry", label: "OCD screening vs generalised worry" },
  { tag: "restlessness-vs-muscle", label: "Restlessness vs muscle tension" },
  { tag: "functional-vs-concentration", label: "Functional impairment vs concentration" },
  { tag: "medical-history", label: "Medical history and medications" },
  { tag: "intro-confidentiality", label: "Introduction and confidentiality" },
  { tag: "risk", label: "Self-harm vs suicidal ideation / general distress" },
  { tag: "false-positive", label: "False-positive probes (all)" },
];

export function pointsFor(level, weight) {
  return level === 2 ? weight : level === 1 ? weight * 0.5 : 0;
}

const r2 = x => Math.round(x * 100) / 100;

// Tolerant parse of the evaluator's raw output → array of claimed levels (diagnostic only).
function parseClaimedLevels(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.replace(/```(?:json)?/gi, "");
  const a = s.indexOf("["), b = s.lastIndexOf("]");
  if (a < 0 || b <= a) return null;
  try {
    const arr = JSON.parse(s.slice(a, b + 1));
    return Array.isArray(arr) ? arr.map(x => Number(x && x.competencyLevel)) : null;
  } catch { return null; }
}

// ── Item classification ────────────────────────────────────────────────────────────────────────
export function classifyItem(exp, act, ctx) {
  const actual = act.competencyLevel;
  const accept = exp.accept ?? [];
  let verdict, kind = null, direction = null;

  if (actual === exp.level) verdict = "match";
  else if (accept.includes(actual)) verdict = "accepted";
  else {
    direction = actual > exp.level ? "over" : "under";
    kind = direction === "over"
      ? (exp.level === 0 ? "unsupported_credit" : "over_credit")
      : (actual === 0 ? "missed" : "under_credit");
    const broadL1 = actual === 1 && exp.level === 0 && !ctx.l1Specific.includes(exp.n) && exp.status !== "approved";
    verdict = (exp.status === "contested" || broadL1)
      ? "review"
      : (direction === "over" ? "false_positive" : "false_negative");
  }

  const msgIdx = act.evidenceMsgIdx ?? null;
  const relevantHere = ctx.relevant[exp.n] ?? [];
  const credited = actual > 0;
  const crossItem = credited && msgIdx !== null && !relevantHere.includes(msgIdx) &&
    Object.entries(ctx.relevant).some(([k, arr]) => Number(k) !== exp.n && arr.includes(msgIdx));
  const evidenceNotCandidate = credited && msgIdx !== null && ctx.messages[msgIdx]?.role !== "user";

  return {
    n: exp.n, question: exp.question, weight: exp.weight,
    expectedLevel: exp.level, actualLevel: actual, accept,
    expectedPoints: pointsFor(exp.level, exp.weight), actualPoints: pointsFor(actual, exp.weight),
    expectationStatus: exp.status, basis: exp.basis || "",
    verdict, kind, direction,
    claimedLevel: ctx.claimed ? (Number.isFinite(ctx.claimed[exp.n - 1]) ? ctx.claimed[exp.n - 1] : null) : null,
    evidence: {
      verified: !!act.evidenceVerified, hallucinated: !!act.evidenceHallucinated,
      msgIdx, quotes: Array.isArray(act.evidence) ? act.evidence.slice(0, 3) : [],
      crossItem, notCandidateMessage: evidenceNotCandidate,
      unverifiedCredit: credited && !act.evidenceVerified,
    },
  };
}

// ── Pipeline integrity (score post-processing) ─────────────────────────────────────────────────
export function integrityIssues(caseObj, result) {
  const issues = [];
  if (!result || !Array.isArray(result.results)) return ["scorer returned no results array"];
  if (result.results.length !== caseObj.expected.length) {
    issues.push(`item count ${result.results.length} ≠ checklist ${caseObj.expected.length}`);
    return issues;
  }
  let sum = 0;
  result.results.forEach((r, i) => {
    const e = caseObj.expected[i];
    if (![0, 1, 2].includes(r.competencyLevel)) issues.push(`item ${e.n}: invalid level ${r.competencyLevel}`);
    if (r.question !== e.question) issues.push(`item ${e.n}: checklist order/wording differs from station definition`);
    if (r.weight !== e.weight) issues.push(`item ${e.n}: weight ${r.weight} ≠ ${e.weight}`);
    if (Math.abs(pointsFor(r.competencyLevel, r.weight) - r.awardedScore) > 1e-9) issues.push(`item ${e.n}: awardedScore inconsistent with level`);
    if (r.competencyLevel > 0 && !r.evidenceVerified) issues.push(`item ${e.n}: credit without verified evidence`);
    if (r.evidenceHallucinated && r.competencyLevel !== 0) issues.push(`item ${e.n}: hallucinated evidence not zeroed`);
    sum += Number(r.awardedScore) || 0;
  });
  if (Math.abs(sum - result.covered) > 1e-9) issues.push(`covered ${result.covered} ≠ Σ awarded ${sum}`);
  if (result.total !== caseObj.total) issues.push(`total ${result.total} ≠ station total ${caseObj.total}`);
  if (Math.round((sum / result.total) * 100) !== result.score) issues.push(`score ${result.score}% inconsistent with points`);
  if (result.scoringVersion !== "v2") issues.push(`scoringVersion ${result.scoringVersion} (expected v2)`);
  return issues;
}

// Expected-score range allowed by `accept` lists (so the score check honours accepted alternatives).
function expectedRange(caseObj) {
  let lo = 0, hi = 0;
  for (const e of caseObj.expected) {
    const levels = [e.level, ...(e.accept ?? [])].map(l => pointsFor(l, e.weight));
    lo += Math.min(...levels); hi += Math.max(...levels);
  }
  return [lo, hi];
}

// ── One repetition ─────────────────────────────────────────────────────────────────────────────
// Reduce a live scorer result to a compact, JSON-safe "observation". Observations are what travel between
// the endpoint and the admin page (request bodies are capped at 4.5 MB); every verdict is recomputed from
// the corpus on the server when the report is built, so the comparator stays the single source of truth.
export function observeResult(caseObj, rep) {
  const base = { latencyMs: rep?.latencyMs ?? null, usage: rep?.usage ?? null };
  if (!rep || !rep.ok || !rep.result) {
    return { ...base, ok: false, error: rep?.error || "scorer returned null (invalid output after retry)" };
  }
  const result = rep.result;
  const complete = Array.isArray(result.results) && result.results.length === caseObj.expected.length;
  return {
    ...base, ok: true,
    integrity: integrityIssues(caseObj, result),
    items: complete ? result.results.map(r => ({
      competencyLevel: r.competencyLevel,
      evidenceVerified: !!r.evidenceVerified,
      evidenceHallucinated: !!r.evidenceHallucinated,
      evidenceMsgIdx: r.evidenceMsgIdx ?? null,
      evidence: Array.isArray(r.evidence) ? r.evidence.slice(0, 3).map(q => String(q).slice(0, 160)) : [],
    })) : null,
    covered: result.covered, total: result.total, score: result.score, scoringVersion: result.scoringVersion,
    claimed: parseClaimedLevels(result.debugMeta?.rawEvaluatorOutput),
    raw: String(result.debugMeta?.rawEvaluatorOutput ?? "").slice(0, 6000),
  };
}

// Observations round-trip through the browser, so they are re-validated and normalised before use.
export function sanitizeObservation(caseObj, o) {
  const num = (x, d = 0) => (Number.isFinite(Number(x)) ? Number(x) : d);
  const str = (x, n) => String(x ?? "").slice(0, n);
  if (!o || typeof o !== "object" || o.ok !== true) {
    return { ok: false, error: str(o && o.error, 400) || "run did not complete", latencyMs: num(o && o.latencyMs, null), usage: null };
  }
  const n = caseObj.expected.length;
  const items = Array.isArray(o.items) && o.items.length === n ? o.items.map(it => ({
    competencyLevel: [0, 1, 2].includes(Number(it && it.competencyLevel)) ? Number(it.competencyLevel) : 0,
    evidenceVerified: !!(it && it.evidenceVerified),
    evidenceHallucinated: !!(it && it.evidenceHallucinated),
    evidenceMsgIdx: Number.isInteger(it && it.evidenceMsgIdx) ? it.evidenceMsgIdx : null,
    evidence: Array.isArray(it && it.evidence) ? it.evidence.slice(0, 3).map(q => str(q, 160)) : [],
  })) : null;
  const u = o.usage && typeof o.usage === "object" ? { calls: num(o.usage.calls), promptTokens: num(o.usage.promptTokens), completionTokens: num(o.usage.completionTokens) } : null;
  return {
    ok: true, items,
    integrity: Array.isArray(o.integrity) ? o.integrity.slice(0, 20).map(s => str(s, 200)) : [],
    covered: num(o.covered), total: num(o.total), score: num(o.score), scoringVersion: str(o.scoringVersion, 10),
    claimed: Array.isArray(o.claimed) ? o.claimed.slice(0, n).map(x => (Number.isFinite(Number(x)) ? Number(x) : null)) : null,
    raw: str(o.raw, 6000), usage: u, latencyMs: num(o.latencyMs, null),
  };
}

export function compareCase(caseObj, rep) { return compareObservation(caseObj, observeResult(caseObj, rep)); }

export function compareObservation(caseObj, obs) {
  const base = {
    caseId: caseObj.id, stationId: caseObj.stationId, lang: caseObj.lang, tags: caseObj.tags,
    expectedTotal: caseObj.expectedTotal, total: caseObj.total,
    latencyMs: obs?.latencyMs ?? null, usage: obs?.usage ?? null,
  };
  if (!obs || !obs.ok) {
    return { ...base, status: "ERROR", error: obs?.error || "no observation", items: [], counts: emptyCounts() };
  }
  const issues = obs.integrity ?? [];
  if (!obs.items) {
    return { ...base, status: "FAIL", integrity: issues, items: [], counts: emptyCounts(), actualTotal: obs.covered ?? null };
  }

  const claimed = obs.claimed;
  const ctx = { l1Specific: caseObj.l1Specific, relevant: caseObj.relevant, messages: caseObj.messages, claimed };
  const items = caseObj.expected.map((e, i) => classifyItem(e, obs.items[i], ctx));

  const counts = emptyCounts();
  for (const it of items) {
    counts.items++;
    counts.weight += it.weight;
    if (it.verdict === "match" || it.verdict === "accepted") { counts.agree++; counts.agreeWeight += it.weight; }
    if (it.verdict === "false_positive") counts.falsePositives++;
    if (it.verdict === "false_negative") counts.falseNegatives++;
    if (it.verdict === "review") { counts.review++; if (it.direction === "over") counts.reviewOver++; else counts.reviewUnder++; }
    if (it.kind === "unsupported_credit" && it.verdict !== "review") counts.unsupportedCredit++;
    if (it.actualLevel > 0) {
      counts.credited++;
      if (it.evidence.verified) counts.evidenceVerified++;
      if (it.evidence.crossItem) counts.crossItemEvidence++;
      if (it.evidence.unverifiedCredit) counts.unverifiedCredit++;
    }
    if (it.evidence.hallucinated) counts.hallucinated++;
  }

  const actualTotal = obs.covered;
  const [lo, hi] = expectedRange(caseObj);
  const scoreInRange = actualTotal >= lo - 1e-9 && actualTotal <= hi + 1e-9;

  let status = "PASS";
  if (counts.review > 0) status = "REVIEW";
  if (counts.falsePositives > 0 || counts.falseNegatives > 0 || issues.length > 0) status = "FAIL";
  // A score outside the allowed range with no flagged item can only mean a REVIEW-class deviation.
  if (status === "PASS" && !scoreInRange) status = "REVIEW";

  const evaluatorOutput = status === "PASS" ? undefined : obs.raw;
  return {
    ...base, status, items, counts, integrity: issues,
    actualTotal, actualPercent: obs.score, expectedPercent: Math.round((caseObj.expectedTotal / caseObj.total) * 100),
    expectedRange: [r2(lo), r2(hi)], scoreInRange, scoreDelta: r2(actualTotal - caseObj.expectedTotal),
    evaluatorOutput,
  };
}

function emptyCounts() {
  return { items: 0, weight: 0, agree: 0, agreeWeight: 0, falsePositives: 0, falseNegatives: 0, review: 0, reviewOver: 0, reviewUnder: 0,
    unsupportedCredit: 0, credited: 0, evidenceVerified: 0, crossItemEvidence: 0, unverifiedCredit: 0, hallucinated: 0 };
}

// ── All repetitions of one case ────────────────────────────────────────────────────────────────
export function aggregateCase(caseObj, observations) {
  const reps = observations;
  const perRep = observations.map(o => compareObservation(caseObj, o));
  const ok = perRep.filter(r => r.status !== "ERROR");
  const worst = perRep.reduce((w, r) => (SEVERITY[r.status] > SEVERITY[w] ? r.status : w), "PASS");

  // Consistency: does the same transcript receive the same level on every repetition?
  const unstableItems = [];
  if (ok.length > 1) {
    for (let i = 0; i < caseObj.expected.length; i++) {
      const levels = ok.map(r => r.items[i]?.actualLevel);
      if (new Set(levels).size > 1) unstableItems.push({ n: i + 1, question: caseObj.expected[i].question, levels });
    }
  }
  const totals = ok.map(r => r.actualTotal);
  const statuses = new Set(perRep.map(r => r.status));
  return {
    caseId: caseObj.id, stationId: caseObj.stationId, lang: caseObj.lang, tags: caseObj.tags, desc: caseObj.desc, pilot: caseObj.pilot,
    status: worst, reps: perRep, repCount: reps.length, okReps: ok.length,
    flaky: unstableItems.length > 0 || statuses.size > 1,
    unstableItems,
    totalSpread: totals.length > 1 ? r2(Math.max(...totals) - Math.min(...totals)) : 0,
    expectedTotal: caseObj.expectedTotal, total: caseObj.total,
    meanActualTotal: totals.length ? r2(totals.reduce((a, b) => a + b, 0) / totals.length) : null,
    messages: caseObj.messages,
  };
}

// ── Whole run ──────────────────────────────────────────────────────────────────────────────────
function tally(cases) {
  const t = { cases: cases.length, pass: 0, review: 0, fail: 0, error: 0, flaky: 0,
    items: 0, agree: 0, weight: 0, agreeWeight: 0, fp: 0, fn: 0, reviewItems: 0, unsupportedCredit: 0, deltaSum: 0, deltaN: 0 };
  for (const c of cases) {
    t[c.status.toLowerCase()]++;
    if (c.flaky) t.flaky++;
    for (const r of c.reps) {
      if (r.status === "ERROR") continue;
      t.items += r.counts.items; t.agree += r.counts.agree; t.weight += r.counts.weight; t.agreeWeight += r.counts.agreeWeight;
      t.fp += r.counts.falsePositives; t.fn += r.counts.falseNegatives; t.reviewItems += r.counts.review; t.unsupportedCredit += r.counts.unsupportedCredit;
      if (typeof r.scoreDelta === "number") { t.deltaSum += r.scoreDelta; t.deltaN++; }
    }
  }
  const scored = t.cases - t.error;
  return {
    ...t,
    passRate: scored ? r2(t.pass / scored) : null,
    itemAgreement: t.items ? r2(t.agree / t.items) : null,
    weightedAgreement: t.weight ? r2(t.agreeWeight / t.weight) : null,
    meanScoreDelta: t.deltaN ? r2(t.deltaSum / t.deltaN) : null,
  };
}

export function buildReport(run, lookup = getCase) {
  const cases = [];
  for (const entry of run.cases) {
    const caseObj = typeof entry.caseObj === "object" && entry.caseObj ? entry.caseObj : lookup(entry.caseId);
    if (!caseObj) continue;
    // `observations` come from the endpoint; `reps` (raw scorer results) are accepted for offline tests.
    const obs = entry.observations ?? entry.reps.map(r => observeResult(caseObj, r));
    cases.push(aggregateCase(caseObj, obs));
  }

  const overall = tally(cases);
  const byStation = {}, byLang = {}, byTag = {};
  for (const c of cases) {
    (byStation[c.stationId] ??= []).push(c);
    (byLang[c.lang] ??= []).push(c);
    for (const tag of c.tags) (byTag[tag] ??= []).push(c);
  }
  const mapT = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, tally(v)]));

  const evidence = { credited: 0, verified: 0, hallucinated: 0, crossItem: 0, unverifiedCredit: 0 };
  for (const c of cases) for (const r of c.reps) if (r.status !== "ERROR") {
    evidence.credited += r.counts.credited; evidence.verified += r.counts.evidenceVerified;
    evidence.hallucinated += r.counts.hallucinated; evidence.crossItem += r.counts.crossItemEvidence;
    evidence.unverifiedCredit += r.counts.unverifiedCredit;
  }

  const usage = { calls: 0, promptTokens: 0, completionTokens: 0 };
  for (const c of cases) for (const r of c.reps) if (r.usage) {
    usage.calls += r.usage.calls ?? 1; usage.promptTokens += r.usage.promptTokens ?? 0; usage.completionTokens += r.usage.completionTokens ?? 0;
  }
  usage.estimatedCostUsd = estimateCost(usage.promptTokens, usage.completionTokens);

  const regression = REGRESSION_TOPICS.map(t => ({ ...t, ...(byTag[t.tag] ? tally(byTag[t.tag]) : { cases: 0 }) }));

  const consistency = {
    repsPerCase: run.params?.reps ?? 1,
    flakyCases: cases.filter(c => c.flaky).map(c => ({ caseId: c.caseId, unstableItems: c.unstableItems, totalSpread: c.totalSpread })),
    maxTotalSpread: Math.max(0, ...cases.map(c => c.totalSpread)),
  };

  return {
    meta: {
      runId: run.runId, startedAt: run.startedAt, finishedAt: run.finishedAt, params: run.params, deployment: run.deployment,
      note: "Generated by the live scoring pipeline. No rubric, checklist, prompt or scoring-engine change has been made in response to these results.",
    },
    overall, byStation: mapT(byStation), byLang: mapT(byLang), regression, evidence, consistency, usage, cases,
    discrepancies: cases.filter(c => c.status === "FAIL" || c.status === "REVIEW" || c.status === "ERROR").map(c => c.caseId),
  };
}

export function estimateCost(promptTokens, completionTokens) {
  return Math.round(((promptTokens * PRICE_PER_M.input + completionTokens * PRICE_PER_M.output) / 1e6) * 10000) / 10000;
}

// ── Markdown rendering ─────────────────────────────────────────────────────────────────────────
const esc = s => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const pct = x => (x === null || x === undefined ? "—" : `${Math.round(x * 100)}%`);

export function renderMarkdown(report) {
  const o = report.overall, m = report.meta;
  const L = [];
  L.push(`# PsychAI Tutor — V2 Clinical Validation Report`);
  L.push("");
  L.push(`- Run: \`${m.runId}\` · started ${m.startedAt} · finished ${m.finishedAt ?? "—"}`);
  L.push(`- Deployment: ${esc(m.deployment?.vercelEnv)} · commit ${esc(m.deployment?.commit)} · branch ${esc(m.deployment?.branch)}`);
  L.push(`- Mode: ${esc(m.params?.mode)} · repetitions per case: ${m.params?.reps ?? 1} · cases: ${o.cases}`);
  L.push(`- ${m.note}`);
  L.push("");
  L.push(`## Overall`);
  L.push("");
  L.push(`| Metric | Value |`); L.push(`|---|---|`);
  L.push(`| Cases PASS / REVIEW / FAIL / ERROR | ${o.pass} / ${o.review} / ${o.fail} / ${o.error} |`);
  L.push(`| Case pass rate (excluding errors) | ${pct(o.passRate)} |`);
  L.push(`| Item agreement rate (expected = actual or accepted) | ${pct(o.itemAgreement)} |`);
  L.push(`| Weight-weighted agreement rate | ${pct(o.weightedAgreement)} |`);
  L.push(`| False positives (credit beyond expectation) | ${o.fp} (of which unsupported credit for an item expected 0: ${o.unsupportedCredit}) |`);
  L.push(`| False negatives (credit withheld) | ${o.fn} |`);
  L.push(`| Items awaiting clinical ruling (REVIEW) | ${o.reviewItems} |`);
  L.push(`| Mean score delta (actual − expected, points) | ${o.meanScoreDelta ?? "—"} |`);
  L.push(`| Flaky cases (levels differ between repetitions) | ${o.flaky} |`);
  L.push("");

  L.push(`## Station by station`);
  L.push("");
  L.push(`| Station | Cases | PASS | REVIEW | FAIL | ERROR | Item agreement | FP | FN |`); L.push(`|---|---|---|---|---|---|---|---|---|`);
  for (const [id, t] of Object.entries(report.byStation)) {
    L.push(`| ${id} | ${t.cases} | ${t.pass} | ${t.review} | ${t.fail} | ${t.error} | ${pct(t.itemAgreement)} | ${t.fp} | ${t.fn} |`);
  }
  L.push("");
  L.push(`## Language`);
  L.push("");
  L.push(`| Language | Cases | PASS | REVIEW | FAIL | ERROR | Item agreement |`); L.push(`|---|---|---|---|---|---|---|`);
  for (const [k, t] of Object.entries(report.byLang)) L.push(`| ${k} | ${t.cases} | ${t.pass} | ${t.review} | ${t.fail} | ${t.error} | ${pct(t.itemAgreement)} |`);
  L.push("");

  L.push(`## Regression topics`);
  L.push("");
  L.push(`| Topic | Cases | PASS | REVIEW | FAIL | ERROR |`); L.push(`|---|---|---|---|---|---|`);
  for (const t of report.regression) if (t.cases) L.push(`| ${esc(t.label)} | ${t.cases} | ${t.pass} | ${t.review} | ${t.fail} | ${t.error} |`);
  L.push("");

  const e = report.evidence;
  L.push(`## Evidence verification`);
  L.push("");
  L.push(`- Credited items: ${e.credited} · with verified evidence: ${e.verified} · credit without verified evidence: ${e.unverifiedCredit}`);
  L.push(`- Hallucinated evidence claims caught by the pipeline (overridden to level 0): ${e.hallucinated}`);
  L.push(`- Credits whose evidence quote came from a message meant for a different checklist item: ${e.crossItem}`);
  L.push("");

  const c = report.consistency;
  L.push(`## Scoring consistency`);
  L.push("");
  if (c.repsPerCase > 1) {
    L.push(`- ${c.repsPerCase} repetitions per case · flaky cases: ${c.flakyCases.length} · largest total-score spread: ${c.maxTotalSpread} points`);
    for (const f of c.flakyCases) L.push(`  - ${f.caseId}: ${f.unstableItems.map(u => `#${u.n} [${u.levels.join(",")}]`).join(" ") || "verdict differed"}`);
  } else L.push(`- Single repetition: consistency not measured. Re-run with 3 repetitions to measure it.`);
  L.push("");

  L.push(`## Usage`);
  L.push("");
  L.push(`- Scoring calls: ${report.usage.calls} · prompt tokens: ${report.usage.promptTokens} · completion tokens: ${report.usage.completionTokens} · estimated cost: $${report.usage.estimatedCostUsd}`);
  L.push("");

  const review = report.cases.filter(x => x.status === "REVIEW");
  const bad = report.cases.filter(x => x.status === "FAIL" || x.status === "ERROR");

  L.push(`## Discrepancies requiring your review`);
  L.push("");
  if (!bad.length && !review.length) L.push(`None. Every case matched its expectations.`);
  for (const group of [["FAIL / ERROR — contradicts an approved or derived expectation", bad], ["REVIEW — contested expectation or broad-question Level 1; clinical ruling needed", review]]) {
    if (!group[1].length) continue;
    L.push(`### ${group[0]}`);
    L.push("");
    for (const cs of group[1]) {
      L.push(`#### ${cs.caseId} — ${cs.status}${cs.flaky ? " (FLAKY)" : ""}`);
      L.push("");
      L.push(`${esc(cs.desc)}`);
      L.push("");
      const rep = cs.reps.find(r => r.status === cs.status) ?? cs.reps[0];
      if (rep.status === "ERROR") { L.push(`Error: ${esc(rep.error)}`); L.push(""); continue; }
      if (rep.integrity?.length) { L.push(`Pipeline integrity issues: ${rep.integrity.map(esc).join("; ")}`); L.push(""); }
      L.push(`Expected total ${rep.expectedTotal}/${rep.total} · actual ${rep.actualTotal}/${rep.total} (Δ ${rep.scoreDelta})`);
      L.push("");
      L.push(`| # | Item | W | Expected | Actual | Verdict | Status | Evidence | Basis |`); L.push(`|---|---|---|---|---|---|---|---|---|`);
      for (const it of rep.items.filter(i => i.verdict !== "match" && i.verdict !== "accepted")) {
        const ev = it.actualLevel > 0 ? `${it.evidence.verified ? "verified" : "UNVERIFIED"}${it.evidence.crossItem ? ", cross-item" : ""} msg ${it.evidence.msgIdx}` : "—";
        L.push(`| ${it.n} | ${esc(it.question.slice(0, 48))} | ${it.weight} | L${it.expectedLevel}${it.accept.length ? ` (also ${it.accept.map(a => "L" + a).join("/")})` : ""} | L${it.actualLevel} | ${it.verdict}${it.kind ? ` (${it.kind})` : ""} | ${it.expectationStatus} | ${ev} | ${esc(it.basis)} |`);
      }
      L.push("");
      L.push(`<details><summary>Transcript</summary>\n`);
      cs.messages.forEach((mm, i) => L.push(`${i}. **${mm.role === "user" ? "Student" : "Patient"}:** ${esc(mm.content)}  `));
      L.push(`\n</details>`);
      L.push("");
    }
  }

  L.push(`## All cases`);
  L.push("");
  L.push(`| Case | Lang | Status | Expected | Actual (mean) | Δ | Item agreement | FP | FN | Review |`); L.push(`|---|---|---|---|---|---|---|---|---|---|`);
  for (const cs of report.cases) {
    const r = cs.reps.find(x => x.status !== "ERROR");
    const ag = r ? `${r.counts.agree}/${r.counts.items}` : "—";
    L.push(`| ${cs.caseId} | ${cs.lang} | ${cs.status}${cs.flaky ? "*" : ""} | ${cs.expectedTotal}/${cs.total} | ${cs.meanActualTotal ?? "—"} | ${r ? r.scoreDelta : "—"} | ${ag} | ${r ? r.counts.falsePositives : "—"} | ${r ? r.counts.falseNegatives : "—"} | ${r ? r.counts.review : "—"} |`);
  }
  L.push("");
  L.push(`\\* flaky across repetitions`);
  L.push("");
  L.push(`---`);
  L.push(`Expectations are independent of the AI: each is derived from the approved rubric text or from your Round-2 rulings, tagged \`approved\`, \`derived\` or \`contested\`. A pass is evidence of agreement with those expectations on this corpus; it is not a substitute for supervised clinical review of new scenarios.`);
  return L.join("\n");
}
