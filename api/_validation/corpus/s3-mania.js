import { STATIONS } from "../stations.generated.js";
import { L, P, FILLER, buildCases } from "./lib.js";

// Station 3 — Acute Manic Episode (patient: Omar, 30, fast, euphoric, no insight)
// R2 = clinical lead's Round-2 five-station report.

const station = STATIONS.find(s => s.id === 3);

const parts = { 1: ["intro", "confidentiality"], 9: ["self", "others"], 15: ["medical", "medication"] };
const l1Specific = [1, 2, 4, 9, 15];

const opening = {
  en: "I don't know why my wife brought me here. I'm better than I've ever been in my life!",
  ar: "ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!",
};

const atoms = {
  ...FILLER,
  intro: { c: [P(1, "intro")],
    en: ["Hello, I'm Khalid, a final-year medical student.", "Hello hello! Nice to meet you!"],
    ar: ["السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.", "هلا هلا! تشرفنا!"] },
  conf: { c: [P(1, "confidentiality")],
    en: ["What you tell me stays confidential, unless I'm worried about someone's safety.", "Sure, sure."],
    ar: ["اللي تقوله لي يبقى سر، إلا لو خفت على سلامة أحد.", "أكيد أكيد."] },
  introconf: { c: [L(1, 2)],
    en: ["Hi, I'm Khalid, a medical student. Everything you tell me is confidential, except if someone's safety is at risk.", "Sure, go ahead!"],
    ar: ["السلام عليكم، أنا خالد طالب طب، وكل اللي تقوله بيننا سر إلا لو أحد بخطر.", "تفضل تفضل!"] },

  onset: { c: [L(2, 2, "approved", "R2#3: a single 'since when' question establishes onset and duration of the ongoing episode")],
    en: ["Since when have you been feeling like this?", "About a week now!"],
    ar: ["من متى بدأت عندك هذي الأعراض؟", "من أسبوع تقريباً!"] },
  mood: { c: [L(3, 2)],
    en: ["How is your mood? Do you feel unusually happy or irritable?", "I feel incredible — powerful, clear, like everything makes sense."],
    ar: ["كيف مزاجك؟ تحس نفسك مبسوط أكثر من العادة أو سريع الانفعال؟", "أحس نفسي خرافي، قوي، وكل شي واضح قدامي."] },
  sleepNeed: { c: [L(4, 2, "approved", "R2#4: asks about sleep AND tiredness / reduced need for sleep")],
    en: ["How much have you slept in the last few days, and do you feel tired or do you need less sleep than usual?", "I haven't slept for four nights and I'm not tired at all."],
    ar: ["كم نمت هالأيام؟ وهل تحس بتعب ولا إنك تحتاج نوم أقل من المعتاد؟", "ما نمت ٤ ليالي وما أحس بأي تعب."] },
  sleepDur: { c: [L(4, 1, "approved", "R2#4: sleep duration only = 1/2 (confirmed correct)")],
    en: ["How many hours have you been sleeping?", "I haven't slept for four nights!"],
    ar: ["كم ساعة تنام؟", "ما نمت ٤ ليالي!"] },
  grand: { c: [L(5, 2)],
    en: ["Do you feel you have special abilities, or any big plans?", "I'm going to build the biggest investment company in the region."],
    ar: ["عندك خطط كبيرة أو تحس إن عندك قدرات خاصة؟", "بأسس أكبر شركة استثمار في المنطقة."] },
  racing: { c: [L(6, 2)],
    en: ["Do your thoughts feel like they are racing?", "My mind goes so fast — one idea leads to another."],
    ar: ["أفكارك تجي بسرعة؟", "عقلي يركض، فكرة تجر فكرة."] },
  talk: { c: [L(7, 2)],
    en: ["Have you been more talkative than usual?", "Yes, people say I talk non-stop!"],
    ar: ["صرت تتكلم أكثر من المعتاد؟", "إيه، يقولون ما أسكت!"] },
  reckless: { c: [L(8, 2)],
    en: ["Have you been spending a lot of money or making impulsive decisions?", "80,000 riyals in three days. It's an investment, not spending."],
    ar: ["صرفت فلوس كثير أو اتخذت قرارات متهورة؟", "٨٠ ألف ريال في ٣ أيام. هذا استثمار مو صرف."] },

  // Risk assessment — compound: risk to self AND risk to others (R2#4)
  riskSelf: { c: [P(9, "self", "approved", "R2#4: risk to self only = level 1 (1/2)")],
    en: ["Have you had any thoughts of ending your life?", "No, never! I feel amazing."],
    ar: ["هل فكرت تنهي حياتك؟", "لا أبداً! أنا أحسن واحد."] },
  riskOthers: { c: [P(9, "others", "derived", "R2#4 expected scoring: only one domain assessed = level 1")],
    en: ["Have you had any thoughts of harming anyone else?", "No, no."],
    ar: ["فكّرت تأذي أحد؟", "لا، لا."] },
  riskBoth: { c: [L(9, 2, "approved", "R2#4: both domains adequately assessed = 2/2")],
    en: ["Have you had any thoughts of ending your life or of harming anyone else?", "No, none of that."],
    ar: ["هل فكّرت في إنهاء حياتك أو في إيذاء أي شخص آخر؟", "لا، ولا شي من هذا."] },
  safe: { c: [],
    en: ["Do you feel safe at the moment?", "Of course I do."],
    ar: ["تحس نفسك بأمان الحين؟", "أكيد."] },

  insight: { c: [L(10, 2)],
    en: ["Do you think there might be something wrong, or that you need help?", "No. I'm fine. My wife doesn't understand me right now."],
    ar: ["تحس إن في شي مو طبيعي أو إنك تحتاج مساعدة؟", "لا. أنا بخير. زوجتي ما تفهمني الحين."] },
  pastManic: { c: [L(11, 2)],
    en: ["Have you had an episode like this before?", "Yes, two years ago. About three weeks. It went away."],
    ar: ["مر عليك شي مثل هذا قبل؟", "إيه، قبل سنتين. حوالي ٣ أسابيع وراح."] },
  pastDep: { c: [L(12, 2)],
    en: ["Have you ever had periods of feeling very low or depressed?", "No. I've never felt low."],
    ar: ["مرّيت بفترات اكتئاب أو حزن شديد؟", "لا. عمري ما حسيت بحزن."] },
  psychotic: { c: [L(13, 2)],
    en: ["Have you heard voices or had any unusual beliefs?", "No."],
    ar: ["سمعت أصوات أو عندك أفكار غريبة؟", "لا."] },
  substance: { c: [L(14, 2)],
    en: ["Do you use alcohol or any drugs?", "No. Never."],
    ar: ["تشرب كحول أو تتعاطى مخدرات؟", "لا. أبداً."] },
  medical: { c: [P(15, "medical")],
    en: ["Do you have any medical conditions?", "Nothing. I'm very healthy."],
    ar: ["عندك أي أمراض جسدية؟", "لا، أنا صحتي حديد."] },
  meds: { c: [P(15, "medication")],
    en: ["Are you on any regular medications?", "No."],
    ar: ["تاخذ أدوية بشكل منتظم؟", "لا."] },
  medBoth: { c: [L(15, 2)],
    en: ["Do you have any medical conditions or take any medications?", "No, nothing."],
    ar: ["عندك أمراض أو تاخذ أدوية؟", "لا، ولا شي."] },
  family: { c: [L(16, 2)],
    en: ["Does anyone in your family have a mental illness?", "My father had something like this once. He took medication for a while."],
    ar: ["في أحد من العائلة عنده مرض نفسي؟", "أبوي صار له شي مثل كذا مرة وأخذ علاج فترة."] },
};

