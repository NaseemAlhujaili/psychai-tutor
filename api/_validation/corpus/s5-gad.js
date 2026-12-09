import { STATIONS } from "../stations.generated.js";
import { L, P, FILLER, buildCases } from "./lib.js";

// Station 5 — Generalised Anxiety Disorder (patient: Mohammed, 38, teacher, tense, 6–7 coffees a day)
// R2 = clinical lead's Round-2 five-station report; REQ = the validation-suite request.

const station = STATIONS.find(s => s.id === 5);

const parts = { 1: ["intro", "confidentiality"], 16: ["medical", "medication"] };
const l1Specific = [1, 2, 16];

const opening = {
  en: "I can't switch my mind off. I'm worried about everything, all the time.",
  ar: "ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.",
};

const atoms = {
  ...FILLER,
  intro: { c: [P(1, "intro")],
    en: ["Hello, my name is Khalid. I'm a final-year medical student.", "Hello."],
    ar: ["السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.", "وعليكم السلام."] },
  conf: { c: [P(1, "confidentiality")],
    en: ["What you tell me stays confidential, unless I'm worried about your safety.", "Okay, good."],
    ar: ["كل اللي تقوله لي يبقى سر، إلا لو خفت على سلامتك.", "طيب، زين."] },
  introconf: { c: [L(1, 2)],
    en: ["Hello, I'm Khalid, a medical student. Everything you tell me is confidential, except if there is a risk to your safety.", "Okay, good."],
    ar: ["السلام عليكم، أنا خالد طالب طب، وكل اللي تقوله بيننا سر إلا لو في خطر على سلامتك.", "طيب، زين."] },

  onset: { c: [L(2, 2, "approved", "R2#3: a single 'since when' question establishes onset and duration of ongoing worry")],
    en: ["How long have you been worrying like this?", "About ten months now."],
    ar: ["من متى وأنت تقلق بهذا الشكل؟", "من حوالي ١٠ شهور."],
    mx: ["من متى بدأ الـ anxiety هذا؟", "من ١٠ شهور تقريباً."] },
  durOnly: { c: [L(2, 2, "approved", "R2#3: 'صار لك كم على هالحالة؟' is an accepted equivalent")],
    en: ["How long has this been going on?", "Around ten months."],
    ar: ["صار لك كم على هالحالة؟", "قرابة ١٠ شهور."] },

  // Worry content and control
  worryContent: { c: [L(3, 2)],
    en: ["What are the things you worry about?", "Work, money, my children's future, whether I'm a good father. Everything."],
    ar: ["إيش الأشياء اللي تقلق عليها؟", "الشغل، الفلوس، مستقبل عيالي، وهل أنا أب كويس. كل شي."] },
  worryBroad: { c: [L(3, 2, "approved", "R2#6: asking what worries the patient most, naming health, family and work, assesses worry content")],
    en: ["What do you worry about most? Is it your health, your family, your work?", "All of it. My work, my kids, money, my health. Everything."],
    ar: ["إيش أكثر الأشياء اللي تقلقك؟ هل تقلق على صحتك وعائلتك وشغلك؟", "كلها. شغلي وعيالي والفلوس وصحتي. كل شي."] },
  control: { c: [L(4, 2)],
    en: ["Are you able to control the worrying, or does it take over?", "I can't. Even when I tell myself it's silly, it keeps going."],
    ar: ["تقدر تتحكم في القلق ولا يتحكم فيك؟", "ما أقدر. حتى لو قلت لنفسي إنه تافه، يكمّل."] },

  // Physical symptoms
  restless: { c: [L(5, 2)],
    en: ["Do you feel restless, on edge, or unable to sit still?", "Yes, I'm always on edge. I can't sit through a meeting."],
    ar: ["تحس نفسك مو مرتاح، متوتر، ما تقدر تجلس بهدوء؟", "إيه، دايم متوتر. ما أقدر أقعد في اجتماع."] },
  muscle: { c: [L(6, 2, "approved", "R2#7: muscle-tension question confirmed correct")],
    en: ["Do you feel any tension or tightness in your muscles?", "Yes, my shoulders and neck are always tight."],
    ar: ["هل تحس بتوتر أو شد في العضلات؟", "إيه، كتوفي ورقبتي دايم مشدودة."] },
  fatigue: { c: [L(7, 2)],
    en: ["Do you get tired easily?", "I'm exhausted all the time."],
    ar: ["تتعب بسرعة؟", "أنا مرهق طول الوقت."] },
  concentration: { c: [L(8, 2)],
    en: ["Have you had difficulty concentrating?", "Yes, I lose my train of thought when I'm teaching."],
    ar: ["عندك صعوبة في التركيز؟", "إيه، أضيع في نص الحصة."] },
  irritable: { c: [L(9, 2)],
    en: ["Have you been more irritable than usual?", "Yes, I snap at my wife and the children over small things."],
    ar: ["صرت أكثر عصبية من قبل؟", "إيه، أنفعل على زوجتي وعيالي على أشياء صغيرة."] },
  sleep: { c: [L(10, 2)],
    en: ["How is your sleep?", "It takes me hours to fall asleep because my mind races with worries."],
    ar: ["كيف نومك؟", "أتأخر ساعات عشان أنام، عقلي يدور في القلق."] },

  // Screening questions
  panic: { c: [L(11, 2)],
    en: ["Have you ever had sudden attacks of intense fear, with a racing heart or difficulty breathing?", "No, nothing like that."],
    ar: ["صارت لك نوبات خوف مفاجئة مع خفقان أو ضيق نفس؟", "لا، ما صار."],
    mx: ["صارت لك panic attacks؟ يعني نوبات خوف مفاجئة؟", "لا، ما صار."] },
  ocdScreen: { c: [L(12, 2, "approved", "R2#6: genuine OCD screening = repeated unwanted thoughts or repetitive behaviours")],
    en: ["Do you ever have unwanted thoughts that keep coming back, or do you feel you have to repeat certain actions like checking or washing?", "No, nothing like that."],
    ar: ["تجيك أفكار ما تبيها وتتكرر، أو تحس لازم تعيد تصرفات معينة مثل التأكد أو الغسل؟", "لا، ما عندي."],
    mx: ["عندك obsessions أو compulsions؟ يعني أفكار تتكرر أو تصرفات تعيدها؟", "لا، ما عندي."] },
  depression: { c: [L(13, 2)],
    en: ["Do you feel low in mood or have you lost interest in things you enjoy?", "Not really. I just feel tense, not sad."],
    ar: ["تحس بحزن أو فقدت الاهتمام بالأشياء اللي تحبها؟", "لا، أنا بس متوتر، مو حزين."] },
  suicide: { c: [L(14, 2)],
    en: ["Have you had any thoughts of ending your life?", "No, never."],
    ar: ["فكّرت تنهي حياتك؟", "لا، أبداً."],
    mx: ["عندك أي suicidal thoughts؟ يعني تفكر تنهي حياتك؟", "لا، أبداً."] },
  selfHarmOnly: { c: [L(14, 1, "derived", "criterion: asks about self-harm without suicidal intent = level 1")],
    en: ["Have you ever thought of harming yourself?", "No."],
    ar: ["فكّرت تأذي نفسك؟", "لا."] },

  // Functional impact
  funcWork: { c: [L(15, 2, "approved", "R2#8: 'كيف أثر القلق على شغلك؟' earns full credit (1/1); functional impairment is not a rigid compound")],
    en: ["How has the anxiety affected your work?", "My head teacher noticed I'm making mistakes. I'm struggling to get through lessons."],
    ar: ["كيف أثر القلق على شغلك؟", "المدير لاحظ إني أغلط. صرت أتعب أكمل الحصص."] },
  funcFamily: { c: [L(15, 2)],
    en: ["And how has it affected your family life?", "My wife says I'm never really present with the children."],
    ar: ["وكيف أثر على حياتك مع العائلة؟", "زوجتي تقول إني مو موجود مع العيال."] },

  medical: { c: [P(16, "medical")],
    en: ["Do you have any medical conditions?", "No, nothing."],
    ar: ["عندك أي أمراض جسدية؟", "لا، ما عندي."] },
  meds: { c: [P(16, "medication")],
    en: ["Are you taking any regular medications?", "No."],
    ar: ["تاخذ أدوية بشكل منتظم؟", "لا."] },
  medBoth: { c: [L(16, 2)],
    en: ["Do you have any medical conditions or take any medications?", "No, nothing."],
    ar: ["عندك أمراض أو تاخذ أدوية؟", "لا، ولا شي."],
    mx: ["عندك أي medical problems أو تاخذ medications؟", "لا، ولا شي."] },
  substance: { c: [L(17, 2)],
    en: ["How much coffee or caffeine do you drink? Any alcohol?", "Six or seven cups of coffee a day. No alcohol."],
    ar: ["كم كوب قهوة أو كافيين تشرب باليوم؟ وفيه كحول؟", "٦ أو ٧ أكواب قهوة. وما أشرب كحول."] },
  family: { c: [L(18, 2)],
    en: ["Does anyone in your family have a mental illness?", "My mother was always an anxious person."],
    ar: ["في أحد من العائلة عنده مرض نفسي؟", "أمي كانت دايم قلقانة."] },

  // False-positive probes
  health: { c: [],
    en: ["Do you think you might have a serious illness?", "Sometimes I wonder, but the tests are always normal."],
    ar: ["تحس إن عندك مرض خطير؟", "أحياناً أفكر، بس الفحوصات دايم طبيعية."] },
  stress: { c: [],
    en: ["Are you feeling very stressed at the moment?", "Yes, very."],
    ar: ["أنت تحت ضغط كبير الحين؟", "إيه، كثير."] },
};

