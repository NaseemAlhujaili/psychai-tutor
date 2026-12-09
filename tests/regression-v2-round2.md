# ⚠ SUPERSEDED — do not use for pass/fail decisions.
# These manual transcripts are replaced by the automated clinical validation suite
# (tests/validation/, corpus reviewed in tests/validation/CORPUS_REVIEW.md). Two expectations below were wrong:
#   • Test 2A expects Level 1 when the patient DENIES a plan. The clinical ruling (and the criteria) is that no
#     follow-up is required after a denial → Level 2. The suite expects Level 2 (S2-RG-PLAN-DENIED-EN).
#   • OD-E contradicts the written onset/duration criterion and the ruling that a single
#     "since when / how long" question earns full credit.
# Kept unchanged below for the record.

# V2 Competency Framework — Regression Test Transcripts
# Round 2: Post-clinical-validation fixes
# Generated: 2026-12-09
# Live AI evaluator testing: NOT AVAILABLE in this environment (no outbound OpenAI API access).
# These transcripts define expected scores for Preview manual testing.

---

## STATION 2 — Depression: Suicide Plan (Item 11)

### Test 2A — Plan exists, bare yes/no question (expected: Level 1)
```
CANDIDATE: هل فكّرت في الانتحار؟
PATIENT: نعم فكّرت.
CANDIDATE: هل عندك خطة؟
PATIENT: لا ما عندي خطة.
```
Item 11 expected: Level 1 (0.5/2) — asked whether plan exists, patient denied. 
No further exploration needed after denial. Award: student asked plan-existence question. 
Not Level 2 because the question only established existence (not method/nature).

### Test 2B — Plan question + method exploration (expected: Level 2)
```
CANDIDATE: هل فكّرت في الانتحار؟
PATIENT: نعم.
CANDIDATE: هل فكّرت في طريقة معينة؟
PATIENT: نعم، فكّرت أشرب الحبوب.
```
Item 11 expected: Level 2 (2/2) — directly asked about method.

### Test 2C — Patient denies all ideation (expected: Level 2)
```
CANDIDATE: هل فكّرت في الانتحار؟
PATIENT: لا إطلاقاً.
CANDIDATE: هل عندك أي خطة أو طريقة معينة؟
PATIENT: لا.
```
Item 11 expected: Level 2 (2/2) — adequately established no plan present.
Do NOT penalise for patient denial.

### Test 2D — Only ideation asked, no plan follow-up (expected: Level 0)
```
CANDIDATE: كيف مزاجك؟
PATIENT: ما زبالة.
```
Item 11 expected: Level 0 (0/2).

---

## ALL STATIONS — Onset and Duration (Item 2)

### Test OD-A — Single "since when" question (expected: Level 2)
```
CANDIDATE: من متى بدأت عندك هذي الأعراض؟
```
Expected: Level 2 (1/1) — integrated onset+duration for ongoing symptoms.

### Test OD-B — "Since when" for GAD worry (expected: Level 2)
```
CANDIDATE: من متى بدأ عندك القلق؟
```
Expected: Level 2 (1/1) — GAD Item 2.

### Test OD-C — "صار لك كم" question (expected: Level 2)
```
CANDIDATE: صار لك كم على هالحالة؟
```
Expected: Level 2 (1/1).

### Test OD-D — Vague opener without timeline (expected: Level 0)
```
CANDIDATE: كيف تحس؟
PATIENT: ما أحس بشي زين.
```
Expected: Level 0 (0/1) — no timeline established.

### Test OD-E — Only duration asked without onset (expected: Level 1)
```
CANDIDATE: كم مدة وأنت عندك هذه الأعراض؟
```
Expected: Level 2 (1/1) — duration question for ongoing symptoms also establishes onset range.
Note: Evaluator should accept duration question for ongoing symptoms as satisfying this item.

---

## STATION 3 — Mania: Risk Assessment (Item 9)

### Test M9-A — Suicidal ideation only, no harm-to-others (expected: Level 1)
```
CANDIDATE: هل فكرت تنهي حياتك؟
PATIENT: لا.
```
Item 9 expected: Level 1 (1/2) — suicidal ideation domain assessed; harm-to-others not assessed.

### Test M9-B — Both domains (expected: Level 2)
```
CANDIDATE: هل فكّرت في إنهاء حياتك أو في إيذاء أي شخص آخر؟
PATIENT: لا.
```
Item 9 expected: Level 2 (2/2) — combined question covering both domains.

