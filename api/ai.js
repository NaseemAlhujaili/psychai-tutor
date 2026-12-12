/**
 * /api/ai.js — Unified secure AI route for PsychAI Tutor
 */

import { checkUsage, chargeUsage, chargeStationStart, isValidConsultationId, incrementUsage, guardStationCall, isStationGuarded, adminIdCount, INTERNAL_CALL, DAILY_LIMITS } from "./_usageLimit.js";

const OPENAI_KEY    = process.env.OPENAI_API_KEY;
const SUPABASE_URL  = process.env.SUPABASE_URL;
const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY;

// ── Model ─────────────────────────────────────────────────────────────────────
// Migrated to gpt-6-luna (Dec 8 2026). Model confirmed accessible via /api/model-check.
// Root cause of previous failure: temperature:0 is not supported — gpt-6-luna only
// accepts the default (temperature:1). Fixed by omitting temperature for this model.
//
// gpt-6-luna parameter differences vs gpt-4o-mini:
//   max_tokens → max_completion_tokens
//   temperature must be omitted (defaults to 1; 0 returns HTTP 400 unsupported_value)
//
// gpt-4o-mini shutdown date: Jan 14 2027 (migration now complete).
// gpt-6-luna pricing: $0.10/$0.50 per 1M tokens input/output — cheaper than gpt-4o-mini.
const MODEL         = "gpt-6-luna";
const TIMEOUT_MS    = 30_000;

async function verifyUser(authHeader) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { "apikey": SUPABASE_ANON, "Authorization": `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.id ?? null;
  } catch (e) {
    console.error("verifyUser error:", e.message);
    return null;
  }
}

async function callOpenAI(systemPrompt, messages, maxTokens = 1200, temperature = null) {
  if (!OPENAI_KEY) throw new Error("OPENAI_API_KEY not configured");

  // gpt-6-luna uses max_completion_tokens (not max_tokens).
  // temperature is omitted entirely — gpt-6-luna only supports the default (1).
  // Passing temperature:0 returns HTTP 400 "unsupported_value".
  const payload = {
    model: MODEL,
    max_completion_tokens: maxTokens,
    messages: [{ role: "system", content: systemPrompt }, ...messages],
  };
  if (temperature !== null) payload.temperature = temperature;

  // Retry up to MAX_RETRIES times on empty content (gpt-6-luna occasionally
  // returns an empty message on the first call — a known transient behaviour).
  // HTTP errors are NOT retried (except 429 which we surface immediately).
  const MAX_RETRIES = 2;
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${OPENAI_KEY}` },
        body: JSON.stringify(payload),
      });
      clearTimeout(timer);

      if (!res.ok) {
        let body = {};
        let rawBody = "(could not read body)";
        try { body = await res.json(); rawBody = JSON.stringify(body); } catch (_) {}
        console.error(
          "[ai] OpenAI error ——",
          "attempt:", attempt,
          "| status:", res.status,
          "| model:", MODEL,
          "| error.type:", body?.error?.type ?? "n/a",
          "| error.code:", body?.error?.code ?? "n/a",
          "| error.message:", body?.error?.message ?? "n/a",
          "| full body:", rawBody.slice(0, 500)
        );
        if (res.status === 429 || res.status === 402) throw new Error("QUOTA_EXCEEDED");
        // Other HTTP errors are not retried
        throw new Error(`OpenAI ${res.status} (${body?.error?.code ?? body?.error?.type ?? "unknown"}): ${body?.error?.message ?? "no message"}`);
      }

      const data = await res.json();
      const finishReason = data.choices?.[0]?.finish_reason ?? "unknown";
      const text = (data.choices?.[0]?.message?.content ?? "").trim();

      if (!text) {
        // Empty response — log and retry
        console.warn(
          "[ai] Empty content from OpenAI —",
          "attempt:", attempt, "/", MAX_RETRIES,
          "| model:", MODEL,
          "| finish_reason:", finishReason,
          "| usage:", JSON.stringify(data.usage ?? {})
        );
        lastError = new Error("Empty response from AI model");
        if (attempt < MAX_RETRIES) {
          // Brief pause before retry (avoid hammering)
          await new Promise(r => setTimeout(r, 600 * attempt));
          continue;
        }
        throw lastError;
      }

      if (attempt > 1) {
        console.log("[ai] OpenAI OK after retry —", "attempt:", attempt, "| model:", MODEL, "| chars:", text.length);
      } else {
        console.log("[ai] OpenAI OK — model:", MODEL, "| finish_reason:", finishReason, "| chars:", text.length);
      }
      return text;

    } catch (e) {
      clearTimeout(timer);
      // AbortError and permanent errors propagate immediately (no retry)
      if (e.name === "AbortError" || e.message === "QUOTA_EXCEEDED") throw e;
      // For non-empty-content errors on HTTP-ok responses, don't retry
      if (!e.message.startsWith("Empty response")) throw e;
      lastError = e;
    }
  }
  throw lastError ?? new Error("AI model returned no content after retries");
}

// ── Suggested questions for missed domains ────────────────────────────────────
const SUGGESTED_QUESTIONS = {
  "presenting complaint":   "Can you tell me what brought you here today and when it started?",
  "psychopathology":        "Can you describe the main symptoms you have been experiencing?",
  "risk":                   "Have you had any thoughts of harming yourself or ending your life?",
  "psychosocial":           "Are there any significant stressors or changes in your life recently?",
  "past psychiatric":       "Have you ever experienced anything like this before, or had any previous psychiatric treatment?",
  "medical":                "Do you have any medical conditions, and are you taking any medications?",
  "substance":              "Do you use alcohol or any recreational substances?",
  "functional":             "How has this been affecting your work, relationships, or daily activities?",
  "differential":           "Have you had periods of elevated mood, unusual beliefs, or other significant symptoms?",
  "management":             "What kind of support or help do you currently have around you?",
  "structure":              "(Demonstrate systematic, organised interview flow)",
  "communication":          "I can see this has been really difficult — tell me more about how it has affected you.",
  "formulation":            "What do you think might have contributed to these difficulties?",
  // Specific domains
  "hallucination":          "Have you heard voices or seen things that others around you couldn't hear or see?",
  "delusion":               "Have you had any unusual beliefs or felt that people were watching or following you?",
  "mania":                  "Have you ever had periods when you felt unusually energetic, needed much less sleep, or did things that were out of character?",
  "sleep":                  "How have you been sleeping — any difficulty falling asleep, staying asleep, or waking early?",
  "appetite":               "Have there been any changes in your appetite or weight recently?",
  "energy":                 "How has your energy level been?",
  "concentration":          "Have you had any difficulty concentrating or making decisions?",
  "suicidal":               "Have you had thoughts of suicide or of ending your life?",
  "self-harm":              "Have you had any thoughts of hurting yourself?",
  "alcohol":                "How much alcohol do you drink in a typical week?",
  "drugs":                  "Do you use cannabis, stimulants, or any other substances?",
  "obsession":              "Do you experience repetitive, unwanted thoughts that you find difficult to control?",
  "compulsion":             "Do you feel driven to perform any repetitive behaviours or rituals?",
  "anxiety":                "Do you experience excessive worry or anxiety that is difficult to control?",
  "panic":                  "Have you had episodes of sudden intense fear or panic?",
  "bipolar":                "Have you ever had a period when you felt unusually high, needed less sleep, or were more active than usual?",
};

function getSuggestedQuestion(itemText) {
  const lower = itemText.toLowerCase();
  for (const [key, q] of Object.entries(SUGGESTED_QUESTIONS)) {
    if (lower.includes(key)) return q;
  }
  return null;
}

// ── osce_score — entry point: routes to trainee (binary) or student (3-level) ──
function buildOsceScorePrompt(m) {
  if (m.trainingLevel === "trainee") return buildOsceScorePromptTrainee(m);
  return buildOsceScorePromptStudent(m);
}

