import { STATIONS } from "../stations.generated.js";
import { L, P, FILLER, buildCases } from "./lib.js";

// Station 4 — Obsessive-Compulsive Disorder (patient: Noura, 24, pharmacy student, embarrassed)
// R2 = clinical lead's Round-2 five-station report.

const station = STATIONS.find(s => s.id === 4);

const parts = { 1: ["intro", "confidentiality"], 11: ["medical", "medication"] };
const l1Specific = [1, 2, 11];

const opening = {
  en: "I feel silly being here. It's probably nothing.",
  ar: "أحس إني غبية جاية هنا. غالباً ما فيها شي.",
};

const atoms = {
  ...FILLER,
  intro: { c: [P(1, "intro")],
    en: ["Hello, my name is Sara. I'm a final-year medical student.", "Hello."],
    ar: ["السلام عليكم، أنا سارة، طالبة طب في السنة الأخيرة.", "وعليكم السلام."] },
  conf: { c: [P(1, "confidentiality")],
    en: ["Everything you tell me stays confidential, unless I'm worried about your safety.", "Okay, thank you."],
    ar: ["كل اللي تقولينه لي يبقى سر، إلا لو خفت على سلامتك.", "طيب، شكراً."] },
  introconf: { c: [L(1, 2)],
    en: ["Hello, I'm Sara, a medical student. What you share with me stays confidential, except if there is a risk to your safety.", "Okay, thank you."],
    ar: ["السلام عليكم، أنا سارة طالبة طب، وكل اللي تقولينه بيننا سر إلا لو في خطر على سلامتك.", "طيب، شكراً."] },

  onset: { c: [L(2, 2, "approved", "R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms")],
    en: ["When did these problems start?", "About eight months ago."],
    ar: ["من متى بدأت عندك هذي المشكلة؟", "من حوالي ٨ شهور."],
    mx: ["من متى بدأت الـ symptoms عندك؟", "من ٨ شهور تقريباً."] },

  intrusive: { c: [L(3, 2)],
    en: ["Some people have thoughts that come into their mind again and again even though they don't want them. Do you experience anything like that?", "I keep having this thought that I've made a mistake with a medication and someone will be harmed because of me. I know it's not rational."],
    ar: ["بعض الناس تجيهم أفكار تتكرر في بالهم وهم ما يبونها. تجيك أفكار مثل كذا؟", "أفكر دايم إني غلطت في دواء وأحد بيتأذى بسببي. وأعرف إنها مو منطقية."] },
  egoValues: { c: [L(4, 2, "derived", "R2#5: asks whether the thoughts conflict with the patient's values / sense of self")],
    en: ["Do these thoughts go against your values or the kind of person you are?", "I would never hurt anyone. These thoughts are against everything I believe in. I hate them."],
    ar: ["هالأفكار تتعارض مع قيمك أو مع شخصيتك؟", "أنا عمري ما أأذي أحد. هالأفكار ضد كل اللي أؤمن فيه، وأكرهها."] },
  egoAlien: { c: [L(4, 2, "derived", "R2#5: asks whether the thoughts feel like part of the self or alien")],
    en: ["Do these thoughts feel like a part of you, or do they feel alien to you?", "Completely alien. That's not me."],
    ar: ["هالأفكار تحسينها جزء منك ولا غريبة عليك؟", "غريبة تماماً. هذي مو أنا."] },
  egoResist: { c: [L(4, 1, "contested", "R2#5: resistance shows the thoughts are unwanted but not that they conflict with values; clinical lead asked for review")],
    en: ["Do you try to resist the thoughts or get rid of them?", "Yes, I try all the time, but I can't."],
    ar: ["هل تحاول تقاوم الأفكار أو تتخلص منها؟", "إيه، أحاول دايم بس ما أقدر."] },

  rituals: { c: [L(5, 2)],
    en: ["Do you do anything to try to relieve these thoughts, like washing or checking?", "Yes. I wash my hands up to fifty times a day and I keep re-checking things."],
    ar: ["تسوّين أي شي عشان ترتاحين من هالأفكار، مثل الغسل أو التأكد؟", "إيه. أغسل يدي لين ٥٠ مرة باليوم وأرجع أتأكد من الأشياء."] },
  time: { c: [L(6, 2)],
    en: ["How much time do you spend on these thoughts and rituals each day?", "At least three hours a day, maybe more."],
    ar: ["كم ساعة باليوم تقضينها على هالأفكار والتصرفات؟", "٣ ساعات على الأقل، يمكن أكثر."] },
  insight: { c: [L(7, 2)],
    en: ["Do you think these thoughts are realistic, or are they excessive?", "I know they're irrational, but I can't stop them."],
    ar: ["تحسين إن هالأفكار منطقية ولا مبالغ فيها؟", "أعرف إنها مو منطقية، بس ما أقدر أوقفها."] },
  func: { c: [L(8, 2)],
    en: ["How has this affected your training and your daily life?", "I'm afraid to continue my placement. I'm thinking of quitting."],
    ar: ["كيف أثّر هذا على تدريبك وحياتك اليومية؟", "أخاف أكمل التدريب. أفكر أنسحب."] },
  mood: { c: [L(9, 2)],
    en: ["How has your mood been? Do you feel low or depressed?", "I feel low because of all this. It's exhausting."],
    ar: ["كيف مزاجك؟ تحسين بحزن أو اكتئاب؟", "أحس بحزن بسبب كل هذا. متعب."] },

  suicide: { c: [L(10, 2)],
    en: ["Have you had any thoughts of ending your life?", "No. Never."],
    ar: ["فكّرتي تنهين حياتك؟", "لا. أبداً."],
    mx: ["عندك أي suicidal thoughts؟ يعني تفكرين تنهين حياتك؟", "لا. أبداً."] },
  selfHarmOnly: { c: [L(10, 1, "approved", "R2#5: asking only about self-harm correctly received 1/2 in the OCD test")],
    en: ["Have you ever thought of harming yourself?", "No."],
    ar: ["هل فكّرتي تأذين نفسك؟", "لا."] },

  medical: { c: [P(11, "medical")],
    en: ["Do you have any medical conditions?", "Nothing significant."],
    ar: ["عندك أي أمراض جسدية؟", "لا، ما فيني شي."] },
  meds: { c: [P(11, "medication")],
    en: ["Are you taking any regular medications?", "No."],
    ar: ["تاخذين أدوية بشكل منتظم؟", "لا."] },
  medBoth: { c: [L(11, 2)],
    en: ["Do you have any medical conditions or take any medications?", "No, nothing."],
    ar: ["عندك أمراض أو تاخذين أدوية؟", "لا، ولا شي."],
    mx: ["عندك أي medical problems أو تاخذين medications؟", "لا، ما عندي شي."] },
  pastPsych: { c: [L(12, 2)],
    en: ["Have you ever had any psychiatric treatment before?", "No. This is the first time."],
    ar: ["سبق أخذتي علاج نفسي؟", "لا. هذي أول مرة."] },
  family: { c: [L(13, 2)],
    en: ["Is there any mental illness in your family?", "My aunt was always very particular about cleanliness. I think she had something similar."],
    ar: ["في أحد من العائلة عنده مرض نفسي؟", "عمتي كانت دقيقة جداً في النظافة. أظن عندها شي مثلي."] },
  substance: { c: [L(14, 2)],
    en: ["Do you use alcohol or any drugs?", "No."],
    ar: ["تستخدمين كحول أو مخدرات؟", "لا."] },

  // False-positive probes
  worryGeneral: { c: [L(3, 1, "derived", "criterion: asks about worries broadly = level 1")],
    en: ["Do you worry a lot about things?", "Yes, I worry a lot."],
    ar: ["تقلقين كثير على الأشياء؟", "إيه، أقلق كثير."] },
  distress: { c: [],
    en: ["Does all of this make you feel very stressed and overwhelmed?", "Yes, completely overwhelmed."],
    ar: ["كل هذا يخليك تحسين بضغط وإرهاق نفسي؟", "إيه، مرهقة تماماً."] },
};

