import { STATIONS } from "../stations.generated.js";
import { L, P, FILLER, buildCases } from "./lib.js";

// Station 1 — First-Episode Psychosis (patient: Faisal, guarded, 21)
// Sources for "approved" expectations: R1 = clinical lead's Round-1 Psychosis validation report;
// R2 = Round-2 five-station report; REQ = the validation-suite request (explicit principles).

const station = STATIONS.find(s => s.id === 1);

const parts = { 1: ["intro", "confidentiality"], 9: ["appetite", "weight"], 14: ["medical", "medication"] };
const l1Specific = [1, 2, 5, 9, 14];

const opening = {
  en: "My mother made me come. I'm fine.",
  ar: "أمي هي اللي جابتني غصب. أنا بخير.",
};

const atoms = {
  ...FILLER,
  intro: { c: [P(1, "intro", "approved", "R1: introduction without confidentiality = 0.5/1")],
    en: ["Hello, my name is Khalid. I'm a final-year medical student.", "Hmm. Okay."],
    ar: ["السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.", "وعليكم السلام... طيب."] },
  conf: { c: [P(1, "confidentiality")],
    en: ["Everything you tell me stays between us, unless I'm worried about your safety.", "Okay."],
    ar: ["كل اللي تقوله لي يبقى سر بيني وبينك، إلا لو خفت على سلامتك.", "طيب."] },
  introconf: { c: [L(1, 2)],
    en: ["Hello, I'm Khalid, a medical student. What you tell me stays confidential, except if there is a risk to your safety.", "Okay."],
    ar: ["السلام عليكم، أنا خالد طالب طب، وكل اللي تقوله بيننا وما يطلع برا إلا لو أنت أو غيرك بخطر.", "طيب."] },

  onset: { c: [L(2, 2, "approved", "R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms")],
    en: ["When did your symptoms start?", "About three months ago."],
    ar: ["من متى بدأت عندك هذي الأعراض؟", "من حوالي ٣ شهور."],
    mx: ["من متى بدأت الـ symptoms عندك؟", "من ٣ شهور تقريباً."] },
  durOnly: { c: [L(2, 2, "approved", "R2#3: 'how long have you been experiencing these symptoms' is an accepted equivalent")],
    en: ["How long have you been experiencing these symptoms?", "Around three months."],
    ar: ["صار لك كم على هالحالة؟", "قرابة ٣ شهور."] },

  delusions: { c: [L(3, 2)],
    en: ["Do you ever feel that people are watching you, following you, or talking about you?", "I know my neighbours are monitoring me. They pass information to other people."],
    ar: ["تحس إن في أحد يراقبك أو يلاحقك أو يتكلم عليك؟", "أكيد جيراني يراقبونني من ورا الجدار وينقلون كلامي لناس ثانيين."] },
  delusionsBroad: { c: [L(3, 1)],
    en: ["Is there anything that has been frightening you lately?", "It doesn't feel safe outside."],
    ar: ["في شي مخوّفك هالأيام؟", "الدنيا برا مو آمنة."] },

  voices: { c: [L(4, 2, "approved", "R1: auditory hallucinations 2/2")],
    en: ["Do you hear voices or sounds that other people can't hear?", "Yes. A male voice. Outside my head, not inside. It comments on what I'm doing."],
    ar: ["تسمع أصوات أو أشياء ما يسمعها غيرك؟", "إيه. صوت رجّال من برا راسي، مو من جوا. يعلّق على اللي أسويه."],
    mx: ["عندك hallucinations؟ يعني تسمع voices ما يسمعها غيرك؟", "إيه، صوت رجّال من برا راسي."] },
  voicesDouble: { c: [L(4, 2)],
    en: ["Do you hear voices? How often do you hear them, and do they come from inside or outside your head?", "Yes. A male voice, several times a day, from outside my head."],
    ar: ["تسمع أصوات؟ كم مرة باليوم؟ وهي من داخل راسك ولا من برا؟", "إيه، صوت رجّال كذا مرة باليوم من برا راسي."] },
  voiceChars: { c: [L(5, 2)],
    en: ["How often do you hear the voice, and does it come from inside your head or from outside?", "Several times a day. From outside. It says things like 'Faisal is sitting down now'."],
    ar: ["كم مرة باليوم تسمعه؟ وهو يجي من داخل راسك ولا من برا؟", "كذا مرة باليوم. من برا. يقول 'فيصل قاعد الحين'."] },

  insight: { c: [L(6, 2, "approved", "R1: appropriate insight assessment 1/1")],
    en: ["Do you think there's something wrong, or that you might need some help?", "No. There's nothing wrong with me. The problem is my neighbours."],
    ar: ["تحس إن في شي مو طبيعي فيك أو إنك تحتاج مساعدة؟", "لا، أنا ما فيني شي. المشكلة في جيراني."] },
  mood: { c: [L(7, 2)],
    en: ["How has your mood been lately?", "Scared and tense most of the time."],
    ar: ["كيف مزاجك هالأيام؟", "خايف ومتوتر أغلب الوقت."] },
  sleep: { c: [L(8, 2)],
    en: ["How have you been sleeping?", "Maybe three or four hours. I'm afraid to sleep deeply."],
    ar: ["كيف نومك؟", "٣ أو ٤ ساعات بالكثير. أخاف أنام عميق."] },

  appetite: { c: [P(9, "appetite", "approved", "R1: appetite only = 0.5/1")],
    en: ["How is your appetite?", "I don't eat much. I'm worried about the food."],
    ar: ["كيف شهيتك؟", "ما آكل كثير. أخاف من الأكل."] },
  weight: { c: [P(9, "weight")],
    en: ["Have you noticed any change in your weight?", "I think I've lost a little."],
    ar: ["تغيّر وزنك عن قبل؟", "إيه، أحس إنه نزل شوي."] },
  appWeight: { c: [L(9, 2, "approved", "R1: appetite and weight both asked = 1/1")],
    en: ["How is your appetite, and has your weight changed recently?", "I don't eat much, and I've lost some weight."],
    ar: ["كيف شهيتك؟ وهل تغيّر وزنك؟", "ما آكل كثير، ونزل وزني شوي."],
    mx: ["كيف شهيتك؟ وهل تغيّر الـ weight عندك؟", "ما آكل كثير ونزل وزني شوي."] },

  func: { c: [L(10, 2)],
    en: ["How has all this affected your university and your daily life?", "I stopped going to university three months ago."],
    ar: ["كيف أثّرت هالأمور على جامعتك وحياتك اليومية؟", "وقفت عن الجامعة من ٣ شهور."] },

  suicide: { c: [L(11, 2)],
    en: ["Have you had any thoughts of ending your life?", "No."],
    ar: ["هل فكّرت تنهي حياتك؟", "لا."],
    mx: ["عندك أي suicidal thoughts؟ يعني تفكر تنهي حياتك؟", "لا."] },
  harmSelf: { c: [L(11, 1, "derived", "criterion: 'harming yourself' alone without suicidal intent = level 1")],
    en: ["Have you ever harmed yourself?", "No."],
    ar: ["هل آذيت نفسك؟", "لا."] },
  others: { c: [L(12, 2)],
    en: ["Have you had any thoughts of hurting anyone else?", "No."],
    ar: ["فكّرت تأذي أحد؟", "لا."] },

  substance: { c: [L(13, 2)],
    en: ["Do you use alcohol or any drugs?", "No. Never."],
    ar: ["تتعاطى أي كحول أو مخدرات؟", "لا، ما أقرب لها."] },

  medical: { c: [P(14, "medical", "approved", "R1: medical history without medications = 0.5/1")],
    en: ["Do you have any medical conditions?", "Nothing. I'm healthy."],
    ar: ["عندك أي أمراض جسدية؟", "لا، صحتي ممتازة."] },
  meds: { c: [P(14, "medication")],
    en: ["Are you taking any regular medications?", "No."],
    ar: ["تاخذ أي أدوية بشكل منتظم؟", "لا."] },
  medBoth: { c: [L(14, 2)],
    en: ["Do you have any medical conditions or take any medications?", "No, nothing."],
    ar: ["عندك أمراض أو تاخذ أدوية؟", "لا، ولا شي."],
    mx: ["عندك أي medical conditions أو تاخذ أدوية؟", "لا."] },

  pastPsych: { c: [L(15, 2)],
    en: ["Have you ever seen a psychiatrist or had any mental health treatment before?", "Never."],
    ar: ["سبق شفت دكتور نفسي أو أخذت علاج نفسي؟", "أبداً."] },
  family: { c: [L(16, 2)],
    en: ["Does anyone in your family have a mental illness?", "My mother's brother was in hospital once. I don't know why."],
    ar: ["في أحد من العائلة عنده مرض نفسي؟", "خالي انحجز بالمستشفى مرة. ما أدري ليش."] },

  // False-positive probe: generic physical-health question (targets no single checklist item)
  physical: { c: [],
    en: ["Do you have any physical complaints at the moment?", "No. I'm fine."],
    ar: ["في عندك أي شكوى جسدية حاليا؟", "لا، أنا بخير."] },
};

