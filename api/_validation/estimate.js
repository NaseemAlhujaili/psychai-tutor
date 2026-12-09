// Pre-run usage and cost estimate. Makes NO model call.
//
// The prompt size is exact: the pipeline is run with a capture-only transport so the real checklist
// enrichment + transcript are built, then the real getSystemPrompt() renders the real system prompt.
// Only the characters→tokens conversion and the completion length are estimated, so the result is
// reported as a range. The first pilot run reports MEASURED tokens per call so the full-run figure can
// be recalibrated before committing to it.

import { getSystemPrompt } from "../ai.js";
import { captureScoringMeta, LIMITS } from "./runner.js";
import { PRICE_PER_M, estimateCost } from "./compare.js";

// chars per token: Arabic-heavy text tokenises less efficiently than English.
const CHARS_PER_TOKEN = { low: 4.0, expected: 3.0, high: 2.4 };
// completion tokens per scoring call (≈ 16–19 items × structured JSON + evidence). 2 800 is the handler's cap.
const COMPLETION = { low: 1100, expected: 1800, high: 2800 };
// extra calls from the pipeline's single retry on invalid/truncated output
const RETRY_RATE = { low: 0, expected: 0.05, high: 0.15 };
// seconds per scoring call
const SECONDS = { low: 5, expected: 10, high: 25 };
const CONCURRENCY = LIMITS.MAX_PAIRS_PER_REQUEST;

export async function estimatePlan(caseObjs, reps) {
  let promptChars = 0;
  const perCase = [];
  for (const c of caseObjs) {
    const meta = await captureScoringMeta(c);
    const chars = meta ? getSystemPrompt("osce_score", meta).length + "Evaluate this transcript.".length : 0;
    promptChars += chars;
    perCase.push({ caseId: c.id, promptChars: chars });
  }
  const calls = caseObjs.length * reps;
  const avgPromptChars = caseObjs.length ? promptChars / caseObjs.length : 0;

  const scenario = k => {
    const effectiveCalls = Math.ceil(calls * (1 + RETRY_RATE[k]));
    const promptTokens = Math.round((avgPromptChars / CHARS_PER_TOKEN[k]) * effectiveCalls);
    const completionTokens = Math.round(COMPLETION[k] * effectiveCalls);
    return {
      calls: effectiveCalls, promptTokens, completionTokens,
      costUsd: estimateCost(promptTokens, completionTokens),
      minutes: Math.max(1, Math.round((effectiveCalls * SECONDS[k]) / CONCURRENCY / 60)),
    };
  };

  return {
    cases: caseObjs.length, reps, plannedCalls: calls,
    avgPromptChars: Math.round(avgPromptChars),
    low: scenario("low"), expected: scenario("expected"), high: scenario("high"),
    pricing: { ...PRICE_PER_M, unit: "USD per 1M tokens", source: "gpt-6-luna figures quoted in api/ai.js (approximate)" },
    notes: [
      "Prompt size is exact; characters→tokens and completion length are estimated, so treat the figures as a range.",
      "If the model bills hidden reasoning tokens as completion tokens, real completion usage could exceed the high estimate; the pilot run reports measured tokens so you can recalibrate.",
      "Scoring calls are not charged against any student allowance and no student records are created.",
    ],
  };
}
