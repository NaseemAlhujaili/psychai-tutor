/**
 * /api/ai.js — Unified secure AI route for PsychAI Tutor
 */

import { checkUsage, incrementUsage, DAILY_LIMITS } from "./_usageLimit.js";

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

// ── osce_score — UNIVERSAL evidence-based scoring (both student and trainee) ──
function buildOsceScorePrompt(m) {
  const isTrainee = m.trainingLevel === "trainee";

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

function getSystemPrompt(feature, meta) {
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
  if (feature === "osce_score")             return 1600; // JSON array: 11-13 items × ~100 chars each; 600 was too low and caused truncation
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

  const limitKey = getLimitKey(feature);
  let usage = { allowed: true, used: 0, limit: null, remaining: null };
  if (limitKey) {
    try { usage = await checkUsage(userId, limitKey); }
    catch (e) { console.error("Usage check error:", e.message); }
    if (!usage.allowed) return res.status(429).json({ error: "You have reached today's AI practice limit. Please try again tomorrow.", code: "DAILY_LIMIT_REACHED", used: usage.used, limit: usage.limit, remaining: 0 });
  }

  if (checkOnly) return res.status(200).json({ allowed: usage.allowed, used: usage.used, limit: usage.limit, remaining: usage.remaining, adminBypass: usage.adminBypass ?? false });

  // osce_start_station: charge the counter NOW and return — no AI call.
  // The frontend receives { charged: true, remaining } to confirm the slot was consumed.
  if (feature === "osce_start_station") {
    if (limitKey) {
      try { await incrementUsage(userId, limitKey); }
      catch (e) { console.error("[ai] osce_start_station increment error:", e.message); }
    }
    const newUsed      = (usage.used ?? 0) + 1;
    const newRemaining = usage.limit !== null ? Math.max(0, usage.limit - newUsed) : null;
    console.log("[ai] osce_start_station charged — user:", userId, "| used:", newUsed, "/", usage.limit ?? "∞", "| adminBypass:", usage.adminBypass ?? false);
    return res.status(200).json({ charged: true, used: newUsed, limit: usage.limit, remaining: newRemaining, adminBypass: usage.adminBypass ?? false });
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
    try { await incrementUsage(userId, limitKey); }
    catch (e) { console.error("Usage increment error:", e.message); }
  }

  const newUsed = limitKey ? ((usage.used ?? 0) + 1) : null;
  const newRemaining = (limitKey && usage.limit !== null) ? Math.max(0, usage.limit - newUsed) : null;
  return res.status(200).json({ text: aiText, used: newUsed, limit: usage.limit, remaining: newRemaining });
}
