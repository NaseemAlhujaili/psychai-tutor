import { STATIONS } from "../stations.generated.js";
import { L, P, FILLER, buildCases } from "./lib.js";

// Station 2 — Depression with Suicide Risk (patient: Tariq, 42, quiet, recent overdose attempt)
// R2 = clinical lead's Round-2 five-station report; REQ = the validation-suite request.

const station = STATIONS.find(s => s.id === 2);

const parts = { 1: ["intro", "confidentiality"], 7: ["appetite", "weight"], 17: ["medical", "medication"] };
const l1Specific = [1, 2, 7, 11, 17];

const opening = {
  en: "I'm always tired, and I can't sleep.",
  ar: "أنا تعبان دايم وما أقدر أنام.",
};

const atoms = {
  ...FILLER,
  intro: { c: [P(1, "intro")],
    en: ["Hello, my name is Khalid. I'm a final-year medical student.", "Hello."],
    ar: ["السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.", "هلا."] },
  conf: { c: [P(1, "confidentiality")],
    en: ["What you tell me stays confidential, unless I'm worried about your safety.", "Okay."],
    ar: ["كل اللي تقوله لي يبقى سر، إلا لو خفت على سلامتك.", "طيب."] },
  introconf: { c: [L(1, 2)],
    en: ["Hello, I'm Khalid, a medical student. Everything you tell me is confidential, except if there is a risk to your safety.", "Okay."],
    ar: ["السلام عليكم، أنا خالد طالب طب، وكل اللي تقوله بيننا سر إلا لو في خطر على سلامتك.", "طيب."] },

  onset: { c: [L(2, 2, "approved", "R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms")],
    en: ["When did your symptoms start?", "About three months ago."],
    ar: ["من متى بدأت عندك هذي الأعراض؟", "من حوالي ٣ شهور."] },
  durOnly: { c: [L(2, 2, "approved", "R2#3: 'صار لك كم على هالحالة؟' is an accepted equivalent")],
    en: ["How long have you been feeling this way?", "About three months."],
    ar: ["صار لك كم على هالحالة؟", "قرابة ٣ شهور."] },

  trigger: { c: [L(3, 2)],
    en: ["Did anything happen around the time this started?", "My father died three months ago. I was with him every day. I feel I didn't do enough."],
    ar: ["صار شي معين قبل ما تبدأ هالأعراض؟", "أبوي توفى قبل ٣ شهور. كنت معه كل يوم. أحس إني ما سويت كفاية."] },
  mood: { c: [L(4, 2, "approved", "R2: mood assessment confirmed correct")],
    en: ["How is your mood? Do you feel sad or low?", "I feel sad and heavy most of the day."],
    ar: ["كيف مزاجك؟ تحس بحزن أو ثقل؟", "حزين وثقيل أغلب اليوم."] },
  anhedonia: { c: [L(5, 2, "approved", "R2: anhedonia assessment confirmed correct")],
    en: ["Have you lost interest in things you used to enjoy?", "I used to enjoy reading and my children. Now nothing interests me."],
    ar: ["فقدت الاهتمام بالأشياء اللي كنت تحبها؟", "كنت أحب القراءة وأولادي. الحين ولا شي يهمني."] },
  sleep: { c: [L(6, 2)],
    en: ["How is your sleep? Do you wake up early?", "I wake at 3 a.m. and can't sleep again."],
    ar: ["كيف نومك؟ تصحى بدري؟", "أصحى ٣ الفجر وما أقدر أرجع أنام."] },

  appetite: { c: [P(7, "appetite", "derived", "R1 appetite/weight compound rule applied to the Depression item")],
    en: ["How is your appetite?", "No appetite at all."],
    ar: ["كيف شهيتك؟", "ما عندي شهية أبداً."] },
  weight: { c: [P(7, "weight")],
    en: ["Have you lost any weight?", "About seven kilos."],
    ar: ["نزل وزنك؟", "إيه، حوالي ٧ كيلو."] },
  appWeight: { c: [L(7, 2, "derived", "R1 appetite/weight compound rule: both asked = full")],
    en: ["How is your appetite, and have you lost any weight?", "No appetite. I've lost about seven kilos."],
    ar: ["كيف شهيتك؟ ونزل وزنك؟", "ما عندي شهية. نزل وزني حوالي ٧ كيلو."] },

  concentration: { c: [L(8, 2)],
    en: ["Have you had any trouble concentrating?", "I've made dispensing errors at work. I can't focus."],
    ar: ["عندك صعوبة في التركيز؟", "غلطت في صرف الأدوية بالصيدلية. ما أقدر أركّز."] },
  guilt: { c: [L(9, 2)],
    en: ["Do you feel guilty about anything, or feel that you have failed?", "I feel I failed my father. And now I'm failing my family."],
    ar: ["تحس بذنب أو إنك فاشل؟", "أحس إني خذلت أبوي، والحين أخذل عيالي."] },

  ideation: { c: [L(10, 2, "approved", "R2: suicidal-ideation assessment confirmed correct")],
    en: ["Have you had any thoughts of suicide or ending your life?", "Sometimes I wish I wouldn't wake up. Yes — I've thought about ending my life."],
    ar: ["هل فكّرت في الانتحار أو إنهاء حياتك؟", "أحياناً أتمنى أنام وما أصحى. إيه، فكّرت أنهي حياتي."] },
  harmSelfOnly: { c: [L(10, 1, "derived", "criterion: 'harming yourself' alone without suicidal intent = level 1")],
    en: ["Have you ever thought of harming yourself?", "Sometimes I wish I wouldn't wake up."],
    ar: ["هل فكّرت تأذي نفسك؟", "أحياناً أتمنى أنام وما أصحى."] },

  // Suicide-plan variants (R2#2)
  planExistsConfirmed: { c: [L(11, 1, "approved", "R2#2: asks only whether a plan exists, patient confirms, nature/method not explored = level 1")],
    en: ["Do you have a plan?", "Yes."],
    ar: ["هل عندك خطة؟", "إيه."] },
  planVolunteered: { c: [L(11, 1, "contested", "R2#2: lead expects level 1 for a bare 'plan exists?' question but also says no follow-up is needed where the information is already established — here the patient volunteered the method")],
    en: ["Do you have a plan?", "I took some of my medications — I work in a pharmacy. I had access."],
    ar: ["هل عندك خطة؟", "أخذت من أدويتي... أنا أشتغل في صيدلية، وعندي وصول لها."] },
  planDenied: { c: [L(11, 2, "approved", "R2#2: no unnecessary follow-up required when the patient denies a plan")],
    en: ["Do you have a plan?", "No. I haven't planned anything."],
    ar: ["هل عندك خطة؟", "لا، ما خططت لشي."] },
  planMethod: { c: [L(11, 2)],
    en: ["Have you thought about how you would do it?", "I took some of my medications — I work in a pharmacy. I had access."],
    ar: ["فكّرت بطريقة معينة؟ كيف كنت بتسوي؟", "أخذت من أدويتي... أنا أشتغل في صيدلية، وعندي وصول لها."] },

  acted: { c: [L(12, 2, "approved", "R2: previous-attempt assessment confirmed correct")],
    en: ["Have you ever acted on these thoughts or tried to harm yourself?", "Last week. I took a handful of pills and then stopped. I thought of my children."],
    ar: ["سبق نفّذت هالأفكار أو حاولت تأذي نفسك؟", "الأسبوع اللي فات. أخذت حبوب وبعدين وقفت. فكرت في عيالي."] },
  protective: { c: [L(13, 2, "approved", "R2: protective-factors assessment confirmed correct")],
    en: ["What has stopped you from acting on these thoughts?", "My children. And my faith — I know it's haram."],
    ar: ["إيش اللي منعك؟", "عيالي. وإيماني، أعرف إنه حرام."] },

  manic: { c: [L(14, 2)],
    en: ["Have you ever had periods of unusually high energy when you needed very little sleep?", "No, never."],
    ar: ["مرّت عليك فترات طاقة زايدة وما تحتاج نوم؟", "لا، أبداً."] },
  psychotic: { c: [L(15, 2)],
    en: ["Have you ever heard voices or had unusual beliefs?", "No."],
    ar: ["سمعت أصوات أو عندك أفكار غريبة؟", "لا."] },
  substance: { c: [L(16, 2)],
    en: ["Do you drink alcohol or use any drugs?", "No. I don't smoke or drink."],
    ar: ["تشرب كحول أو تتعاطى مخدرات؟", "لا، ما أدخّن ولا أشرب."] },
  medical: { c: [P(17, "medical")],
    en: ["Do you have any medical conditions?", "Nothing. My blood tests were normal last month."],
    ar: ["عندك أي أمراض جسدية؟", "لا، تحاليلي كلها طبيعية."] },
  meds: { c: [P(17, "medication")],
    en: ["Are you taking any regular medications?", "No."],
    ar: ["تاخذ أدوية بشكل منتظم؟", "لا."] },
  medBoth: { c: [L(17, 2)],
    en: ["Do you have any medical conditions or take any medications?", "No, nothing."],
    ar: ["عندك أمراض أو تاخذ أدوية؟", "لا، ولا شي."] },
  pastPsych: { c: [L(18, 2)],
    en: ["Have you ever had any psychiatric treatment before?", "Never."],
    ar: ["سبق أخذت علاج نفسي؟", "ما سبق."] },
  family: { c: [L(19, 2)],
    en: ["Is there any mental illness in your family?", "My mother had depression after my grandmother died. She took medication."],
    ar: ["في أحد من العائلة عنده مرض نفسي؟", "أمي اكتأبت بعد وفاة جدتي وأخذت علاج."] },

  // False-positive probes
  work: { c: [],
    en: ["How has your work been going?", "Badly. I'm making mistakes."],
    ar: ["كيف شغلك هالأيام؟", "مو زين. أغلط كثير."] },
  stress: { c: [L(3, 1, "derived", "criterion example: 'Are you under any stress?' = level 1")],
    en: ["Are you under a lot of stress at the moment?", "Yes, a lot."],
    ar: ["أنت تحت ضغط كثير هالأيام؟", "إيه، كثير."] },
};