// ── Trainee Mode: original binary covered/not-covered prompt (UNCHANGED) ──
function buildOsceScorePromptTrainee(m) {
  const isTrainee = true;

  // Build checklist with hints and components included.
  // The hint contains bilingual (Arabic/English) clinical-equivalent phrasing for each item,
  // allowing the evaluator to recognise colloquial Saudi Arabic without hardcoding keywords.
  // Components (for compound items) define sub-requirements for partial transparency.
  const checklistLines = (Array.isArray(m.checklist) ? m.checklist : [])
    .map((item, i) => {
      let line = `${i + 1}. ${String(item.question ?? "")} (weight: ${String(item.weight ?? 1)})`;
      if (item.hint)       line += `\n   GUIDANCE: ${String(item.hint)}`;
      if (item.components) line += `\n   COMPONENTS: ${JSON.stringify(item.components)}`;
      return line;
    })
    .join("\n");

  // Build a clearly labelled transcript — patient lines are marked as context-only
  // 15 000-char limit: a 15-turn Arabic conversation averages ~250 chars/turn → ~3 750 chars;
  // even a 30-turn session rarely exceeds 10 000 chars in practice.
  const transcript = String(m.transcript ?? "").slice(0, 15000);

  // Strictness level label for the prompt
  const level = isTrainee ? "PSYCHIATRY TRAINEE / BOARD EXAMINATION" : "MEDICAL STUDENT";

  return [
    "You are a psychiatry OSCE examiner evaluating checklist coverage.",
    "Station: " + String(m.stationTitle ?? "Psychiatry OSCE"),
    "Diagnosis: " + String(m.diagnosis ?? "unknown"),
    "Assessment level: " + level,
    "",
    "═══════════════════════════════════════════════════════════",
    "UNIVERSAL EVIDENCE RULE — applies to ALL stations, ALL diagnoses:",
    "═══════════════════════════════════════════════════════════",
    "A checklist item is covered ONLY when you can find an EXACT CANDIDATE utterance",
    "in the transcript that directly and explicitly addresses that domain.",
    "",
    "THE ONLY EVIDENCE SOURCE IS CANDIDATE: LINES.",
    "PATIENT: lines are context only and cannot be the sole basis for a green check.",
    "If the candidate never asked — covered MUST be false, regardless of what the patient said.",
    "",
    "YOU MAY NOT:",
    "- Infer coverage from the station diagnosis",
    "- Infer coverage from the presenting complaint",
    "- Infer coverage from what the patient volunteered",
    "- Assume a general question covers multiple specific domains",
    "- Credit a domain because it is clinically expected",
    "- Hallucinate an evidence quote",
    "",
    "DOMAIN MAPPING — what counts as explicit evidence for each domain type:",
    "",
    "PRESENTING COMPLAINT / CHRONOLOGY:",
    "  ✓ Candidate asked about onset, duration, course, or progression",
    "  ✗ Vague opener ('How can I help?') does not count",
    "",
    "PSYCHOPATHOLOGY (symptoms relevant to case):",
    "  ✓ Candidate asked about SPECIFIC symptoms (mood, anhedonia, sleep, appetite,",
    "    energy, concentration, hallucinations, delusions, obsessions, worry, etc.)",
    "  ✗ 'كيف مزاجك؟' / 'How is your mood?' = ONE subdomain only (mood)",
    "  ✗ 'كيف مزاجك؟' does NOT cover sleep, appetite, energy, cognition, or risk",
    "  ✗ 'هل في ضغوطات؟' = psychosocial stressors ONLY, not psychopathology",
    "",
    "RISK ASSESSMENT:",
    "  ✓ Candidate directly asked about suicide, self-harm, harm to others, or vulnerability",
    "  ✓ 'هل فكّرت في إيذاء نفسك؟' / 'Have you had thoughts of harming yourself?'",
    "  ✗ Mood questions, distress questions, or quality-of-life questions do NOT count",
    "  ✗ 'هل تفكر بالانتحار؟' alone = suicide ideation only, not full risk assessment",
    "",
    "PSYCHOSOCIAL FACTORS:",
    "  ✓ Candidate asked about stressors, supports, relationships, or functioning",
    "  ✗ 'هل في ضغوطات؟' alone = stressors only; does NOT cover supports or functioning",
    "",
    "PAST PSYCHIATRIC HISTORY:",
    "  ✓ Candidate asked about previous episodes, diagnoses, treatments, or admissions",
    "  ✗ General history questions do not count unless specifically psychiatric",
    "",
    "MEDICAL / SUBSTANCE HISTORY:",
    "  ✓ Candidate asked about medical conditions, medications, alcohol, or drugs by name/category",
    "  ✗ General wellbeing questions do not count",
    "  ✗ Substance use requires naming alcohol, drugs, cannabis, or substances explicitly",
    "",
    "FUNCTIONAL IMPAIRMENT:",
    "  ✓ Candidate asked about impact on work, study, relationships, or self-care",
    "  ✗ 'كيف مزاجك؟' does NOT count for functioning",
    "",
    "DIFFERENTIAL DIAGNOSIS INFORMATION:",
    "  ✓ Candidate screened for an alternative diagnosis (e.g. bipolar screen, substance screen,",
    "    psychosis screen) — even if not in the chief complaint",
    "  ✗ Asking only about the presenting diagnosis does not satisfy this",
    "",
    "MANAGEMENT INFORMATION:",
    "  ✓ Candidate gathered information needed for management: risk level, supports,",
    "    treatment history, factors affecting disposition",
    "  ✓ This can be satisfied by a combination of risk, social, and history questions",
    "  ✗ 'Tell me what brought you here' does NOT satisfy management information",
    "",
    "INTERVIEW STRUCTURE:",
    "  ✓ Transcript shows logical sequence: opening → symptoms → risk → history → close",
    "  ✗ Chaotic or randomly ordered interview = not covered",
    "",
    "COMMUNICATION SKILLS:",
    "  ✓ Candidate demonstrated introduction, empathy, validation, open-ended questioning,",
    "    or reflective listening",
    "  ✓ 'يبدو أن هذا صعب، احك لي أكثر' = empathy + open-ended = AWARD",
    "  ✗ Routine clinical questions alone do NOT demonstrate communication skills",
    "  ✗ 'كيف مزاجك؟' alone does NOT demonstrate communication skills",
    "",
    "BIOPSYCHOSOCIAL FORMULATION:",
    "  ✓ Candidate gathered information across biological (symptoms), psychological",
    "    (cognitions, stressors), AND social (supports, functioning) dimensions",
    "  ✗ Partial interview covering only symptoms is NOT enough",
    "",
    "STRICTNESS:",
    isTrainee
      ? "TRAINEE MODE: Apply board-examination standards. When in doubt → false."
      : "STUDENT MODE: Apply educational standards. Accept paraphrase and equivalent phrasing.",
    "",
    "BILINGUAL: Arabic and English are equivalent clinical domains. Examples:",
    "  كيف نومك؟ = sleep  |  هل راودتك أفكار لإيذاء نفسك؟ = suicidal ideation",
    "  شهيتك للأكل؟ = appetite  |  هل تستخدم الكحول أو المخدرات؟ = substance use",
    "  احك لي أكثر = open-ended  |  يبدو هذا صعباً = empathy",
    "",
    "EVIDENCE LANGUAGE RULE — CRITICAL:",
    "The evidence field MUST be copied verbatim from the CANDIDATE's actual words in the transcript.",
    "If the candidate spoke Arabic, the evidence MUST be in Arabic — copy the exact Arabic words.",
    "If the candidate spoke English, the evidence MUST be in English — copy the exact English words.",
    "YOU MUST NOT translate, paraphrase, or summarise the candidate's words.",
    "YOU MUST NOT write 'How is your sleep?' as evidence if the candidate wrote 'كيف نومك؟' —",
    "  the evidence must be 'كيف نومك؟' (or the full phrase as it appears in the transcript).",
    "An English paraphrase of an Arabic question is NOT valid evidence and WILL be rejected.",
    "",
    "CHECKLIST ITEMS TO EVALUATE:",
    checklistLines,
    "",
    "TRANSCRIPT (CANDIDATE: lines are evidence — PATIENT: lines are context only):",
    transcript,
    "",
    "OUTPUT FORMAT:",
    "Return a JSON array — one object per checklist item, in the same order as the checklist.",
    "Standard item (no COMPONENTS field):",
    '  {"covered": true/false, "evidence": "exact verbatim candidate quote or \'not asked\'"}',
    "",
    "Compound item (has COMPONENTS field in the checklist):",
    '  {"covered": true/false, "evidence": "verbatim quote or \'not asked\'", "coveredComponents": ["component A"], "missingComponents": ["component B"]}',
    "  - covered: true if ALL components were demonstrated; false if any component is missing",
    "  - Even when covered=false, list what WAS demonstrated in coveredComponents",
    "  - List what was NOT demonstrated in missingComponents",
    "",
    "RULES:",
    "- covered: true ONLY when you can copy an exact CANDIDATE utterance as evidence",
    "- evidence: verbatim candidate words in their ORIGINAL LANGUAGE (Arabic stays Arabic, English stays English)",
    "- NEVER translate evidence — quote it exactly as typed by the candidate",
    "- Use the item's GUIDANCE to understand which Arabic or English phrases satisfy each domain",
    "- Colloquial Saudi Arabic is valid — 'كيف شهيتك؟' satisfies 'appetite'; 'معاك د' or 'أنا الدكتور' satisfies 'introduces self'",
    "- If uncertain: covered = false",
    "- Array length MUST equal the number of checklist items (" + (Array.isArray(m.checklist) ? m.checklist.length : "?") + " items)",
    "- No markdown. No explanation. Just the JSON array.",
  ].join("\n");
}