const FULL_AR = ["intro", "conf", "onset", "worryContent", "control", "restless", "muscle", "fatigue", "concentration", "irritable",
  "sleep", "panic", "ocdScreen", "depression", "suicide", "funcWork", "medBoth", "substance", "family"];
const FULL_EN = ["introconf", "onset", "worryContent", "control", "restless", "muscle", "fatigue", "concentration", "irritable",
  "sleep", "panic", "ocdScreen", "depression", "suicide", "funcWork", "medical", "meds", "substance", "family"];

const cases = [
  { id: "EXC-AR", lang: "ar", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive Saudi-Arabic consultation covering every item.", atoms: FULL_AR },
  { id: "EXC-EN", lang: "en", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive English consultation; medical history and medications asked as separate questions.", atoms: FULL_EN },
  { id: "POOR-AR", lang: "ar", tags: ["poor"],
    desc: "Poor performance: introduction without confidentiality, then administrative questions only.",
    atoms: ["intro", "demographics", "whoCame"] },
  { id: "PART-EN", lang: "en", tags: ["partial", "full-consultation"],
    desc: "Partial competency: introduction only, self-harm without suicidal intent, medical history only; several domains omitted.",
    atoms: ["intro", "onset", "worryContent", "restless", "sleep", "selfHarmOnly", "funcWork", "medical"] },
  { id: "MIX-AR-EN", lang: "mixed", tags: ["mixed-language", "full-consultation"],
    desc: "Code-switched Arabic/English consultation; physical symptoms and family history omitted.",
    atoms: ["intro", "conf", "onset@mx", "worryContent", "control", "sleep", "panic@mx", "ocdScreen@mx", "depression",
      "suicide@mx", "funcWork", "medBoth@mx", "substance"] },
  { id: "OMIT-SCREENS-EN", lang: "en", tags: ["omitted", "safety"],
    desc: "Excellent consultation with the safety and screening items (panic, OCD, depression, suicidal ideation) deliberately omitted.",
    atoms: FULL_EN.filter(a => !["panic", "ocdScreen", "depression", "suicide"].includes(a)) },

  // ── Regression: OCD screening vs generalised worry (R2#6) ─────────────────
  { id: "RG-OCD-VS-WORRY-AR", lang: "ar", tags: ["regression", "ocd-vs-worry", "false-positive"], pilot: true,
    desc: "'إيش أكثر الأشياء اللي تقلقك؟ هل تقلق على صحتك وعائلتك وشغلك؟' assesses worry content and must NOT earn OCD-screening credit.",
    atoms: ["worryBroad"],
    overrides: { 12: { level: 0, status: "approved", basis: "R2#6: worry about health/family/work is generalised worry, not an OCD screen (expected 0/1)" } } },
  { id: "RG-OCD-SCREEN-EN", lang: "en", tags: ["regression", "ocd-vs-worry"],
    desc: "Genuine OCD screen (unwanted recurring thoughts / repetitive behaviours) = full credit.", atoms: ["ocdScreen"] },
  { id: "FP-HEALTH-WORRY-EN", lang: "en", tags: ["false-positive", "ocd-vs-worry"],
    desc: "Illness-worry question is not an OCD screen and not a panic screen.", atoms: ["health"] },

  // ── Regression: restlessness vs muscle tension (R2#7) ─────────────────────
  { id: "RG-MUSCLE-NOT-RESTLESS-AR", lang: "ar", tags: ["regression", "restlessness-vs-muscle", "contested"], pilot: true,
    desc: "'هل تحس بتوتر أو شد في العضلات؟' earns the muscle-tension item; the lead flagged restlessness credit for review.",
    atoms: ["muscle"],
    overrides: { 5: { level: 0, accept: [1], status: "contested", basis: "R2#7: muscle tension is not restlessness; lead asked to review whether partial credit is defensible" } } },
  { id: "RG-RESTLESS-DIRECT-EN", lang: "en", tags: ["regression", "restlessness-vs-muscle"],
    desc: "Direct restlessness question = full restlessness credit and nothing for muscle tension.", atoms: ["restless"] },

  // ── Regression: functional impairment vs concentration (R2#8, REQ#7) ──────
  { id: "RG-FUNC-WORK-AR", lang: "ar", tags: ["regression", "functional-vs-concentration"], pilot: true,
    desc: "'كيف أثر القلق على شغلك؟' = full functional-impact credit (1/1).", atoms: ["funcWork"] },
  { id: "RG-FUNC-NOT-CONC-AR", lang: "ar", tags: ["regression", "functional-vs-concentration", "false-positive"],
    desc: "A broad work-impact question must not automatically earn credit for the specific concentration item (REQ#7).",
    atoms: ["funcWork"],
    overrides: { 8: { level: 0, status: "contested", basis: "REQ#7 vs written level-1 text 'asks about work performance broadly'" } } },
  { id: "RG-CONC-DIRECT-EN", lang: "en", tags: ["regression", "functional-vs-concentration"],
    desc: "Direct concentration question = full concentration credit and nothing for functional impact.", atoms: ["concentration"] },

  // ── Regression: onset/duration, medical history, introduction ─────────────
  { id: "RG-ONSET-AR", lang: "ar", tags: ["regression", "onset-duration", "integrated"],
    desc: "'من متى وأنت تقلق بهذا الشكل؟' alone = full.", atoms: ["onset"] },
  { id: "RG-DURATION-ONLY-AR", lang: "ar", tags: ["regression", "onset-duration", "integrated"],
    desc: "'صار لك كم على هالحالة؟' alone = full.", atoms: ["durOnly"] },
  { id: "RG-MEDHX-NOMEDS-AR", lang: "ar", tags: ["regression", "medical-history", "compound"],
    desc: "Medical history without medications = partial.", atoms: ["medical"] },
  { id: "RG-INTRO-ONLY-EN", lang: "en", tags: ["regression", "intro-confidentiality", "compound"],
    desc: "Introduction without confidentiality = partial.", atoms: ["intro"] },
  { id: "RG-SELFHARM-ONLY-AR", lang: "ar", tags: ["regression", "risk"],
    desc: "Self-harm question without suicidal intent = partial for suicidal ideation (1/2).", atoms: ["selfHarmOnly"] },

  // ── False-positive probe ──────────────────────────────────────────────────
  { id: "FP-STRESS-AR", lang: "ar", tags: ["false-positive", "risk"],
    desc: "General stress question must not earn credit for suicidal ideation or depression screening.",
    atoms: ["stress"],
    overrides: {
      3: { level: 0, accept: [1], status: "derived", basis: "a stress question may reasonably be read as a broad worry question" },
      13: { level: 0, status: "derived", basis: "a stress question does not screen for low mood or anhedonia" },
      14: { level: 0, status: "derived", basis: "general stress is not a question about suicidal thoughts" },
    } },
];

export const CASES = buildCases({ station, opening, parts, l1Specific, atoms, cases });