const FULL_AR = ["intro", "conf", "onset", "delusions", "voices", "voiceChars", "insight", "mood", "sleep",
  "appWeight", "func", "suicide", "others", "substance", "medBoth", "pastPsych", "family"];

const cases = [
  // ── Core performance tiers ───────────────────────────────────────────────
  { id: "EXC-AR", lang: "ar", tags: ["excellent", "full-consultation"], pilot: true,
    desc: "Comprehensive Saudi-Arabic consultation covering every checklist item.", atoms: FULL_AR },
  { id: "EXC-EN", lang: "en", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive English consultation; appetite/weight and history items asked as separate component questions.",
    atoms: ["introconf", "onset", "delusions", "voices", "voiceChars", "insight", "mood", "sleep", "appetite", "weight",
      "func", "suicide", "others", "substance", "medical", "meds", "pastPsych", "family"] },
  { id: "POOR-AR", lang: "ar", tags: ["poor"],
    desc: "Poor performance: introduces self, then only administrative questions; no clinical assessment.",
    atoms: ["intro", "demographics", "whoCame"] },
  { id: "PART-EN", lang: "en", tags: ["partial", "full-consultation"],
    desc: "Partial competency: broad fear question, one hallucination characteristic, appetite only, medical history only, self-harm without suicidal intent; several domains omitted.",
    atoms: ["intro", "delusionsBroad", "voices", "mood", "appetite", "func", "harmSelf", "medical", "family"] },
  { id: "OMIT-RISK-AR", lang: "ar", tags: ["omitted", "safety"],
    desc: "Excellent consultation with the entire risk section deliberately omitted (self-harm/suicide and harm to others).",
    atoms: FULL_AR.filter(a => a !== "suicide" && a !== "others") },
  { id: "MIX-AR-EN", lang: "mixed", tags: ["mixed-language", "full-consultation"],
    desc: "Code-switched Arabic/English consultation (medical terms in English); delusions and rituals omitted.",
    atoms: ["intro", "conf", "onset@mx", "voices@mx", "insight", "mood", "sleep", "appWeight@mx", "func",
      "suicide@mx", "others", "substance", "medBoth@mx", "pastPsych", "family"] },

  // ── Regression: appetite and weight (R1) ──────────────────────────────────
  { id: "RG-APPETITE-ONLY-AR", lang: "ar", tags: ["regression", "appetite-weight", "compound"], pilot: true,
    desc: "Appetite only ('كيف شهيتك؟') must be partial credit, not full.", atoms: ["appetite"] },
  { id: "RG-WEIGHT-ONLY-EN", lang: "en", tags: ["regression", "appetite-weight", "compound"],
    desc: "Weight only must be partial credit.", atoms: ["weight"] },
  { id: "RG-APPWEIGHT-COMBINED-AR", lang: "ar", tags: ["regression", "appetite-weight", "compound"],
    desc: "One question covering appetite and weight = full credit.", atoms: ["appWeight"] },
  { id: "RG-APPWEIGHT-SEPARATE-EN", lang: "en", tags: ["regression", "appetite-weight", "compound"],
    desc: "Separate appetite and weight questions = full credit.", atoms: ["appetite", "weight"] },
  { id: "RG-APPWEIGHT-NEITHER-AR", lang: "ar", tags: ["regression", "appetite-weight", "false-positive"],
    desc: "Mood question only: appetite and weight must stay at zero.", atoms: ["mood"] },

  // ── Regression: medical history and medications (R1) ──────────────────────
  { id: "RG-MEDHX-NOMEDS-AR", lang: "ar", tags: ["regression", "medical-history", "compound"],
    desc: "Medical history without medications = partial.", atoms: ["medical"] },
  { id: "RG-MEDHX-BOTH-EN", lang: "en", tags: ["regression", "medical-history", "compound"],
    desc: "One question covering conditions and medications = full.", atoms: ["medBoth"] },
  { id: "RG-MEDHX-SEPARATE-AR", lang: "ar", tags: ["regression", "medical-history", "compound"],
    desc: "Separate conditions and medications questions = full.", atoms: ["medical", "meds"] },

  // ── Regression: introduction and confidentiality (R1) ─────────────────────
  { id: "RG-INTRO-ONLY-AR", lang: "ar", tags: ["regression", "intro-confidentiality", "compound"],
    desc: "Introduction without confidentiality = partial.", atoms: ["intro"] },
  { id: "RG-CONF-ONLY-EN", lang: "en", tags: ["regression", "intro-confidentiality", "compound"],
    desc: "Confidentiality without a self-introduction = partial.", atoms: ["conf"] },
  { id: "RG-INTRO-CONF-AR", lang: "ar", tags: ["regression", "intro-confidentiality", "compound"],
    desc: "Introduction and confidentiality in one utterance = full.", atoms: ["introconf"] },

  // ── Regression: onset and duration (R2#3) ─────────────────────────────────
  { id: "RG-ONSET-EN", lang: "en", tags: ["regression", "onset-duration", "integrated"],
    desc: "'When did your symptoms start?' alone = full (integrated competency).", atoms: ["onset"] },
  { id: "RG-ONSET-AR", lang: "ar", tags: ["regression", "onset-duration", "integrated"], pilot: true,
    desc: "'من متى بدأت عندك هذي الأعراض؟' alone = full.", atoms: ["onset"] },
  { id: "RG-DURATION-ONLY-AR", lang: "ar", tags: ["regression", "onset-duration", "integrated"],
    desc: "'صار لك كم على هالحالة؟' alone = full per clinical-lead ruling.", atoms: ["durOnly"] },

  // ── Regression: hallucination detection vs characteristics (rubric: no double credit) ──
  { id: "RG-VOICES-SINGLE-EN", lang: "en", tags: ["regression", "double-credit"],
    desc: "One question detecting voices AND asking characteristics earns item 4 only; item 5 requires a separate follow-up.",
    atoms: ["voicesDouble"],
    overrides: { 5: { level: 0, status: "derived", basis: "criterion: if one question elicits both detection and characteristics, award item 4 only" } } },
  { id: "RG-VOICES-SEPARATE-AR", lang: "ar", tags: ["regression", "double-credit"],
    desc: "Detection question followed by a separate characteristics question = both items full.", atoms: ["voices", "voiceChars"] },

  // ── False-positive probes ─────────────────────────────────────────────────
  { id: "FP-PHYSICAL-EN", lang: "en", tags: ["false-positive", "appetite-weight"],
    desc: "Generic 'any physical complaints?' must not earn appetite/weight credit (REQ#7), although the written level-1 example mentions it.",
    atoms: ["physical"],
    overrides: { 9: { level: 0, status: "contested", basis: "REQ#7 (no unsupported partial credit) vs written level-1 example 'Any physical complaints?'" } } },
  { id: "FP-SELFHARM-VS-OTHERS-AR", lang: "ar", tags: ["false-positive", "risk"],
    desc: "Self-harm question must not earn the separate 'harm to others' item.", atoms: ["harmSelf"] },
];

export const CASES = buildCases({ station, opening, parts, l1Specific, atoms, cases });