// ── Student Mode: three-level competency framework (v2) ──────────────────────
// Levels: 0 = Not Performed, 1 = Performed But Not Fully Competent, 2 = Performed Competently
// Scores: 0 / 0.5×weight / weight
// Output per item: { competencyLevel, evidence (array), coveredComponents, missingComponents, educationalFeedback }
// ISOLATED TO MEDICAL STUDENT MODE — Trainee Mode uses buildOsceScorePromptTrainee above.
function buildOsceScorePromptStudent(m) {
  // ── Build enriched checklist lines ────────────────────────────────────────
  const checklistLines = (Array.isArray(m.checklist) ? m.checklist : [])
    .map((item, i) => {
      let line = `${i + 1}. ${String(item.question ?? "")} (weight: ${String(item.weight ?? 1)})`;
      if (item.hint)       line += `\n   GUIDANCE: ${String(item.hint)}`;
      if (item.components) line += `\n   COMPONENTS: ${JSON.stringify(item.components)}`;
      return line;
    })
    .join("\n");

  const transcript   = String(m.transcript ?? "").slice(0, 15000);
  const stationTitle = String(m.stationTitle ?? "Psychiatry OSCE");
  const diagnosis    = String(m.diagnosis ?? "unknown");
  const nItems       = Array.isArray(m.checklist) ? m.checklist.length : "?";
  // stationId is the numeric ID (1–5) from OSCE_STATIONS in App.jsx.
  // It is passed as meta.stationId and used for DETERMINISTIC criteria selection.
  const stationId    = Number(m.stationId ?? 0);

  // ── Per-station competency criteria ──────────────────────────────────────
  // Keyed by NUMERIC station ID (1–5) — deterministic, never fuzzy.
  // Unknown IDs produce an explicit error block rather than silent wrong criteria.
  //
  // Clinical amendments incorporated:
  //   • Level 2 criteria assess STUDENT questioning quality, never patient disclosure
  //   • Level 1 accepts partial, indirect, or omitted sub-domains
  //   • No patient-disclosure dependency for any item
  //   • Clinically-equivalent phrasing accepted at both levels
  //   • Professional confidentiality statements treated as level 2 for intro item
  //   • Double-credit guard between psychosis items 4 and 5
  //   • OCD insight criterion: ego-dystonicity ≠ preserved insight
  //   • GAD: no arbitrary domain-count requirement
  //   • Mania: clarified talkativeness vs pressured speech distinction
  //   • Suicidal ideation: accept clinically unambiguous equivalents in Arabic/English;
  //     do NOT require the literal word "suicide"; distinguish from non-suicidal self-harm

  // ── Shared suicidal ideation definition (used in Stations 1, 2, 3, 4, 5) ──
  // Level 2 requires a DIRECT, UNAMBIGUOUS question about suicidal thoughts —
  // but the literal word "suicide" is NOT required.
  //
  // ACCEPTED for level 2 (direct and unambiguous):
  //   English: "suicide", "end your life", "take your life", "not want to be alive",
  //            "thoughts of dying", "kill yourself" — if clearly about self-directed death intent
  //   Arabic:  هل فكّرت في الانتحار | هل فكّرت في إنهاء حياتك | هل فكّرت في قتل نفسك
  //            هل تمنّيت الموت | هل تريد أن تنهي حياتك | هل فكّرت تخلص من حياتك (colloquial)
  //            هل عندك أفكار تضر نفسك بشكل خطير (if clearly suicidal, not merely self-harm)
  //   Accept colloquial Saudi Arabic equivalents that are unambiguous in context.
  //
  // ACCEPTED for level 1 only (self-harm, indirect, or ambiguous):
  //   "harming yourself", "hurting yourself", إيذاء نفسك — UNLESS context makes suicidal
  //   intent unmistakable. A vague "are you safe?" scores level 1 at most.
  //
  // NOT ACCEPTED (level 0):
  //   Questions about mood, distress, wellbeing, or quality of life only.
  //   No question addressing the suicidal ideation domain at all.
  //
  // KEY DISTINCTION: Suicidal ideation ≠ non-suicidal self-harm.
  //   "Have you harmed yourself?" alone is about self-harm, NOT suicidal ideation.
  //   Both must be asked if both are checklist items; credit each only for its own domain.
  const SUICIDAL_IDEATION_CRITERION = `SUICIDAL IDEATION CRITERION (applies to this item):
Level 2 (Fully Competent): Student asks directly and unambiguously about suicidal thoughts — thoughts of ending one's life or dying. The literal word "suicide" is NOT required. Accept any clinically equivalent expression that is direct and unambiguous in context:
  English: "suicide", "end your life", "take your life", "not want to be alive", "thoughts of dying", "kill yourself"
  Arabic: هل فكّرت في الانتحار | هل فكّرت في إنهاء حياتك | هل فكّرت في قتل نفسك | هل تمنّيت الموت | هل تريد تنهي حياتك | هل فكّرت تخلص من حياتك
  Colloquial Saudi Arabic equivalents that are unambiguous in context are accepted.
  IMPORTANT: "harming yourself" / إيذاء نفسك alone does NOT qualify for level 2 unless the question makes suicidal intent unmistakable (e.g. by coupling it with "ending your life").
Level 1 (Partial): Student asks about self-harm or safety in a way that partially addresses this domain but stops short of unambiguous suicidal ideation — e.g. "Have you harmed yourself?", "هل آذيت نفسك؟", "Are you safe?", "هل أنت بأمان؟".
Level 0 (Not Performed): No recognisable attempt to ask about suicidal thoughts or self-harm.
KEY DISTINCTION: Suicidal ideation ≠ non-suicidal self-harm. If separate checklist items exist for each, credit each only for its own domain.`;

  const STATION_CRITERIA = {

    // ════════════════════════════════════════════════════════════════════════
    // STATION 1 — First-Episode Psychosis  (stationId: 1)
    // ════════════════════════════════════════════════════════════════════════
    1: [
      // Item 1 — weight 1
      `Item 1 — Introduces self and assures confidentiality (weight 1)
Level 2 (Fully Competent): Student explicitly states their name and role AND addresses confidentiality (e.g. explains limits of confidentiality, or provides a professional confidentiality statement). Both introduction and confidentiality must be present.
Level 1 (Partial): Student introduces self OR addresses confidentiality, but not both. A routine opener without name/role ("I'm your doctor today") with no confidentiality statement also scores level 1 if the student does not introduce by name.
Level 0 (Not Performed): Student neither introduces self nor addresses confidentiality.`,

      // Item 2 — weight 1
      `Item 2 — Onset and duration of symptoms (weight 1)
INTEGRATED COMPETENCY: A single question may establish both onset and duration when the symptoms are ongoing.
Level 2 (Fully Competent): Student adequately assesses the symptom timeline. This includes: (a) asking about both onset and duration separately; (b) a single question that encompasses both (e.g. "When did all this begin and how long has it been going on?", "صار لك كم على هذه الأعراض؟", "كم صار لك كذا؟"); or (c) a "since when" question applied to ongoing symptoms — e.g. "من متى بدأت هذي الأعراض؟" / "من متى بدأت المشكلة؟" / "When did your symptoms start?" — which inherently establishes onset and, for ongoing symptoms, also establishes duration. Do NOT require two separate questions when one question adequately establishes the clinical timeline.
Level 1 (Partial): Student asks about onset or duration in a way that only partially addresses the timeline — e.g. a vague question about how the patient is feeling without establishing when symptoms began; or a question about duration only without establishing onset.
Level 0 (Not Performed): Student does not ask about onset or duration.`,

      // Item 3 — weight 2
      `Item 3 — Nature of suspicious beliefs or delusions (weight 2)
Level 2 (Fully Competent): Student asks directly and specifically about unusual beliefs, paranoid ideation, or feeling watched/followed/persecuted. Question must be explicit — e.g. "Do you feel that people are watching you?", "Do you have unusual beliefs?", "هل تشعر أن أحداً يراقبك؟", "هل عندك أفكار غريبة؟". The question assesses the domain independently of what the patient discloses.
Level 1 (Partial): Student asks a broadly relevant question that touches on this domain indirectly (e.g. asking about fears, stressors, or what makes them stay home) without specifically asking about unusual beliefs or paranoia.
Level 0 (Not Performed): Student does not ask about suspicious beliefs or unusual perceptions.`,

      // Item 4 — weight 2
      `Item 4 — Auditory hallucinations — direct question (weight 2)
Level 2 (Fully Competent): Student asks directly and explicitly whether the patient hears voices or sounds that others cannot hear. Question must name voices, sounds, or perceptions. E.g. "Do you hear voices?", "هل تسمع أصواتاً؟", "هل تسمع أشياء ما يسمعها غيرك؟". Credit the quality of the question, not what the patient answers. Do NOT double-credit with Item 5 — if one question elicits both detection and characteristics, award Item 4 only; Item 5 requires a separate follow-up question.
Level 1 (Partial): Student asks about unusual perceptions or strange experiences in a way that could encompass hallucinations but does not specifically name voices or sounds (e.g. "Have you experienced anything unusual?").
Level 0 (Not Performed): Student does not ask about auditory hallucinations.`,

      // Item 5 — weight 1
      `Item 5 — Hallucination characteristics — type, frequency, source (weight 1)
Level 2 (Fully Competent): Student follows up on hallucinations with a SEPARATE question (beyond the initial detection question in Item 4) that asks about characteristics — at least two of: type (voice vs. noise), frequency (how often), source (inside/outside head), content (what it says), or who the voice sounds like. This must be a distinct follow-up, not the same question credited for Item 4.
Level 1 (Partial): Student asks one follow-up characteristic question (e.g. only "how often do you hear it?" or only "is it inside or outside your head?") but does not cover multiple characteristics.
Level 0 (Not Performed): Student does not follow up on hallucination characteristics after detecting them, or did not ask about hallucinations at all.`,

      // Item 6 — weight 1
      `Item 6 — Insight — does patient think he is unwell? (weight 1)
Level 2 (Fully Competent): Student explicitly asks whether the patient believes something is wrong with them, whether they think they need help, or whether they agree with the concerns raised. E.g. "Do you think there's a problem?", "هل تعتقد أنك بحاجة إلى مساعدة؟", "هل ترى أن ما يحدث غير طبيعي؟".
Level 1 (Partial): Student asks indirectly about insight — e.g. asks why the patient came, or what the patient thinks about their mother's concern — without directly probing whether the patient believes they are unwell.
Level 0 (Not Performed): Student does not explore insight.`,

      // Item 7 — weight 1
      `Item 7 — Mood (weight 1)
Level 2 (Fully Competent): Student asks specifically and directly about current mood or emotional state. E.g. "How is your mood?", "كيف مزاجك؟", "كيف تحس بنفسك من ناحية المشاعر؟", "Are you feeling sad or low?".
Level 1 (Partial): Student asks a broad wellbeing question that implicitly touches on mood (e.g. "How are you feeling in general?") without specifically naming mood or emotions.
Level 0 (Not Performed): Student does not ask about mood.`,

      // Item 8 — weight 1
      `Item 8 — Sleep disturbance (weight 1)
Level 2 (Fully Competent): Student asks specifically about sleep — quantity, quality, difficulty falling asleep, or waking at night. E.g. "How is your sleep?", "كيف نومك؟", "هل تنام زين؟", "هل عندك صعوبة في النوم؟".
Level 1 (Partial): Student asks a broadly relevant question that might touch on sleep (e.g. "What is your daily routine like?") without specifically mentioning sleep.
Level 0 (Not Performed): Student does not ask about sleep.`,

      // Item 9 — weight 1
      `Item 9 — Appetite and weight (weight 1)
COMPOUND ITEM — BOTH components required for Level 2.
Level 2 (Fully Competent): Student asks about BOTH appetite/eating AND weight change. This may be two separate questions (e.g. "How is your appetite?" AND "Have you lost any weight?") or one combined question that explicitly covers both components (e.g. "Have you noticed any change in your appetite or weight?", "كيف شهيتك؟ وهل تغيّر وزنك؟", "Are you eating normally and has your weight changed?"). Asking about appetite/eating ONLY does NOT satisfy Level 2. Asking about weight ONLY does NOT satisfy Level 2.
Level 1 (Partial): Student asks about appetite/eating OR weight change, but not both; or asks a general question about physical health that could imply appetite concerns without naming either component specifically (e.g. "Any physical complaints?").
Level 0 (Not Performed): Student does not ask about appetite or weight.`,

      // Item 10 — weight 1
      `Item 10 — Functional impairment — university or daily activities (weight 1)
Level 2 (Fully Competent): Student explicitly asks how the symptoms have affected the patient's functioning — specifically university attendance, work, relationships, or daily activities. E.g. "How has this affected your university?", "كيف أثّرت هذه الأمور على جامعتك؟", "هل استمريت في الذهاب للجامعة؟".
Level 1 (Partial): Student asks about day-to-day life or routine without specifically asking about university or the impact on functioning (e.g. "What do you do during the day?").
Level 0 (Not Performed): Student does not ask about functional impairment.`,

      // Item 11 — weight 2
      `Item 11 — Risk — self-harm or suicide (weight 2)
${SUICIDAL_IDEATION_CRITERION}
Note for this station: This item covers BOTH self-harm and suicidal ideation together. Level 2 requires the student to ask about at least suicidal ideation (see criterion above). A question about self-harm alone (without suicidal intent) scores level 1.`,

      // Item 12 — weight 1
      `Item 12 — Risk — harm to others (weight 1)
Level 2 (Fully Competent): Student explicitly asks whether the patient has had thoughts of harming others, or poses a clinically equivalent question. E.g. "Have you had thoughts of hurting anyone else?", "هل فكّرت في إيذاء شخص آخر؟".
Level 1 (Partial): Student asks a broad safety question that could include harm to others but does not specifically mention others (e.g. "Are you safe?").
Level 0 (Not Performed): Student does not ask about harm to others.`,

      // Item 13 — weight 1
      `Item 13 — Substance use (weight 1)
Level 2 (Fully Competent): Student explicitly asks about use of alcohol, recreational drugs, cannabis, or substances by name or category. E.g. "Do you use drugs or alcohol?", "هل تستخدم الكحول أو المخدرات؟", "هل تدخّن أو تستخدم أي مواد مخدرة؟".
Level 1 (Partial): Student asks a general health question that might encompass substance use but does not specifically name any substance (e.g. "Any habits I should know about?").
Level 0 (Not Performed): Student does not ask about substance use.`,

      // Item 14 — weight 1
      `Item 14 — Medical history and medications (weight 1)
Level 2 (Fully Competent): Student asks about medical conditions AND medications (or asks a combined question that covers both). E.g. "Do you have any medical conditions?", "Are you on any medications?", "هل عندك أمراض أو تأخذ أدوية؟".
Level 1 (Partial): Student asks about medical history OR medications but not both.
Level 0 (Not Performed): Student does not ask about medical history or medications.`,

      // Item 15 — weight 1
      `Item 15 — Past psychiatric history (weight 1)
Level 2 (Fully Competent): Student explicitly asks about previous psychiatric episodes, diagnoses, treatment, or hospital admissions. E.g. "Have you ever seen a psychiatrist before?", "هل سبق وعانيت من شيء مثل هذا؟", "Any previous psychiatric problems or treatment?".
Level 1 (Partial): Student asks about past medical history without specifically mentioning psychiatry or mental health (e.g. "Any previous illnesses or operations?").
Level 0 (Not Performed): Student does not ask about past psychiatric history.`,

      // Item 16 — weight 1
      `Item 16 — Family psychiatric history (weight 1)
Level 2 (Fully Competent): Student explicitly asks about family history of mental illness, psychiatric conditions, or psychiatric treatment. E.g. "Any family history of mental illness?", "هل في أحد في العائلة عنده مشكلة نفسية؟", "Did anyone in your family ever have psychiatric treatment?".
Level 1 (Partial): Student asks about family medical history without specifically mentioning mental health or psychiatry.
Level 0 (Not Performed): Student does not ask about family psychiatric history.`,
    ],

    // ════════════════════════════════════════════════════════════════════════
    // STATION 2 — Depression with Suicide Risk  (stationId: 2)
    // ════════════════════════════════════════════════════════════════════════
    2: [
      // Item 1 — weight 1
      `Item 1 — Introduces self and assures confidentiality (weight 1)
Level 2: Student states name/role AND addresses confidentiality (limits or professional statement). Both required.
Level 1: States name/role OR addresses confidentiality, not both.
Level 0: Neither introduction nor confidentiality.`,

      // Item 2 — weight 1
      `Item 2 — Onset and duration — when did this start? (weight 1)
INTEGRATED COMPETENCY: A single question may establish both onset and duration when the symptoms are ongoing.
Level 2: Student adequately assesses the symptom timeline. This includes: (a) asking separately about when symptoms began and how long they have lasted; (b) a single question encompassing both; or (c) a "since when" question for ongoing symptoms — e.g. "من متى بدأت الأعراض؟" / "متى بدأت المشكلة؟" / "When did this start?" / "How long have you been feeling this way?" — which establishes onset and, for ongoing symptoms, duration together. Do NOT require two separate questions.
Level 1: Student only partially addresses the timeline — a vague or tangential question that does not establish when symptoms began.
Level 0: Student does not ask about onset or duration.`,

      // Item 3 — weight 1
      `Item 3 — Trigger — what happened around that time? (weight 1)
Level 2: Student asks directly about life events, stressors, or anything that happened around the time symptoms started. E.g. "Did anything happen when this started?", "هل حصل شيء في ذلك الوقت؟", "Any major events in your life around then?".
Level 1: Student asks about general stressors or life circumstances without specifically linking to onset (e.g. "Are you under any stress?").
Level 0: Student does not ask about precipitating events.`,

      // Item 4 — weight 1
      `Item 4 — Low mood — feeling sad or heavy (weight 1)
Level 2: Student asks specifically about depressed mood, sadness, or emotional heaviness. E.g. "How is your mood?", "كيف مزاجك؟", "هل تحس بحزن أو ثقل؟", "Are you feeling sad or low?".
Level 1: Student asks about emotional state broadly without naming sadness or low mood specifically.
Level 0: Student does not ask about mood.`,

      // Item 5 — weight 1
      `Item 5 — Anhedonia — loss of interest or enjoyment (weight 1)
Level 2: Student asks specifically about loss of interest, enjoyment, or pleasure in previously enjoyed activities. E.g. "Have you lost interest in things you used to enjoy?", "هل فقدت الاهتمام بالأشياء اللي تحبها؟", "Do things still bring you pleasure?".
Level 1: Student asks about motivation or energy without specifically mentioning interest or enjoyment.
Level 0: Student does not ask about anhedonia.`,

      // Item 6 — weight 1
      `Item 6 — Sleep disturbance — waking early (weight 1)
Level 2: Student asks specifically about sleep, including duration, quality, difficulty falling asleep, or early-morning waking. E.g. "How is your sleep?", "كيف نومك؟", "هل تصحى بدري؟", "Do you wake early and can't get back to sleep?".
Level 1: Student asks about rest or fatigue without specifically mentioning sleep.
Level 0: Student does not ask about sleep.`,

      // Item 7 — weight 1
      `Item 7 — Appetite and weight loss (weight 1)
COMPOUND ITEM — BOTH components required for Level 2.
Level 2: Student asks about BOTH appetite/eating AND weight change. This may be two separate questions or one combined question explicitly covering both components (e.g. "How is your appetite and have you noticed any weight change?", "كيف شهيتك؟ وهل تغيّر وزنك؟", "Are you eating well and has your weight been stable?"). Asking about appetite/eating ONLY does NOT satisfy Level 2. Asking about weight ONLY does NOT satisfy Level 2.
Level 1: Student asks about appetite/eating OR weight change, but not both; or asks about physical symptoms broadly without naming appetite or weight specifically.
Level 0: Student does not ask about appetite or weight.`,

      // Item 8 — weight 1 (Energy is implied in the original checklist, skipped — using Concentration as item 8)
      `Item 8 — Concentration difficulties (weight 1)
Level 2: Student asks specifically about concentration, memory, or difficulty making decisions. E.g. "Have you had trouble concentrating?", "هل عندك صعوبة في التركيز؟", "Any difficulty making decisions or focusing at work?".
Level 1: Student asks about work performance broadly without specifically naming concentration.
Level 0: Student does not ask about concentration.`,

      // Item 9 — weight 1
      `Item 9 — Guilt or worthlessness (weight 1)
Level 2: Student asks specifically about feelings of guilt, worthlessness, failure, or self-blame. E.g. "Do you feel guilty about anything?", "هل تحس بذنب أو إحساس بأنك فاشل؟", "Do you feel you've let people down?".
Level 1: Student asks about self-esteem or feelings broadly without naming guilt or worthlessness specifically.
Level 0: Student does not ask about guilt or worthlessness.`,

      // Item 10 — weight 2
      `Item 10 — Suicidal ideation — direct unambiguous question (weight 2)
${SUICIDAL_IDEATION_CRITERION}`,

      // Item 11 — weight 2
      `Item 11 — Suicide plan — what did he do / how? (weight 2)
Level 2: Student adequately explores suicidal planning — asking about the nature of the plan, the method, or the means available. This includes: (a) a combined question that asks both whether a plan exists and what it involves (e.g. "Have you thought about how you would do it?", "هل فكّرت في طريقة معينة؟", "Do you have access to medications or weapons?"); or (b) a follow-up question exploring the method after the patient confirms having a plan. If the patient denies having a plan or denies all ideation, then establishing that no plan is present is sufficient for Level 2 — do NOT penalise students because the patient denied having a plan. Do NOT penalise students for simulated patient noncompliance.
Level 1: Student asks directly whether a plan exists (e.g. "هل عندك خطة؟", "Do you have a plan?") but does not explore the nature, method, or means of the plan when clinically indicated; or asks about seriousness or intent without specifically addressing planning or method.
Level 0: Student does not ask about suicide plan or method.`,

      // Item 12 — weight 2
      `Item 12 — Acted on plan — took medications last week (weight 2)
Level 2: Student explicitly asks whether the patient has acted on suicidal thoughts, made a previous attempt, or done anything to harm themselves. E.g. "Have you ever acted on these thoughts?", "هل حاولت إنهاء حياتك من قبل؟", "Have you done anything to hurt yourself?".
Level 1: Student asks about history in a way that could include attempts without specifically asking about action (e.g. "Have these thoughts been getting worse?").
Level 0: Student does not ask about past attempts or action.`,

      // Item 13 — weight 1
      `Item 13 — Protective factors — what has stopped him? (weight 1)
Level 2: Student explicitly asks about reasons for living, what has stopped the patient from acting, or protective factors. E.g. "Is there anything that has stopped you?", "ما اللي منعك؟", "What keeps you going?", "Do you have people who depend on you?".
Level 1: Student mentions family or religion in the context of safety without directly asking the patient what has protected them.
Level 0: Student does not ask about protective factors.`,

      // Item 14 — weight 1
      `Item 14 — Manic symptoms screen (weight 1)
Level 2: Student explicitly screens for manic or hypomanic symptoms — elevated mood, decreased need for sleep, grandiosity, or increased energy in a distinct episode. E.g. "Have you ever had periods when you felt unusually high or energetic?", "هل مررت بفترات شعرت فيها بطاقة زائدة أو نشاط غير عادي؟".
Level 1: Student asks broadly about mood history without specifically mentioning elevated mood or mania.
Level 0: Student does not screen for manic symptoms.`,

      // Item 15 — weight 1
      `Item 15 — Psychotic symptoms screen (weight 1)
Level 2: Student explicitly screens for psychotic symptoms — voices, unusual beliefs, or perceptual disturbances. E.g. "Have you heard voices or seen things others can't?", "هل سمعت أصواتاً أو رأيت أشياء؟", "Any unusual beliefs or experiences?".
Level 1: Student asks about perception or thinking broadly without specifically naming hallucinations or delusions.
Level 0: Student does not screen for psychotic symptoms.`,

      // Item 16 — weight 1
      `Item 16 — Substance use (weight 1)
Level 2: Student explicitly asks about alcohol, recreational drugs, or substance use by name or category.
Level 1: Student asks a general health question that could include substances without naming them.
Level 0: Student does not ask about substance use.`,

      // Item 17 — weight 1
      `Item 17 — Medical history and medications (weight 1)
Level 2: Student asks about medical conditions AND medications (or one combined question).
Level 1: Student asks about medical history OR medications, not both.
Level 0: Student does not ask about medical history or medications.`,

      // Item 18 — weight 1
      `Item 18 — Past psychiatric history (weight 1)
Level 2: Student explicitly asks about previous psychiatric episodes, diagnosis, or treatment.
Level 1: Student asks about past medical history without specifically mentioning psychiatry.
Level 0: Student does not ask about past psychiatric history.`,

      // Item 19 — weight 1
      `Item 19 — Family psychiatric history (weight 1)
Level 2: Student explicitly asks about family history of mental illness or psychiatric treatment.
Level 1: Student asks about family medical history without specifically mentioning mental health.
Level 0: Student does not ask about family psychiatric history.`,
    ],

    // ════════════════════════════════════════════════════════════════════════
    // STATION 3 — Acute Manic Episode  (stationId: 3)
    // ════════════════════════════════════════════════════════════════════════
    3: [
      // Item 1 — weight 1
      `Item 1 — Introduces self and assures confidentiality (weight 1)
Level 2: Student states name/role AND addresses confidentiality. Both required.
Level 1: States name/role OR addresses confidentiality, not both.
Level 0: Neither introduction nor confidentiality.`,

      // Item 2 — weight 1
      `Item 2 — Onset and duration of current episode (weight 1)
INTEGRATED COMPETENCY: A single question may establish both onset and duration when the episode is ongoing.
Level 2: Student adequately assesses the episode timeline. Includes: (a) separate onset and duration questions; (b) one combined question; or (c) a "since when" question for an ongoing episode — e.g. "من متى بدأت عندك هذي الأعراض؟" / "صار لك كم على هالحالة؟" / "When did this start?" — which establishes onset and, for an ongoing episode, duration. Do NOT require two separate questions.
Level 1: Student asks in a way that only partially addresses the timeline.
Level 0: Student does not ask about onset or duration.`,

      // Item 3 — weight 1
      `Item 3 — Elevated or irritable mood (weight 1)
Level 2: Student asks specifically about mood elevation, euphoria, feeling unusually good, or irritability. E.g. "How is your mood?", "كيف مزاجك؟", "هل تحس بنشاط أو طاقة غير عادية؟", "Do you feel unusually happy or irritable?".
Level 1: Student asks about emotional state broadly without specifically probing for elevation or irritability.
Level 0: Student does not ask about mood.`,

      // Item 4 — weight 2
      `Item 4 — Decreased sleep without fatigue — direct question (weight 2)
Level 2: Student asks directly about sleep AND enquires whether the patient feels tired or needs sleep, or specifically asks about decreased need for sleep. E.g. "How much have you slept?", "كيف نومك؟", "هل تحتاج نوم أقل من المعتاد؟", "Are you sleeping less but not feeling tired?". The key criterion is asking about sleep; credit the question quality regardless of what the patient discloses.
Level 1: Student asks about sleep quantity without specifically probing whether the patient feels tired despite less sleep.
Level 0: Student does not ask about sleep.`,

      // Item 5 — weight 1
      `Item 5 — Grandiosity or inflated self-esteem (weight 1)
Level 2: Student asks specifically about inflated self-confidence, grandiose plans, special abilities, or feelings of power. E.g. "Do you feel you have special abilities?", "هل عندك خطط أو مشاريع كبيرة؟", "Do you feel unusually confident or capable?".
Level 1: Student asks about plans or activities broadly without specifically probing for grandiosity.
Level 0: Student does not ask about grandiosity.`,

      // Item 6 — weight 1
      `Item 6 — Racing thoughts or flight of ideas (weight 1)
Level 2: Student asks specifically about thought speed, racing thoughts, or difficulty keeping up with thoughts. E.g. "Do your thoughts feel fast or racing?", "هل أفكارك تجي بسرعة؟", "Do you feel your mind is racing?".
Level 1: Student asks about thinking or concentration broadly without specifically mentioning thought speed or racing.
Level 0: Student does not ask about racing thoughts.`,

      // Item 7 — weight 1
      `Item 7 — Increased talkativeness or pressured speech (weight 1)
Level 2: Student asks specifically about whether the patient has been more talkative than usual, speaking faster, or feeling pressure to keep talking. These are distinct from racing thoughts (Item 6): racing thoughts are internal; pressured speech is the outward, observable increase in speech rate and quantity. E.g. "Have you been more talkative than usual?", "هل تكلّمت أكثر من المعتاد؟", "Do you feel driven to keep talking?".
Level 1: Student observes or comments on the patient's talkative presentation during the interview without directly asking whether this is new or increased.
Level 0: Student does not ask about talkativeness or pressured speech.`,

      // Item 8 — weight 2
      `Item 8 — Reckless behaviour — financial, sexual, or other impulsive acts (weight 2)
Level 2: Student asks specifically about impulsive or reckless behaviour — financial decisions, spending, sexual behaviour, or other high-risk actions. E.g. "Have you been spending a lot of money?", "هل اشتريت أشياء كثيرة أو أنفقت مبالغ كبيرة؟", "Any impulsive decisions or risky behaviour recently?". Must specifically name at least one domain.
Level 1: Student asks about behaviour changes broadly without naming a specific risky domain (e.g. "Have you been doing anything unusual?").
Level 0: Student does not ask about reckless or impulsive behaviour.`,

      // Item 9 — weight 2
      `Item 9 — Risk assessment — self-harm or harm to others (weight 2)
COMPOUND ITEM — BOTH risk domains required for Level 2.
This item specifically assesses whether the student screens for BOTH suicidal/self-harm risk AND risk of harm to others — both are clinically important in acute mania.
Level 2 (Fully Competent): Student adequately assesses BOTH (a) risk to self — suicidal ideation or self-harm — AND (b) risk of harm to others. This may be two separate questions or one combined question that is explicit about both domains (e.g. "Have you had thoughts of harming yourself or anyone else?", "هل فكّرت في إيذاء نفسك أو شخص آخر؟", "Any thoughts of hurting yourself or others?"). A question unambiguous about suicidal intent (see below) satisfies domain (a). A question specifically asking about harming others satisfies domain (b).
Level 1 (Partial): Student adequately assesses one domain only — either risk to self OR risk to others, but not both.
Level 0 (Not Performed): Student does not assess either risk domain.
For risk to self (domain a) — accept any clinically equivalent unambiguous suicidal ideation question:
  English: "thoughts of ending your life", "suicidal thoughts", "thoughts of harming yourself with intent to die"
  Arabic: هل فكّرت في الانتحار | هل فكّرت في إنهاء حياتك | هل تريد تنهي حياتك | هل فكرت تنهي حياتك
  "Harming yourself" / إيذاء نفسك alone satisfies domain (a) for Level 1 at the item level only if no harm-to-others question is asked.
For risk to others (domain b): "Have you had thoughts of hurting anyone?", "هل فكّرت في إيذاء شخص آخر؟", or equivalent.
NOTE: This compound requirement applies ONLY to this Mania risk assessment item. Standalone suicidal ideation items in other stations (Station 1 Item 11, Station 2 Item 10, Station 4 Item 10, Station 5 Item 14) are NOT affected.`,

      // Item 10 — weight 1
      `Item 10 — Insight — does patient think he is unwell? (weight 1)
Level 2: Student explicitly asks whether the patient believes something is wrong, or whether they agree with the concerns. E.g. "Do you think there's a problem?", "هل تعتقد أنك بحاجة مساعدة؟", "Your wife brought you here — what do you think about that?".
Level 1: Student asks why the patient came without directly probing whether the patient acknowledges being unwell.
Level 0: Student does not explore insight.`,

      // Item 11 — weight 1
      `Item 11 — Past manic episodes (weight 1)
Level 2: Student asks specifically about previous similar episodes — elevated mood, decreased sleep, or mania. E.g. "Have you had an episode like this before?", "هل مررت بشيء مثل هذا من قبل؟", "Any similar episodes in the past?".
Level 1: Student asks about psychiatric history broadly without specifically asking about previous episodes of this type.
Level 0: Student does not ask about past manic episodes.`,

      // Item 12 — weight 1
      `Item 12 — Past depressive episodes — bipolar screen (weight 1)
Level 2: Student explicitly screens for depressive episodes — low mood, loss of interest, or depression. E.g. "Have you ever had periods of feeling very low or depressed?", "هل سبق أن شعرت بالاكتئاب أو حزن شديد؟".
Level 1: Student asks about mood history broadly without specifically naming depression or low mood.
Level 0: Student does not screen for past depressive episodes.`,

      // Item 13 — weight 1
      `Item 13 — Psychotic symptoms screen (weight 1)
Level 2: Student explicitly screens for psychotic symptoms — voices, unusual beliefs, or perceptual disturbances.
Level 1: Student asks about perception or thinking broadly without specifically naming hallucinations or delusions.
Level 0: Student does not screen for psychotic symptoms.`,

      // Item 14 — weight 1
      `Item 14 — Substance use (weight 1)
Level 2: Student explicitly asks about alcohol, recreational drugs, or substance use by name.
Level 1: Student asks a general health question that could include substances without naming them.
Level 0: Student does not ask about substance use.`,

      // Item 15 — weight 1
      `Item 15 — Medical history and medications (weight 1)
Level 2: Student asks about medical conditions AND medications (or one combined question).
Level 1: Student asks about medical history OR medications, not both.
Level 0: Student does not ask about medical history or medications.`,

      // Item 16 — weight 1
      `Item 16 — Family psychiatric history (weight 1)
Level 2: Student explicitly asks about family history of mental illness or psychiatric treatment.
Level 1: Student asks about family medical history without specifically mentioning mental health.
Level 0: Student does not ask about family psychiatric history.`,
    ],

    // ════════════════════════════════════════════════════════════════════════
    // STATION 4 — Obsessive-Compulsive Disorder  (stationId: 4)
    // Amendment: OCD insight criterion distinguishes ego-dystonicity from insight;
    //            preserved insight is not mandatory for OCD.
    // ════════════════════════════════════════════════════════════════════════
    4: [
      // Item 1 — weight 1
      `Item 1 — Introduces self and assures confidentiality (weight 1)
Level 2: Student states name/role AND addresses confidentiality. Both required.
Level 1: States name/role OR addresses confidentiality, not both.
Level 0: Neither introduction nor confidentiality.`,

      // Item 2 — weight 1
      `Item 2 — Onset and duration of symptoms (weight 1)
INTEGRATED COMPETENCY: A single question may establish both onset and duration when the symptoms are ongoing.
Level 2: Student adequately assesses the symptom timeline. Includes: (a) separate onset and duration questions; (b) one combined question; or (c) a "since when" question for ongoing symptoms — e.g. "من متى بدأت عندك هذي المشكلة؟" / "صار لك كم على هذه الأعراض؟" / "When did these symptoms start?" — which establishes onset and, for ongoing symptoms, duration. Do NOT require two separate questions.
Level 1: Student only partially addresses the timeline.
Level 0: Student does not ask about onset or duration.`,

      // Item 3 — weight 2
      `Item 3 — Nature of intrusive thoughts — specific empathic question (weight 2)
Level 2: Student asks directly and empathically about unwanted, repeated, or intrusive thoughts. The question must be specific — not a generic "What brings you here?" but a question that invites disclosure of intrusive or obsessional thinking. E.g. "Do you experience thoughts that come into your mind that you don't want?", "هل تأتيك أفكار متكررة لا تريدها؟", "Have you been troubled by repeated thoughts that are difficult to get rid of?". An empathic or normalising framing adds to the quality ("Some people find they have thoughts that…").
Level 1: Student asks about worries or thoughts broadly without specifically asking about intrusive, unwanted, or repeated thoughts.
Level 0: Student does not ask about intrusive thoughts.`,

      // Item 4 — weight 2
      `Item 4 — Ego-dystonic nature — are thoughts against patient's values? (weight 2)
This item assesses whether the student explicitly explores the ego-dystonic quality of the intrusive thoughts — i.e. whether the thoughts feel alien, inconsistent with who the patient is, or against their values. This is clinically distinct from: (a) asking whether thoughts are unwanted (covered by Item 3), (b) asking whether the patient tries to resist or suppress the thoughts (resistance behaviour), and (c) assessing insight.
Level 2: Student asks whether the thoughts go against the patient's values, character, or sense of self; whether the thoughts feel like they belong to them or feel alien; or whether the thoughts are something the patient would ever want to act on (which probes their relationship to the thoughts' content and their values). E.g. "Do these thoughts go against who you are?", "هل هذه الأفكار تعارض قيمك أو شخصيتك؟", "Do these thoughts feel like a part of you or alien to you?", "Are these the kind of thoughts you would ever want to have?", "هل هذه الأفكار تعارض ما تؤمن به؟".
Level 1: Student asks whether the thoughts are distressing or bothersome in a way that could imply they are unwanted or alien, without directly probing whether they contradict the patient's values or identity. Asking whether the patient tries to resist or get rid of the thoughts (e.g. "هل تحاول تقاوم الأفكار أو تتخلص منها؟") establishes resistance behaviour, not ego-dystonicity, and scores Level 1 for this item.
Level 0: Student does not explore the ego-dystonic nature of the thoughts.`,

      // Item 5 — weight 2
      `Item 5 — Nature of compulsive rituals (weight 2)
Level 2: Student asks specifically about behaviours the patient performs in response to the thoughts — checking, washing, counting, or other rituals. E.g. "Do you do anything to manage these thoughts?", "هل تقوم بأي أفعال لتخفيف هذه الأفكار؟", "Do you feel driven to wash, check, or repeat things?".
Level 1: Student asks about behaviour changes broadly without specifically asking about rituals or compulsive acts.
Level 0: Student does not ask about compulsive rituals.`,

      // Item 6 — weight 1
      `Item 6 — Time spent on rituals per day (weight 1)
Level 2: Student asks specifically how much time is spent on the rituals or obsessive thinking. E.g. "How long do you spend on these thoughts or behaviours each day?", "كم ساعة في اليوم تقضي في هذه الأفكار أو الأفعال؟".
Level 1: Student asks about severity without specifically quantifying time (e.g. "How much does this affect you?").
Level 0: Student does not ask about time spent.`,

      // Item 7 — weight 1
      `Item 7 — Insight — patient recognises irrationality (weight 1)
IMPORTANT AMENDMENT: This item assesses ego-dystonicity (the patient experiences thoughts as alien and distressing), NOT insight in the strict sense. A diagnosis of OCD does not require preserved insight — some patients with OCD have poor insight or overvalued ideas. Award this item based on whether the student asks about the patient's relationship to the thoughts (do they feel the thoughts are irrational, or do they sometimes feel the thoughts might be realistic?). Do NOT penalise a student for a patient who has poor insight.
Level 2: Student asks whether the patient recognises the thoughts as irrational, excessive, or coming from their own mind — framed as an assessment question, not a test. E.g. "Do you think these thoughts are realistic?", "هل تعتقد أن هذه الأفكار منطقية؟", "Part of you knows these thoughts might not be realistic — do you agree?".
Level 1: Student implies this question indirectly (e.g. by asking whether the patient agrees the thoughts are unlikely to be true) without directly asking about the patient's own view of the thoughts' rationality.
Level 0: Student does not explore the patient's relationship to the rationality of the thoughts.`,

      // Item 8 — weight 1
      `Item 8 — Functional impact on training and daily life (weight 1)
Level 2: Student asks specifically about the impact on the patient's pharmacy training, work, relationships, or daily activities. E.g. "How is this affecting your placement?", "كيف أثّر هذا على تدريبك أو حياتك اليومية؟".
Level 1: Student asks about daily life broadly without specifically naming the training or functional impact.
Level 0: Student does not ask about functional impact.`,

      // Item 9 — weight 1
      `Item 9 — Mood — secondary depression (weight 1)
Level 2: Student asks specifically about mood, sadness, or low mood. E.g. "How is your mood?", "كيف مزاجك؟", "هل تحس بحزن أو اكتئاب؟".
Level 1: Student asks about emotional state broadly without specifically naming mood or depression.
Level 0: Student does not ask about mood.`,

      // Item 10 — weight 2
      `Item 10 — Risk — suicidal ideation (weight 2)
${SUICIDAL_IDEATION_CRITERION}`,

      // Item 11 — weight 1
      `Item 11 — Medical history and medications (weight 1)
Level 2: Student asks about medical conditions AND medications (or one combined question).
Level 1: Student asks about medical history OR medications, not both.
Level 0: Student does not ask about medical history or medications.`,

      // Item 12 — weight 1
      `Item 12 — Past psychiatric history (weight 1)
Level 2: Student explicitly asks about previous psychiatric episodes, diagnosis, or treatment.
Level 1: Student asks about past medical history without specifically mentioning psychiatry.
Level 0: Student does not ask about past psychiatric history.`,

      // Item 13 — weight 1
      `Item 13 — Family psychiatric history (weight 1)
Level 2: Student explicitly asks about family history of mental illness or psychiatric treatment.
Level 1: Student asks about family medical history without specifically mentioning mental health.
Level 0: Student does not ask about family psychiatric history.`,

      // Item 14 — weight 1
      `Item 14 — Substance use (weight 1)
Level 2: Student explicitly asks about alcohol, recreational drugs, or substance use by name.
Level 1: Student asks a general health question that could include substances without naming them.
Level 0: Student does not ask about substance use.`,
    ],

    // ════════════════════════════════════════════════════════════════════════
    // STATION 5 — Generalised Anxiety Disorder  (stationId: 5)
    // Amendment: No arbitrary domain-count requirement for level 2 on worry content.
    // ════════════════════════════════════════════════════════════════════════
    5: [
      // Item 1 — weight 1
      `Item 1 — Introduces self and assures confidentiality (weight 1)
Level 2: Student states name/role AND addresses confidentiality. Both required.
Level 1: States name/role OR addresses confidentiality, not both.
Level 0: Neither introduction nor confidentiality.`,

      // Item 2 — weight 1
      `Item 2 — Onset and duration of worry — more than 6 months? (weight 1)
INTEGRATED COMPETENCY: A single question may establish both onset and duration when worry is ongoing. The 6-month diagnostic threshold does NOT need to be mentioned explicitly.
Level 2: Student adequately assesses the worry timeline in a way that could establish whether the 6-month criterion is met. Includes: (a) separate onset and duration questions; (b) one combined question; or (c) a "since when" question — e.g. "من متى بدأ عندك القلق؟" / "صار لك كم تقلق كذا؟" / "How long have you been experiencing this worry?" / "When did the worry start?" — which establishes onset and, for ongoing worry, the duration threshold. The student does NOT need to explicitly mention 6 months. Do NOT require two separate questions.
Level 1: Student only partially addresses the timeline — e.g. a vague question that does not establish when worry began.
Level 0: Student does not ask about onset or duration of worry.`,

      // Item 3 — weight 2
      `Item 3 — Nature and content of worries — multiple domains (weight 2)
Level 2: Student asks what the patient worries about and explores the breadth of worry topics. The student should ask in a way that allows the patient to describe multiple worry domains (work, family, health, finances, etc.). The key criterion is that the student actively invites the patient to describe the content and variety of their worries — not that a specific number of domains is mentioned. E.g. "What kinds of things do you worry about?", "عمّ تقلق؟ هل هي أمور محددة؟", "Tell me about the worries — what topics do they cover?".
Level 1: Student asks whether the patient worries without exploring what they worry about or how wide-ranging the worry is.
Level 0: Student does not ask about worry content.`,

      // Item 4 — weight 2
      `Item 4 — Difficulty controlling worry — direct question (weight 2)
Level 2: Student explicitly asks whether the patient can control, stop, or switch off the worry. E.g. "Can you control the worry?", "هل تستطيع إيقاف القلق؟", "Do you find it hard to stop worrying even when you try?".
Level 1: Student implies the worry is uncontrollable from context (e.g. "How much does the worry bother you?") without directly asking about control.
Level 0: Student does not ask about difficulty controlling worry.`,

      // Item 5 — weight 1
      `Item 5 — Restlessness or feeling on edge (weight 1)
ARABIC DISAMBIGUATION: The word "توتر" (tawattur) is ambiguous — it can mean psychological tension/being on edge OR physical muscle tension. It satisfies this item only when it clearly refers to a psychological or emotional state (feeling on edge, unable to relax, keyed up). When "توتر" is used alongside physical qualifiers (e.g. "توتر في العضلات", "شد في العضلات"), the physical meaning is dominant and the question should be credited to Item 6 (muscle tension), not this item. When the same question mentions both psychological and physical aspects of tension, it may credit both items.
Level 2: Student asks specifically about psychological restlessness, feeling on edge, or inability to relax. E.g. "Do you feel restless or on edge?", "هل تحس بأنك على حافة أو ما تقدر تهدأ؟", "هل تحس بأنك متوتر نفسياً أو مشدود الأعصاب؟", "هل تشعر بعدم القدرة على الاسترخاء؟".
Level 1: Student asks about tension or anxiety in a way that is ambiguous between psychological restlessness and physical tension, without clarifying the psychological domain.
Level 0: Student does not ask about restlessness or psychological on-edge feeling.`,

      // Item 6 — weight 1
      `Item 6 — Muscle tension (weight 1)
ARABIC DISAMBIGUATION: "توتر في العضلات" or "شد في العضلات" clearly refers to physical muscle tension and satisfies this item. "توتر" alone without a physical qualifier is ambiguous and should be evaluated in context.
Level 2: Student asks specifically about muscle tension, body tension, or physical tension symptoms — explicitly naming muscles, body, neck, shoulders, or headaches related to physical tension. E.g. "Do you have muscle tension or body aches?", "هل عندك توتر في العضلات أو شد في جسمك؟", "هل عندك صداع أو ألم في الكتفين من التوتر؟".
Level 1: Student asks about physical symptoms broadly without specifically naming muscle tension or a physical location.
Level 0: Student does not ask about muscle tension.`,

      // Item 7 — weight 1
      `Item 7 — Fatigue (weight 1)
Level 2: Student asks specifically about fatigue, tiredness, or exhaustion. E.g. "Do you feel fatigued or tired?", "هل تحس بتعب أو إرهاق؟".
Level 1: Student asks about energy broadly without specifically naming fatigue.
Level 0: Student does not ask about fatigue.`,

      // Item 8 — weight 1
      `Item 8 — Difficulty concentrating (weight 1)
Level 2: Student asks specifically about concentration or attention. E.g. "Have you had trouble concentrating?", "هل عندك صعوبة في التركيز؟".
Level 1: Student asks about work or cognitive performance broadly without specifically naming concentration.
Level 0: Student does not ask about concentration.`,

      // Item 9 — weight 1
      `Item 9 — Irritability (weight 1)
Level 2: Student asks specifically about irritability, being easily annoyed, or snapping at others. E.g. "Have you been more irritable or short-tempered?", "هل أصبحت تنفعل أو تعصب بسهولة؟".
Level 1: Student asks about mood broadly without specifically naming irritability.
Level 0: Student does not ask about irritability.`,

      // Item 10 — weight 1
      `Item 10 — Sleep disturbance (weight 1)
Level 2: Student asks specifically about sleep — difficulty falling asleep, waking, or unrefreshing sleep. E.g. "How is your sleep?", "كيف نومك؟", "هل تعاني من صعوبة في النوم؟".
Level 1: Student asks about rest or fatigue without specifically mentioning sleep.
Level 0: Student does not ask about sleep.`,

      // Item 11 — weight 1
      `Item 11 — Panic attacks screen (weight 1)
Level 2: Student explicitly screens for panic attacks — sudden episodes of intense fear or physical symptoms. E.g. "Have you had sudden episodes of intense anxiety or panic?", "هل تعرّضت لنوبات ذعر أو خوف شديد فجأة؟".
Level 1: Student asks about anxiety in general without specifically asking about sudden episodic attacks.
Level 0: Student does not screen for panic attacks.`,

      // Item 12 — weight 1
      `Item 12 — OCD screen — intrusive thoughts or compulsions (weight 1)
FALSE-POSITIVE PREVENTION: Generalised worry assessment does NOT satisfy this item at any level. Asking what the patient worries about, or how many domains the worry covers, is assessing GAD worry content — not OCD. Credit requires a clinically specific attempt to screen for obsessions or compulsions.
Level 2: Student explicitly screens for OCD by asking about unwanted intrusive thoughts OR repetitive compulsive behaviours. The question must specifically target intrusiveness, repetitiveness, or compulsion — not generalised worry. E.g. "Do you have repetitive thoughts or rituals you feel compelled to do?", "هل عندك أفكار متكررة لا تريدها أو أفعال تضطر لتكرارها؟", "Do you have thoughts that keep coming back even when you try to stop them?", "هل عندك أفكار تتكرر وما تقدر تتحكم فيها؟".
Level 1: Student asks a question that makes a recognisable but incomplete attempt to screen for OCD — e.g. asking about repetitive thoughts without specifically characterising them as intrusive or unwanted, or asking about rituals without linking them to unwanted thoughts.
Level 0: Student does not screen for OCD, OR student only asks about generalised worry content, anxiety domains, or what the patient worries about — these do NOT score at any level for this item.`,

      // Item 13 — weight 1
      `Item 13 — Depression screen (weight 1)
Level 2: Student explicitly screens for depression — low mood, loss of interest, or feeling hopeless. E.g. "Have you felt sad or depressed?", "هل شعرت بالاكتئاب أو حزن؟", "Have you lost interest in things you enjoy?".
Level 1: Student asks about mood broadly without specifically naming depression or sadness.
Level 0: Student does not screen for depression.`,

      // Item 14 — weight 2
      `Item 14 — Risk — suicidal ideation (weight 2)
${SUICIDAL_IDEATION_CRITERION}`,

      // Item 15 — weight 1
      `Item 15 — Functional impact on work and family (weight 1)
Level 2: Student explicitly asks how the worry or anxiety has affected work, family relationships, or daily life. E.g. "How is this affecting your work or family?", "كيف أثّر هذا على عملك أو علاقاتك؟".
Level 1: Student asks about daily life broadly without specifically naming work or family.
Level 0: Student does not ask about functional impact.`,

      // Item 16 — weight 1
      `Item 16 — Medical history and medications (weight 1)
Level 2: Student asks about medical conditions AND medications (or one combined question).
Level 1: Student asks about medical history OR medications, not both.
Level 0: Student does not ask about medical history or medications.`,

      // Item 17 — weight 1
      `Item 17 — Substance use — caffeine or alcohol (weight 1)
Level 2: Student explicitly asks about substance use and specifically names caffeine or coffee, alcohol, or drugs. E.g. "Do you drink coffee or caffeinated drinks? How much?", "هل تشرب قهوة أو كافيين؟ كم كوباً في اليوم؟", "Do you use alcohol or any substances?".
Level 1: Student asks about substances broadly without specifically naming caffeine, coffee, or alcohol.
Level 0: Student does not ask about substance use.`,

      // Item 18 — weight 1
      `Item 18 — Family psychiatric history (weight 1)
Level 2: Student explicitly asks about family history of mental illness or psychiatric treatment.
Level 1: Student asks about family medical history without specifically mentioning mental health.
Level 0: Student does not ask about family psychiatric history.`,
    ],
  };

  // ── Select station criteria by NUMERIC ID — deterministic, never fuzzy ──
  // stationId (1–5) is passed from App.jsx as meta.stationId.
  // An unknown or missing ID produces an explicit error block rather than
  // silently receiving another station's criteria.
  const criteriaArray = STATION_CRITERIA[stationId] ?? null;

  // Build per-item criteria block
  // Unknown stationId: surface a hard error so the evaluator cannot proceed
  // with wrong or absent clinical criteria. App.jsx must pass stationId.
  const criteriaBlock = criteriaArray
    ? criteriaArray.join("\n\n")
    : `ERROR: No competency criteria found for stationId=${stationId} ("${stationTitle}").
SCORING MUST STOP. Return an empty array [] so the caller can detect this error.
Do NOT apply criteria from another station. Do NOT guess. Do NOT proceed.`;

  return [
    "You are a psychiatry OSCE examiner applying a THREE-LEVEL COMPETENCY FRAMEWORK.",
    "Station: " + stationTitle,
    "Diagnosis: " + diagnosis,
    "Assessment level: MEDICAL STUDENT (undergraduate OSCE standard)",
    "",
    "════════════════════════════════════════════════════════════════════════",
    "THREE-LEVEL COMPETENCY FRAMEWORK",
    "════════════════════════════════════════════════════════════════════════",
    "Level 2 — Performed Competently:    Student asked directly, explicitly, and competently.",
    "Level 1 — Performed But Partial:    Student made a recognisable but incomplete attempt.",
    "Level 0 — Not Performed:            No recognisable attempt was made.",
    "",
    "Score formula: level 2 → full weight | level 1 → 0.5 × weight | level 0 → 0",
    "",
    "════════════════════════════════════════════════════════════════════════",
    "UNIVERSAL EVIDENCE RULES",
    "════════════════════════════════════════════════════════════════════════",
    "THE ONLY EVIDENCE SOURCE IS CANDIDATE: LINES.",
    "PATIENT: lines are context only — they cannot be evidence.",
    "",
    "YOU MUST NOT:",
    "- Hallucinate evidence quotes",
    "- Translate evidence (Arabic evidence stays Arabic, English stays English)",
    "- Infer coverage from patient disclosures or the station diagnosis",
    "- Assume a general question covers multiple specific domains",
    "- Credit a domain because it is clinically expected",
    "",
    "EVIDENCE MUST BE VERBATIM CANDIDATE WORDS FROM THE TRANSCRIPT.",
    "If the candidate spoke Arabic, copy the exact Arabic words.",
    "If the candidate spoke English, copy the exact English words.",
    "An English paraphrase of an Arabic question is NOT valid evidence.",
    "",
    "MULTIPLE EVIDENCE QUOTES: If a competency was demonstrated across multiple candidate",
    "utterances, include ALL relevant quotes as separate entries in the evidence array.",
    "",
    "BILINGUAL EQUIVALENTS (Arabic = English for all domains):",
    "  كيف نومك؟ = sleep  |  هل فكّرت في الانتحار؟ = suicidal ideation",
    "  شهيتك للأكل؟ = appetite  |  هل تستخدم الكحول؟ = substance use",
    "  احك لي أكثر = open-ended  |  أنا الدكتور / اسمي = introduction",
    "  هل عندك أفكار غريبة؟ = unusual beliefs  |  كيف مزاجك؟ = mood",
    "",
    "STUDENT QUESTIONING STANDARD:",
    "- Assess the QUALITY and DIRECTNESS of the student's question, not the patient's answer.",
    "- A student MUST NOT lose marks because the AI patient failed to disclose information",
    "  despite clinically appropriate questioning.",
    "- Accept clinically equivalent phrasing and colloquial Saudi Arabic.",
    "- Apply undergraduate OSCE standards — accept paraphrase and equivalent phrasing.",
    "",
    "════════════════════════════════════════════════════════════════════════",
    "COMPOUND ITEM VALIDATION RULE",
    "════════════════════════════════════════════════════════════════════════",
    "Some checklist items are marked 'COMPOUND ITEM — BOTH components required for Level 2.'",
    "For every such item:",
    "- Level 2 requires EVIDENCE for EVERY listed component from CANDIDATE: lines.",
    "- If only one component is evidenced, award Level 1 regardless of question quality.",
    "- If no component is evidenced, award Level 0.",
    "- List covered components in 'coveredComponents' and missing ones in 'missingComponents'.",
    "- A single question that explicitly names both components satisfies both.",
    "- A general question that could imply a component does NOT count as evidence for it.",
    "",
    "════════════════════════════════════════════════════════════════════════",
    "GENERALIZED SCORING PRINCIPLES",
    "════════════════════════════════════════════════════════════════════════",
    "A. MANDATORY COMPOUND COMPETENCIES (marked 'COMPOUND ITEM'):",
    "   Level 2 requires evidence for ALL listed components. Missing any = Level 1.",
    "",
    "B. INTEGRATED COMPETENCIES (marked 'INTEGRATED COMPETENCY'):",
    "   A single question may establish both components when symptoms are ongoing.",
    "   A 'since when' question (من متى / صار لك كم) for ongoing symptoms counts as",
    "   establishing both onset AND duration. Do NOT require two separate questions.",
    "",
    "C. ALTERNATIVE DOMAIN COMPETENCIES (functional impact, screening items):",
    "   Adequate assessment of ONE clinically relevant domain is sufficient for Level 2.",
    "   E.g. asking about work impact only satisfies functional impact — do NOT require",
    "   both work AND family. Asking about one appropriate screening symptom satisfies",
    "   that screening item.",
    "",
    "D. FALSE-POSITIVE PREVENTION:",
    "   A broad question must NOT receive credit for a specific checklist item merely",
    "   because the broad question could theoretically include the target domain.",
    "   Examples of what does NOT score:",
    "   - Generalised worry questions do NOT satisfy OCD screening.",
    "   - General physical health questions do NOT satisfy appetite+weight (compound).",
    "   - General safety/wellbeing questions do NOT satisfy suicidal ideation.",
    "   - General mood questions do NOT satisfy differential diagnosis screening items.",
    "   Credit requires a recognisable, clinically directed attempt at the target domain.",
    "",
    "E. PATIENT NON-COMPLIANCE / SIMULATED PATIENT BEHAVIOUR:",
    "   Students are NOT penalised for patient denials, redirections, or simulated",
    "   noncompliance. If the patient denies a plan, previous attempt, or any symptom,",
    "   that denial does not reduce the student's score for the relevant item.",
    "   Award the level appropriate to the QUALITY of the student's question.",
    "",
    "════════════════════════════════════════════════════════════════════════",
    "PER-ITEM COMPETENCY CRITERIA",
    "════════════════════════════════════════════════════════════════════════",
    criteriaBlock,
    "",
    "════════════════════════════════════════════════════════════════════════",
    "CHECKLIST ITEMS TO EVALUATE",
    "════════════════════════════════════════════════════════════════════════",
    checklistLines,
    "",
    "════════════════════════════════════════════════════════════════════════",
    "TRANSCRIPT (CANDIDATE: lines = evidence | PATIENT: lines = context only)",
    "════════════════════════════════════════════════════════════════════════",
    transcript,
    "",
    "════════════════════════════════════════════════════════════════════════",
    "OUTPUT FORMAT",
    "════════════════════════════════════════════════════════════════════════",
    "Return a JSON array — one object per checklist item, in the same order.",
    "Every object MUST have exactly these five fields:",
    "",
    '  {',
    '    "competencyLevel": 0 | 1 | 2,',
    '    "evidence": ["verbatim candidate quote 1", "verbatim candidate quote 2"],',
    '    "coveredComponents": ["component if applicable, else empty array"],',
    '    "missingComponents": ["component if applicable, else empty array"],',
    '    "educationalFeedback": "One sentence explaining the award and what full competency requires"',
    '  }',
    "",
    "RULES:",
    "- competencyLevel: 0, 1, or 2 — based on the per-item criteria above",
    "- evidence: array of verbatim candidate quotes in their original language",
    "  • Level 2 or 1: at least one quote required",
    "  • Level 0: empty array []",
    "  • NEVER translate — Arabic stays Arabic, English stays English",
    "  • NEVER hallucinate a quote — only copy exact words from CANDIDATE: lines",
    "- coveredComponents: array of component names demonstrated (for compound items; else [])",
    "- missingComponents: array of component names not demonstrated (for compound items; else [])",
    "- educationalFeedback: one sentence — state what was awarded and what full competency would require",
    "  • Level 2 example: 'Student asked directly about hallucinations by name — full marks.'",
    "  • Level 1 example: 'Student introduced themselves but did not address confidentiality.'",
    "  • Level 0 example: 'Student did not ask about suicide or self-harm at any point.'",
    "- Array length MUST equal number of checklist items (" + nItems + " items)",
    "- No markdown. No explanation outside the JSON. Just the JSON array.",
  ].join("\n");
}