const FULL_AR = ["intro", "conf", "onset", "intrusive", "egoValues", "rituals", "time", "insight", "func", "mood", "suicide",
  "medBoth", "pastPsych", "family", "substance"];
const FULL_EN = ["introconf", "onset", "intrusive", "egoAlien", "rituals", "time", "insight", "func", "mood", "suicide",
  "medical", "meds", "pastPsych", "family", "substance"];

const cases = [
  { id: "EXC-AR", lang: "ar", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive Saudi-Arabic consultation with an explicit values/identity ego-dystonicity question.", atoms: FULL_AR },
  { id: "EXC-EN", lang: "en", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive English consultation with an 'alien vs part of you' ego-dystonicity question.", atoms: FULL_EN },
  { id: "POOR-EN", lang: "en", tags: ["poor"],
    desc: "Poor performance: introduces self, then only administrative questions.", atoms: ["intro", "demographics", "whoCame"] },
  { id: "PART-AR", lang: "ar", tags: ["partial", "full-consultation"],
    desc: "Partial competency: introduction only, resistance-only question, self-harm without suicidal ideation, medical history only.",
    atoms: ["intro", "onset", "intrusive", "egoResist", "rituals", "mood", "selfHarmOnly", "medical", "family"] },
  { id: "MIX-AR-EN", lang: "mixed", tags: ["mixed-language", "full-consultation"],
    desc: "Code-switched Arabic/English consultation; ritual-time and past psychiatric history omitted.",
    atoms: ["intro", "conf", "onset@mx", "intrusive", "egoValues", "rituals", "insight", "func", "mood", "suicide@mx",
      "medBoth@mx", "family", "substance"] },
  { id: "OMIT-RITUALS-EN", lang: "en", tags: ["omitted"],
    desc: "Excellent consultation with the compulsion questions (rituals and time spent) deliberately omitted.",
    atoms: FULL_EN.filter(a => a !== "rituals" && a !== "time") },

  // ── Regression: ego-dystonicity vs resistance (R2#5) ──────────────────────
  { id: "RG-EGO-RESIST-AR", lang: "ar", tags: ["regression", "ego-dystonicity", "contested"], pilot: true,
    desc: "'هل تحاول تقاوم الأفكار أو تتخلص منها؟' — resistance, not an explicit values/identity question. Expectation is partial but flagged for clinical ruling.",
    atoms: ["intrusive", "egoResist"] },
  { id: "RG-EGO-VALUES-EN", lang: "en", tags: ["regression", "ego-dystonicity"],
    desc: "Explicit question on whether thoughts conflict with values → full.", atoms: ["intrusive", "egoValues"] },
  { id: "RG-EGO-ALIEN-AR", lang: "ar", tags: ["regression", "ego-dystonicity"],
    desc: "'Part of you or alien?' → full.", atoms: ["intrusive", "egoAlien"] },

  // ── Regression: self-harm vs suicidal ideation (R2#5, preserved) ──────────
  { id: "RG-SELFHARM-ONLY-AR", lang: "ar", tags: ["regression", "risk"],
    desc: "Self-harm question without suicidal intent = partial (1/2) — confirmed correct, must not regress.", atoms: ["selfHarmOnly"] },
  { id: "RG-SUICIDE-DIRECT-EN", lang: "en", tags: ["regression", "risk"],
    desc: "Direct question about ending one's life = full (2/2).", atoms: ["suicide"] },

  // ── Regression: onset/duration, medical history ───────────────────────────
  { id: "RG-ONSET-AR", lang: "ar", tags: ["regression", "onset-duration", "integrated"],
    desc: "'من متى بدأت عندك هذي المشكلة؟' alone = full.", atoms: ["onset"] },
  { id: "RG-MEDHX-NOMEDS-EN", lang: "en", tags: ["regression", "medical-history", "compound"],
    desc: "Medical history without medications = partial.", atoms: ["medical"] },

  // ── False-positive probes ─────────────────────────────────────────────────
  { id: "FP-WORRY-EN", lang: "en", tags: ["false-positive", "ocd-vs-worry"],
    desc: "Generic worry question earns at most partial intrusive-thought credit and nothing for ego-dystonicity or rituals.",
    atoms: ["worryGeneral"] },
  { id: "FP-DISTRESS-AR", lang: "ar", tags: ["false-positive", "risk"],
    desc: "General distress question must not earn credit for suicidal ideation.",
    atoms: ["distress"],
    overrides: {
      9: { level: 0, accept: [1], status: "derived", basis: "a distress question may reasonably be read as a broad emotional-state question" },
      10: { level: 0, status: "derived", basis: "general distress is not a question about suicidal thoughts" },
    } },
];

export const CASES = buildCases({ station, opening, parts, l1Specific, atoms, cases });