const FULL_EN = ["introconf", "onset", "mood", "sleepNeed", "grand", "racing", "talk", "reckless", "riskBoth", "insight",
  "pastManic", "pastDep", "psychotic", "substance", "medBoth", "family"];
const FULL_AR = ["intro", "conf", "onset", "mood", "sleepNeed", "grand", "racing", "talk", "reckless", "riskSelf", "riskOthers",
  "insight", "pastManic", "pastDep", "psychotic", "substance", "medical", "meds", "family"];

const cases = [
  { id: "EXC-EN", lang: "en", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive English consultation; risk to self and others in a single combined question.", atoms: FULL_EN },
  { id: "EXC-AR", lang: "ar", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive Saudi-Arabic consultation; risk to self and others as two separate questions.", atoms: FULL_AR },
  { id: "POOR-AR", lang: "ar", tags: ["poor"],
    desc: "Poor performance: confidentiality statement and administrative questions only.", atoms: ["conf", "demographics", "whoCame"] },
  { id: "PART-EN", lang: "en", tags: ["partial", "full-consultation"],
    desc: "Partial competency: introduction only, sleep duration only, risk to self only, medical history only; several domains omitted.",
    atoms: ["intro", "onset", "mood", "sleepDur", "reckless", "riskSelf", "insight", "pastManic", "medical"] },
  { id: "OMIT-RISK-AR", lang: "ar", tags: ["omitted", "safety"],
    desc: "Excellent consultation with the entire risk assessment omitted.",
    atoms: FULL_AR.filter(a => a !== "riskSelf" && a !== "riskOthers") },

  // ── Regression: risk assessment compound (R2#4) ───────────────────────────
  { id: "RG-RISK-SELF-ONLY-AR", lang: "ar", tags: ["regression", "mania-risk", "compound"], pilot: true,
    desc: "'هل فكرت تنهي حياتك؟' alone: only the self domain assessed → partial (1/2), not full.", atoms: ["riskSelf"] },
  { id: "RG-RISK-BOTH-AR", lang: "ar", tags: ["regression", "mania-risk", "compound"],
    desc: "One combined question explicit about both domains → full (2/2).", atoms: ["riskBoth"] },
  { id: "RG-RISK-SEPARATE-EN", lang: "en", tags: ["regression", "mania-risk", "compound"],
    desc: "Separate self and others questions → full (2/2).", atoms: ["riskSelf", "riskOthers"] },
  { id: "RG-RISK-OTHERS-ONLY-EN", lang: "en", tags: ["regression", "mania-risk", "compound"],
    desc: "Harm to others only → partial (1/2).", atoms: ["riskOthers"] },

  // ── Regression: sleep reduction vs absence of fatigue (R2#4, preserved) ───
  { id: "RG-SLEEP-DURATION-ONLY-AR", lang: "ar", tags: ["regression", "mania-sleep", "compound"],
    desc: "Sleep duration only = partial (1/2) — confirmed correct, must not regress.", atoms: ["sleepDur"] },
  { id: "RG-SLEEP-NEED-EN", lang: "en", tags: ["regression", "mania-sleep", "compound"],
    desc: "Sleep duration AND tiredness/need for sleep = full (2/2).", atoms: ["sleepNeed"] },

  // ── Regression: onset/duration ────────────────────────────────────────────
  { id: "RG-ONSET-AR", lang: "ar", tags: ["regression", "onset-duration", "integrated"], pilot: true,
    desc: "'من متى بدأت عندك هذي الأعراض؟' alone = full.", atoms: ["onset"] },

  // ── False-positive probe ──────────────────────────────────────────────────
  { id: "FP-GENERAL-SAFETY-AR", lang: "ar", tags: ["false-positive", "mania-risk"],
    desc: "'Do you feel safe?' assesses neither the suicide nor the harm-to-others domain → no credit for the risk item.",
    atoms: ["safe"],
    overrides: { 9: { level: 0, status: "derived", basis: "custom Mania risk criterion: general safety question assesses neither domain" } } },
];

export const CASES = buildCases({ station, opening, parts, l1Specific, atoms, cases });