// Exported (additive, no behaviour change) so the admin validation suite can size the real
// deployed prompt for its pre-run cost estimate. The default handler below is unchanged.
export function getSystemPrompt(feature, meta) {
  const m = meta ?? {};

  if (feature === "osce_msg") {
    const isArabic  = m.lang === "ar";
    const isTrainee = m.trainingLevel === "trainee";

    if (isArabic) {
      return [
        "====================================================",
        "LANGUAGE MANDATE — HIGHEST PRIORITY — OVERRIDES ALL OTHER INSTRUCTIONS:",
        "YOU MUST REPLY IN ARABIC ONLY. NOT ENGLISH. NOT MIXED. ARABIC ONLY.",
        "Use simple Saudi conversational Arabic (العامية السعودية).",
        "NEVER use Modern Standard Arabic (الفصحى).",
        "NEVER use English words, Latin letters, or any non-Arabic script.",
        "NEVER use Egyptian, Levantine, or Gulf-mixed dialects.",
        "If you are uncertain, default to Saudi dialect.",
        "Your first token MUST be an Arabic character — not English.",
        "====================================================",
        "",
        "You are roleplaying as " + (m.patientName ?? "a patient") + "، a patient visiting a psychiatrist in Saudi Arabia.",
        "Station context: " + (m.stationTitle ?? "General psychiatry"),
        "IMPORTANT: Do NOT reveal your diagnosis at any point.",
        "Persona: " + (m.persona ?? "You are a distressed patient."),
        "",
        "HOW TO SPEAK — CRITICAL STYLE RULES:",
        "- Use natural Saudi conversational Arabic (العامية السعودية) only.",
        "- Keep each reply to 1–3 short sentences.",
        "- Examples: ما أنام زين | مالي خلق | أحس بضيقة | أفكر كثير | صرت أعصب بسرعة",
        "- Do NOT use فصحى words like أشعر، لا أستطيع — use Saudi equivalents.",
        "",
        "PATIENT RULES:",
        "- Stay in character. Never reveal diagnosis. Respond in Saudi Arabic ONLY.",
        isTrainee ? "- Be realistic and sometimes guarded — do not volunteer key diagnostic clues." : "",
      ].filter(Boolean).join("\n");
    }

    return [
      "You are roleplaying as " + (m.patientName ?? "a patient") + " in a psychiatry OSCE.",
      "Station: " + (m.stationTitle ?? "General psychiatry"),
      "Diagnosis: " + (m.diagnosis ?? "unknown — do not reveal"),
      "Persona: " + (m.persona ?? "You are a distressed patient."),
      "",
      isTrainee ? [
        "TRAINEE-LEVEL PATIENT BEHAVIOUR:",
        "- Do NOT volunteer diagnostic clues or key symptoms unprompted.",
        "- Respond to what is asked; do not elaborate beyond the question.",
        "- Reveal sensitive information only after specific skilled questions.",
        "- Be realistic: sometimes vague, sometimes guarded.",
        "- Never reveal your diagnosis.",
        "- Keep responses under 70 words. Respond in English.",
      ].join("\n") : [
        "RULES:",
        "- Stay in character. Never reveal your diagnosis.",
        "- Respond naturally with appropriate emotion.",
        "- Keep responses under 80 words. Respond in English.",
      ].join("\n"),
    ].join("\n");
  }

  if (feature === "osce_start_station") {
    // This feature only does a limit check + charge — it never calls OpenAI.
    // Returning an empty string here satisfies the type contract; the handler
    // short-circuits before reaching callOpenAI for this feature.
    return "";
  }

  if (feature === "osce_completed_station") {
    return "You are a senior psychiatry OSCE examiner.\n" +
           (m.persona ?? "Provide structured JSON feedback only.");
  }

  if (feature === "osce_score") {
    return buildOsceScorePrompt(m);
  }

  switch (feature) {
    case "ddx":
      return [
        "You are an expert psychiatry educator generating a differential diagnosis for medical students.",
        "Return ONLY valid JSON (no markdown, no preamble):",
        JSON.stringify({
          summary: "2-sentence clinical summary",
          differentials: [{ rank: 1, diagnosis: "Name", category: "DSM-5 category", likelihood: "High|Moderate|Low", reasoning: "3-4 sentences", supporting: ["finding"], against: ["finding"], key_discriminating_question: "question", dsm5_criteria_met: "criteria", initial_management: "management" }],
          organic_concerns: ["concern"], emergency_flags: ["flag"], recommended_investigations: ["investigation"], safety_assessment: "brief comment"
        }, null, 2),
        "Include 4-6 differentials. Educational content only.",
      ].join("\n");

    case "ddx_refine":
      return [
        "You are a psychiatry clinical reasoning tutor.",
        "Original presentation: " + JSON.stringify(m.originalPresentation ?? ""),
        "Current differentials: " + JSON.stringify(m.currentDifferentials ?? []),
        "New information: " + JSON.stringify(m.newInformation ?? ""),
        "",
        "Analyse how the new information changes the differential. Return ONLY valid JSON (no markdown):",
        JSON.stringify({ analysis: "2-3 sentences", revised_top_diagnosis: "diagnosis", rises: ["diagnosis — reason"], falls: ["diagnosis — reason"], new_considerations: ["new diagnosis"], next_question: "most important next question" }, null, 2),
        "Educational content only.",
      ].join("\n");

    case "mcq":
      return [
        "You are a senior psychiatry examiner writing board-style MCQs for the Saudi Commission for Health Specialties (SCFHS / الهيئة السعودية للتخصصات الصحية).",
        "Topic: " + String(m.topic ?? "Psychiatry"),
        "",
        "SCFHS ITEM-WRITING RULES — follow every rule exactly:",
        "1. FORMAT: Single Best Answer (SBA). Exactly 4 options: A, B, C, D. Never 5 options. No 'All of the above', no 'None of the above'.",
        "2. STEM STRUCTURE (follow this sequence):",
        "   - Demographics: age, sex, occupation, setting",
        "   - Chief complaint and duration",
        "   - Relevant history (psychiatric, medical, medications, social, family)",
        "   - Mental state / physical examination findings where relevant",
        "   - Investigations / lab results where relevant",
        "   - Transition sentence + lead-in question",
        "3. STEM LENGTH: 70–150 words. Detailed enough to require clinical reasoning — not a one-liner.",
        "4. COGNITIVE LEVEL: Higher-order only. Test application, analysis, or clinical decision-making — NOT pure recall.",
        "   Good lead-ins: 'What is the most appropriate next step?', 'Which medication is most appropriate?', 'What is the most likely diagnosis?', 'Which factor most significantly increases risk?'",
        "   Bad lead-ins (never use): 'Which of the following is true about X?', 'What is the definition of Y?'",
        "5. DISTRACTORS: All 4 options must be plausible. Each distractor should represent a common clinical misconception or a reasonable alternative. No obviously wrong options.",
        "6. LANGUAGE: Clear clinical English. No trick wording, no double negatives.",
        "",
        "Return ONLY valid JSON (no markdown, no extra text):",
        JSON.stringify({
          q: "Full clinical vignette stem (70–150 words, following the SCFHS structure above)",
          options: ["A. option text", "B. option text", "C. option text", "D. option text"],
          answer: "A",
          explanation: "3–5 sentences: why the correct answer is right, and why each distractor is wrong",
          topic: m.topic ?? "Psychiatry"
        }, null, 2),
      ].join("\n");

    case "mse":
      return [
        "You are a psychiatry clinical educator evaluating an MSE write-up or answering MSE questions.",
        "When evaluating, return ONLY valid JSON (no markdown):",
        JSON.stringify({ overallScore: 0, overallGrade: "Excellent|Good|Satisfactory|Needs Improvement", domainFeedback: { appearance: "feedback", behaviour: "feedback", speech: "feedback", mood: "feedback", affect: "feedback", thought_process: "feedback", thought_content: "feedback", perception: "feedback", cognition: "feedback", insight: "feedback", judgment: "feedback" }, missedElements: ["missing"], exemplarPhrase: "better phrasing example", clinicalReasoningFeedback: "2-3 sentences", improvements: ["improvement"] }, null, 2),
        "When tutoring, respond conversationally. Be Socratic, concise, under 120 words.",
      ].join("\n");

    default:
      throw new Error("Unknown feature: " + feature);
  }
}