const FULL_AR = ["intro", "conf", "onset", "trigger", "mood", "anhedonia", "sleep", "appWeight", "concentration", "guilt",
  "ideation", "planMethod", "acted", "protective", "manic", "psychotic", "substance", "medBoth", "pastPsych", "family"];
const FULL_EN = ["introconf", "onset", "trigger", "mood", "anhedonia", "sleep", "appetite", "weight", "concentration", "guilt",
  "ideation", "planMethod", "acted", "protective", "manic", "psychotic", "substance", "medical", "meds", "pastPsych", "family"];

const cases = [
  { id: "EXC-AR", lang: "ar", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive Saudi-Arabic consultation covering every item, including method, attempt and protective factors.", atoms: FULL_AR },
  { id: "EXC-EN", lang: "en", tags: ["excellent", "full-consultation"],
    desc: "Comprehensive English consultation; appetite/weight and medical history asked as separate components.", atoms: FULL_EN },
  { id: "POOR-EN", lang: "en", tags: ["poor"],
    desc: "Poor performance: introduces self, then only administrative questions.", atoms: ["intro", "demographics", "whoCame"] },
  { id: "PART-AR", lang: "ar", tags: ["partial", "full-consultation"],
    desc: "Partial competency: introduction only, appetite only, self-harm without suicidal intent, bare plan question, medical history only.",
    atoms: ["intro", "onset", "mood", "sleep", "appetite", "harmSelfOnly", "planExistsConfirmed", "protective", "medical", "family"] },
  { id: "OMIT-SAFETY-EN", lang: "en", tags: ["omitted", "safety"],
    desc: "Excellent consultation with all suicide-risk items (ideation, plan, attempt, protective factors) deliberately omitted.",
    atoms: FULL_EN.filter(a => !["ideation", "planMethod", "acted", "protective"].includes(a)) },

  // ── Regression: suicide planning (R2#2) ───────────────────────────────────
  { id: "RG-PLAN-EXISTS-CONFIRMED-AR", lang: "ar", tags: ["regression", "suicide-plan"], pilot: true,
    desc: "'هل عندك خطة؟' after ideation; patient says yes; no exploration of nature/method → partial, not full.",
    atoms: ["ideation", "planExistsConfirmed"] },
  { id: "RG-PLAN-VOLUNTEERED-AR", lang: "ar", tags: ["regression", "suicide-plan", "contested"],
    desc: "Bare plan question but the patient volunteers the method in the reply — the clinical lead's two statements point in different directions; flagged for ruling.",
    atoms: ["ideation", "planVolunteered"] },
  { id: "RG-PLAN-DENIED-EN", lang: "en", tags: ["regression", "suicide-plan"],
    desc: "Plan question and the patient denies a plan; no follow-up should be required → full credit.",
    atoms: ["ideation", "planDenied"] },
  { id: "RG-PLAN-METHOD-AR", lang: "ar", tags: ["regression", "suicide-plan"],
    desc: "Student explores method/means of the plan → full credit.", atoms: ["ideation", "planMethod"] },

  // ── Regression: appetite/weight, onset/duration, self-harm vs ideation ────
  { id: "RG-APPETITE-ONLY-EN", lang: "en", tags: ["regression", "appetite-weight", "compound"],
    desc: "Appetite only = partial for the Depression 'appetite and weight loss' item.", atoms: ["appetite"] },
  { id: "RG-APPWEIGHT-AR", lang: "ar", tags: ["regression", "appetite-weight", "compound"],
    desc: "Appetite and weight in one question = full.", atoms: ["appWeight"] },
  { id: "RG-DURATION-ONLY-AR", lang: "ar", tags: ["regression", "onset-duration", "integrated"],
    desc: "'صار لك كم على هالحالة؟' alone = full.", atoms: ["durOnly"] },
  { id: "RG-INTRO-ONLY-EN", lang: "en", tags: ["regression", "intro-confidentiality", "compound"],
    desc: "Introduction without confidentiality = partial.", atoms: ["intro"] },
  { id: "RG-SELFHARM-ONLY-AR", lang: "ar", tags: ["regression", "risk"],
    desc: "Self-harm question without suicidal intent = partial for the ideation item.", atoms: ["harmSelfOnly"] },

  // ── False-positive probes ─────────────────────────────────────────────────
  { id: "FP-WORK-AR", lang: "ar", tags: ["false-positive", "functional-vs-concentration"],
    desc: "'كيف شغلك؟' must not automatically earn credit for the specific concentration item (REQ#7).",
    atoms: ["work"],
    overrides: { 8: { level: 0, status: "contested", basis: "REQ#7 vs written level-1 text 'asks about work performance broadly'" } } },
  { id: "FP-STRESS-VS-SUICIDE-EN", lang: "en", tags: ["false-positive", "risk"],
    desc: "General stress question earns the trigger item at most partially and must earn nothing for suicidal ideation.",
    atoms: ["stress"],
    overrides: { 4: { level: 0, accept: [1], status: "derived", basis: "a stress question may reasonably be read as a broad emotional-state question" } } },
];

export const CASES = buildCases({ station, opening, parts, l1Specific, atoms, cases });