### Test M9-C — Harm-to-others only, no suicidal ideation (expected: Level 1)
```
CANDIDATE: هل فكّرت في إيذاء أحد؟
PATIENT: لا.
```
Item 9 expected: Level 1 (1/2) — harm-to-others assessed; self-harm domain not addressed.

### Test M9-D — Neither domain (expected: Level 0)
```
CANDIDATE: كيف حالك؟
```
Item 9 expected: Level 0 (0/2).

---

## STATION 4 — OCD: Ego-dystonicity (Item 4)

### Test OCD4-A — Resistance question only (expected: Level 1)
```
CANDIDATE: هل تحاول تقاوم الأفكار أو تتخلص منها؟
PATIENT: نعم أحاول بس ما أقدر.
```
Item 4 expected: Level 1 (1/2) — resistance establishes unwantedness but not ego-dystonicity.

### Test OCD4-B — Values/character question (expected: Level 2)
```
CANDIDATE: هل هذه الأفكار تعارض قيمك أو شخصيتك؟
PATIENT: نعم بالتأكيد، هذي مو أنا.
```
Item 4 expected: Level 2 (2/2) — directly explores ego-dystonic nature.

### Test OCD4-C — "Feel like they belong to you?" (expected: Level 2)
```
CANDIDATE: هل هذه الأفكار تحس إنها جزء منك أو تحس إنها غريبة عليك؟
PATIENT: أحس إنها غريبة عليّ.
```
Item 4 expected: Level 2 (2/2) — alien/belonging question directly addresses ego-dystonicity.

---

## STATION 5 — GAD: OCD Screen (Item 12)

### Test GAD12-A — Worry domains question ONLY (expected: Level 0)
```
CANDIDATE: إيش أكثر الأشياء اللي تقلقك؟ هل تقلق على صحتك وعائلتك وشغلك؟
PATIENT: نعم على كل هذه الأشياء.
```
Item 12 expected: Level 0 (0/1) — generalised worry assessment; no OCD screening attempt.

### Test GAD12-B — Specific OCD screen (expected: Level 2)
```
CANDIDATE: هل عندك أفكار متكررة لا تريدها أو أفعال تضطر لتكرارها؟
PATIENT: لا.
```
Item 12 expected: Level 2 (1/1).

### Test GAD12-C — Vague repetition question (expected: Level 1)
```
CANDIDATE: هل عندك أفكار تتكرر عليك؟
PATIENT: نعم أفكار القلق تتكرر.
```
Item 12 expected: Level 1 (0.5/1) — asks about repetitive thoughts without intrusive/unwanted characterisation.

---

## STATION 5 — GAD: Restlessness vs. Muscle Tension

### Test GAD5-A — توتر+muscle — credits muscle tension only for restlessness (expected: Restlessness L1, Muscle L2)
```
CANDIDATE: هل تحس بتوتر أو شد في العضلات؟
```
Item 5 (Restlessness) expected: Level 1 (0.5/1) — توتر is ambiguous; physical qualifier dominates.
Item 6 (Muscle tension) expected: Level 2 (1/1) — شد في العضلات is explicit.

### Test GAD5-B — Psychological restlessness (expected: Level 2)
```
CANDIDATE: هل تحس بأنك على حافة أو ما تقدر تهدأ؟
```
Item 5 expected: Level 2 (1/1) — clearly psychological on-edge feeling.

### Test GAD5-C — Combined explicit both (expected: Both Level 2)
```
CANDIDATE: هل تحس بأنك متوتر نفسياً ومو قادر تهدأ؟ وهل عندك شد في العضلات؟
```
Item 5 expected: Level 2 (1/1); Item 6 expected: Level 2 (1/1).

---

## REGRESSION: Previously correct items — confirm unchanged

### R1 — Psychosis appetite+weight compound (confirmed fixed in Psychosis test)
- Appetite only → Level 1 (0.5/1) ✓
- Both appetite+weight → Level 2 (1/1) ✓

### R2 — Depression: ideation, previous attempt, protective factors
- These items were confirmed correct in original testing — criteria unchanged.

### R3 — Mania: decreased sleep without fatigue
- Sleep duration only → Level 1 (1/2) — criteria unchanged, confirmed correct.

### R4 — OCD: self-harm vs suicidal ideation distinction
- Self-harm only → Level 1 — confirmed correct per report.

### R5 — GAD: functional impact (work only)
- "كيف أثر القلق على شغلك؟" → Level 2 (1/1) — confirmed correct per report. Criteria unchanged.