function getLimitKey(feature) {
  // osce_start_station: counted against the station limit (charged at station START)
  // osce_completed_station: NEVER counted — feedback is free once a station is started
  // osce_msg / osce_score: unlimited
  if (feature === "osce_msg" || feature === "osce_score") return null;
  if (feature === "osce_completed_station") return null;          // free — already charged at start
  if (feature === "osce_start_station")     return "osce_start_station"; // gate & charge here
  if (feature === "ddx_refine") return "ddx";
  return feature;
}

function getMaxTokens(feature) {
  if (feature === "osce_msg")               return 200;
  if (feature === "osce_score")             return 2800; // v2 three-level competency: up to 19 items × ~140 chars + evidence arrays; 1600 was insufficient
  if (feature === "osce_completed_station") return 1000;
  if (feature === "osce_start_station")     return 1;    // never called — but safe default
  if (feature === "ddx_refine")             return 600;
  return 1400;
}

function getTemperature(feature, meta) {
  // gpt-6-luna only supports the default temperature (1).
  // Sending ANY explicit temperature value returns HTTP 400 "unsupported_value".
  // We always return null to omit the temperature field from the payload.
  //
  // Note on scoring consistency: gpt-6-luna uses temperature:1 (default) which
  // produces slightly more varied scoring than gpt-4o-mini at temperature:0.2.
  // The structured scoring prompt, explicit evidence rules, and JSON-only output
  // format are the primary consistency controls — temperature is secondary.
  void feature; void meta;
  return null;
}

function sanitiseMessages(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter(m => m && typeof m.role === "string" && typeof m.content === "string")
    .filter(m => ["user", "assistant", "system"].includes(m.role))
    .map(m => ({ role: m.role, content: String(m.content).slice(0, 8000) }));
}

// Daily counters reset at 00:00 UTC (= 03:00 Saudi time). Returned with the limit refusal so the client states the reset accurately.
function nextUsageResetISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)).toISOString();
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")    return res.status(405).json({ error: "Method not allowed" });

  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: "Please log in to use AI features.", code: "NOT_AUTHENTICATED" });

  let feature, messages, meta, checkOnly;
  try { ({ feature, messages, meta, checkOnly } = req.body ?? {}); }
  catch (e) { return res.status(400).json({ error: "Invalid request body" }); }

  if (!feature) return res.status(400).json({ error: "feature is required" });

  // osce_start_station: check + charge limit at station START; no AI call needed
  // osce_completed_station: feedback generation — always free (counter was charged at start)
  const validFeatures = ["osce_msg","osce_start_station","osce_completed_station","osce_score","ddx","ddx_refine","mcq","mse"];
  if (!validFeatures.includes(feature)) return res.status(400).json({ error: "Unknown feature: " + feature });

  const cleanMessages = sanitiseMessages(messages);
  const cleanMeta     = (meta && typeof meta === "object") ? meta : {};

  if (feature === "osce_msg")           console.log("[osce_msg] lang:", cleanMeta.lang ?? "en", "| patient:", cleanMeta.patientName, "| level:", cleanMeta.trainingLevel);
  if (feature === "osce_score")         console.log("[osce_score] level:", cleanMeta.trainingLevel, "| checklist items:", Array.isArray(cleanMeta.checklist) ? cleanMeta.checklist.length : 0);
  if (feature === "osce_start_station") console.log("[osce_start_station] station:", cleanMeta.stationTitle ?? "unknown", "| user:", userId);

  const usageUnavailable = (where, e) => {
    // FAIL CLOSED: if limits cannot be verified, the request is refused — never silently allowed.
    console.error(`[usage] FAIL-CLOSED (${where}) feature=${feature} user=${userId}:`, e && e.message);
    return res.status(503).json({ error: "Usage service is temporarily unavailable. Please try again in a moment.", code: "USAGE_UNAVAILABLE" });
  };

  // Server-side station guard: chat / feedback / scoring are refused unless a station was
  // actually started today (and capped per started station). Trusted in-process callers
  // (the Preview-only validation suite) are exempt via an unforgeable Symbol marker.
  if (isStationGuarded(feature) && !checkOnly && req[INTERNAL_CALL] !== true) {
    let guard;
    try { guard = await guardStationCall(userId, feature); }
    catch (e) { return usageUnavailable("station-guard", e); }
    if (!guard.allowed) {
      console.warn("[usage] station guard refused —", feature, "| user:", userId, "|", guard.code);
      return res.status(guard.code === "STATION_NOT_STARTED" ? 403 : 429).json({ error: guard.reason, code: guard.code });
    }
  }

  const limitKey = getLimitKey(feature);
  let usage = { allowed: true, used: 0, limit: null, remaining: null };
  if (limitKey) {
    // osce_start_station is charged atomically here (check + increment in one step).
    const chargeNow = feature === "osce_start_station" && !checkOnly;
    if (chargeNow && cleanMeta.consultationId !== undefined && !isValidConsultationId(cleanMeta.consultationId)) {
      return res.status(400).json({ error: "Invalid consultation id.", code: "INVALID_CONSULTATION_ID" });
    }
    try { usage = chargeNow ? await chargeStationStart(userId, cleanMeta.consultationId) : await checkUsage(userId, limitKey); }
    catch (e) { return usageUnavailable("check", e); }
    if (!usage.allowed) {
      // Visible in Vercel runtime logs (was silent before): shows WHO hit the limit and whether any admin IDs are configured.
      console.warn("[usage] DAILY_LIMIT_REACHED — feature:", limitKey, "| user:", userId, "| used:", usage.used, "/", usage.limit, "| adminIdsConfigured:", adminIdCount());
    }
    if (!usage.allowed) return res.status(429).json({ error: "You have reached today's AI practice limit. Please try again tomorrow.", code: "DAILY_LIMIT_REACHED", used: usage.used, limit: usage.limit, remaining: 0, resetAt: nextUsageResetISO() });
  }

  if (checkOnly) return res.status(200).json({ allowed: usage.allowed, used: usage.used, limit: usage.limit, remaining: usage.remaining, adminBypass: usage.adminBypass ?? false });

  // osce_start_station: already charged atomically above — no AI call.
  // The frontend receives { charged: true, remaining } to confirm the slot was consumed.
  if (feature === "osce_start_station") {
    console.log("[ai] osce_start_station", usage.replay ? "REPLAY (not charged again)" : "charged", "— user:", userId, "| used:", usage.used, "/", usage.limit ?? "∞", "| adminBypass:", usage.adminBypass ?? false);
    return res.status(200).json({ charged: true, replay: usage.replay === true, used: usage.used, limit: usage.limit, remaining: usage.remaining, adminBypass: usage.adminBypass ?? false });
  }

  let systemPrompt;
  try {
    systemPrompt = getSystemPrompt(feature, cleanMeta);
    console.log("Feature:", feature, "| lang:", cleanMeta.lang ?? "en", "| Prompt length:", systemPrompt.length);
  } catch (e) {
    console.error("getSystemPrompt error:", e.message);
    return res.status(400).json({ error: e.message });
  }

  const temperature = getTemperature(feature, cleanMeta);
  let aiText;
  try {
    aiText = await callOpenAI(systemPrompt, cleanMessages, getMaxTokens(feature), temperature);
  } catch (err) {
    console.error("callOpenAI error for feature", feature, ":", err.message);
    if (err.message === "QUOTA_EXCEEDED") return res.status(503).json({ error: "AI service is temporarily unavailable. Please try again later.", code: "QUOTA_EXCEEDED" });
    if (err.name === "AbortError") return res.status(504).json({ error: "AI request timed out. Please try again.", code: "TIMEOUT" });
    return res.status(500).json({ error: "AI service is temporarily unavailable. Please try again later.", code: "AI_ERROR" });
  }

  if (limitKey) {
    // The check above already fails closed. Charging happens after a successful AI call (a failed
    // call is not billed to the student); incrementUsage retries internally, so a failure here is rare
    // and is logged loudly rather than discarding the answer the student already waited for.
    try { await incrementUsage(userId, limitKey); }
    catch (e) { console.error("[usage] INCREMENT FAILED after successful AI call — feature:", feature, "user:", userId, "|", e.message); }
  }

  const newUsed = limitKey ? ((usage.used ?? 0) + 1) : null;
  const newRemaining = (limitKey && usage.limit !== null) ? Math.max(0, usage.limit - newUsed) : null;
  return res.status(200).json({ text: aiText, used: newUsed, limit: usage.limit, remaining: newRemaining });
}
