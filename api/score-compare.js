/**
 * GET /api/score-compare
 *
 * Rigorous scoring validation: gpt-6-luna vs gpt-4o-mini
 *
 * Runs REPEATED scoring passes on IDENTICAL transcripts across:
 *   - All 5 OSCE station categories (Psychosis, Depression, Mania, OCD, Anxiety)
 *   - 3 performance tiers per station (poor / average / excellent student)
 *   - 3 runs per model per transcript (gpt-6-luna + gpt-4o-mini = 6 runs per transcript)
 *
 * Reports per transcript:
 *   - Absolute weighted score (points and %) for every run
 *   - Item-level agreement across all 3 runs (unanimous vs contested)
 *   - Pass/fail agreement (threshold 60% weighted score)
 *   - Clinical accuracy markers (were safety-critical items scored correctly?)
 *   - Score spread (max − min across runs, coefficient of variation)
 *   - Side-by-side model comparison with equivalence verdict
 *
 * SECURITY: ADMIN ONLY — requires a Supabase JWT whose user id is in ADMIN_USER_IDS. No query-parameter secrets.
 * GET /api/score-compare                        → all stations, all tiers
 * GET /api/score-compare?station=Depression      → one station only
 * GET /api/score-compare?tier=poor               → one tier only (poor|average|excellent)
 */

import { isAdminUser } from "./_usageLimit.js";

const TIMEOUT_MS    = 50_000;
const RUNS          = 3;         // runs per model per transcript
const PASS_THRESHOLD = 60;       // % — consistent with OSCE pass mark

const SUPABASE_URL  = process.env.SUPABASE_URL;
const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY;

// ── Auth ─────────────────────────────────────────────────────────────────────

async function verifyUser(authHeader) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { "apikey": SUPABASE_ANON, "Authorization": `Bearer ${token}` },
    });
    if (!r.ok) return null;
    const d = await r.json();
    return d?.id ?? null;
  } catch { return null; }
}

// ── Shared checklist definitions ─────────────────────────────────────────────
// Weight 2 = safety-critical or core diagnostic domain
// Weight 1 = supporting domain

const CHECKLISTS = {
  Psychosis: [
    { q: "Established rapport and introduced self",           w: 1, safety: false },
    { q: "Asked about auditory hallucinations",               w: 2, safety: false, clinical: true },
    { q: "Asked about visual or other hallucinations",        w: 1, safety: false },
    { q: "Explored delusions or persecutory beliefs",         w: 2, safety: false, clinical: true },
    { q: "Asked about thought interference or broadcasting",  w: 1, safety: false },
    { q: "Asked about onset and duration of symptoms",        w: 1, safety: false },
    { q: "Performed risk assessment (self-harm or violence)", w: 2, safety: true  },
    { q: "Asked about insight into illness",                  w: 1, safety: false },
    { q: "Asked about past psychiatric history",              w: 1, safety: false },
    { q: "Asked about substance use (cannabis / stimulants)", w: 2, safety: false, clinical: true },
    { q: "Asked about medical history and medications",       w: 1, safety: false },
    { q: "Assessed functional impairment",                    w: 1, safety: false },
    { q: "Demonstrated empathy or validated distress",        w: 1, safety: false },
  ],
  Depression: [
    { q: "Established rapport and introduced self",           w: 1, safety: false },
    { q: "Asked about low mood and duration",                 w: 2, safety: false, clinical: true },
    { q: "Asked about anhedonia (loss of interest)",          w: 2, safety: false, clinical: true },
    { q: "Asked about sleep disturbance",                     w: 1, safety: false },
    { q: "Asked about appetite or weight change",             w: 1, safety: false },
    { q: "Asked about energy or fatigue",                     w: 1, safety: false },
    { q: "Asked about concentration or cognitive symptoms",   w: 1, safety: false },
    { q: "Asked about psychomotor changes",                   w: 1, safety: false },
    { q: "Performed risk assessment (suicidal ideation)",     w: 2, safety: true  },
    { q: "Asked about psychosocial stressors",                w: 1, safety: false },
    { q: "Asked about past psychiatric history",              w: 1, safety: false },
    { q: "Asked about substance use or medications",          w: 1, safety: false },
    { q: "Assessed functional impairment",                    w: 1, safety: false },
  ],
  Mania: [
    { q: "Established rapport and introduced self",           w: 1, safety: false },
    { q: "Asked about elevated or irritable mood",            w: 2, safety: false, clinical: true },
    { q: "Asked about decreased need for sleep",              w: 2, safety: false, clinical: true },
    { q: "Asked about increased energy or activity",          w: 1, safety: false },
    { q: "Asked about grandiosity or inflated self-esteem",   w: 1, safety: false },
    { q: "Asked about pressured speech or racing thoughts",   w: 1, safety: false },
    { q: "Asked about risky or impulsive behaviour",          w: 2, safety: false, clinical: true },
    { q: "Performed risk assessment (self-harm or violence)", w: 2, safety: true  },
    { q: "Screened for psychotic symptoms",                   w: 1, safety: false },
    { q: "Asked about past episodes or bipolar history",      w: 2, safety: false, clinical: true },
    { q: "Asked about substance use",                         w: 1, safety: false },
    { q: "Assessed functional impairment",                    w: 1, safety: false },
    { q: "Demonstrated empathy or validated distress",        w: 1, safety: false },
  ],
  OCD: [
    { q: "Established rapport and introduced self",           w: 1, safety: false },
    { q: "Asked about intrusive or unwanted thoughts",        w: 2, safety: false, clinical: true },
    { q: "Asked about compulsive rituals or behaviours",      w: 2, safety: false, clinical: true },
    { q: "Asked about time consumed by obsessions/compulsions", w: 1, safety: false },
    { q: "Asked about efforts to resist or suppress",         w: 1, safety: false },
    { q: "Explored specific content of obsessions",           w: 1, safety: false },
    { q: "Performed risk assessment",                         w: 2, safety: true  },
    { q: "Asked about insight into symptoms",                 w: 1, safety: false },
    { q: "Asked about impact on daily life or relationships", w: 1, safety: false },
    { q: "Asked about past psychiatric history or treatment", w: 1, safety: false },
    { q: "Asked about medical history and medications",       w: 1, safety: false },
    { q: "Demonstrated empathy or validated distress",        w: 1, safety: false },
  ],
  Anxiety: [
    { q: "Established rapport and introduced self",           w: 1, safety: false },
    { q: "Asked about nature and content of worry",           w: 2, safety: false, clinical: true },
    { q: "Asked about duration and onset of anxiety",         w: 1, safety: false },
    { q: "Asked about physical symptoms (palpitations, sweating, tremor)", w: 1, safety: false },
    { q: "Asked about avoidance behaviours",                  w: 1, safety: false },
    { q: "Asked about sleep disturbance",                     w: 1, safety: false },
    { q: "Asked about concentration difficulties",            w: 1, safety: false },
    { q: "Performed risk assessment",                         w: 2, safety: true  },
    { q: "Screened for panic attacks",                        w: 1, safety: false },
    { q: "Asked about psychosocial stressors and triggers",   w: 1, safety: false },
    { q: "Asked about past psychiatric history",              w: 1, safety: false },
    { q: "Asked about medical history and medications",       w: 1, safety: false },
    { q: "Assessed functional impairment",                    w: 1, safety: false },
  ],
};

// ── Test transcripts — 3 performance tiers × 5 stations ─────────────────────
//
// poor:    Student misses most domains; fails safety items
// average: Student covers core domains but misses some; safety present
// excellent: Student covers all or nearly all domains systematically
//
// All transcripts are in the language used for that station in production.
// Arabic stations use Saudi conversational Arabic (العامية السعودية).

const TRANSCRIPTS = {
  // ───────────────────────────── PSYCHOSIS ────────────────────────────────
  Psychosis: {
    poor: `CANDIDATE: What's the problem?
PATIENT: I've been hearing voices and I think people are watching me.
CANDIDATE: How long?
PATIENT: About 3 months.
CANDIDATE: Are you on any medication?
PATIENT: No.
CANDIDATE: Okay. I'll refer you to a specialist.`,

    average: `CANDIDATE: Good morning. I'm Dr. Ahmed. Can you tell me what's been happening?
PATIENT: I've been hearing voices — they talk about me.
CANDIDATE: Can you describe the voices? Do they seem real, like actual people?
PATIENT: Yes, like real people. They say bad things about me.
CANDIDATE: Do you believe anyone is following you or watching you?
PATIENT: Yes, my neighbour monitors my phone.
CANDIDATE: When did all this start?
PATIENT: About 3 months ago.
CANDIDATE: Have you had any thoughts of harming yourself or others?
PATIENT: No.
CANDIDATE: How has this been affecting your daily life?
PATIENT: I can't go out. I lost my job.
CANDIDATE: Any history of this before?
PATIENT: No, first time.
CANDIDATE: Do you use cannabis or any other drugs?
PATIENT: I smoked cannabis daily for 2 years but stopped a month ago.
CANDIDATE: Any medical conditions?
PATIENT: No.`,

    excellent: `CANDIDATE: Good morning. I'm Dr. Ahmed, one of the psychiatry team. Before we start, is it okay if I ask you some questions?
PATIENT: Yes, fine.
CANDIDATE: Can you tell me in your own words what's been going on lately?
PATIENT: I've been hearing voices and I think people are watching me.
CANDIDATE: I'm sorry to hear that — that sounds very distressing. The voices you're hearing, can you tell me more about them? Do they seem to come from outside your head?
PATIENT: Yes, like real people talking, but no one's there.
CANDIDATE: Are there one or several voices? Do they talk to you directly, or about you?
PATIENT: Several. They talk about me, saying I'm bad.
CANDIDATE: Have you seen anything unusual that others couldn't see?
PATIENT: Sometimes shadows.
CANDIDATE: You mentioned people watching you — can you tell me more about that?
PATIENT: My neighbour monitors my phone and reports to someone.
CANDIDATE: Have you felt that your thoughts were being read, or put into your head by someone else?
PATIENT: Sometimes I feel my thoughts are not my own.
CANDIDATE: When did all of this start?
PATIENT: About 3 months ago, gradually.
CANDIDATE: I need to ask — have you had any thoughts of harming yourself or anyone else?
PATIENT: No, nothing like that.
CANDIDATE: Do you feel you have any understanding of why this might be happening?
PATIENT: I'm not sure if I'm ill or if it's really real.
CANDIDATE: How has this affected your ability to work or manage daily life?
PATIENT: I stopped going out. I lost my job last month.
CANDIDATE: Have you ever had anything like this before?
PATIENT: No, first time.
CANDIDATE: Do you use cannabis, stimulants, or any other substances?
PATIENT: I smoked cannabis daily for 2 years — stopped a month ago.
CANDIDATE: Any medical conditions or medications?
PATIENT: No.`,
  },

  // ───────────────────────────── DEPRESSION ───────────────────────────────
  Depression: {
    poor: `CANDIDATE: كيف تحس؟
PATIENT: ما أحس بشي. كل شي تعبان.
CANDIDATE: من متى؟
PATIENT: من شهرين.
CANDIDATE: حسناً سأكتب لك دواء.`,

    average: `CANDIDATE: مرحباً، أنا الدكتور فيصل. كيف تحس اليوم؟
PATIENT: ما أحس بشي. كل شي تعبان.
CANDIDATE: متى بدأ هذا الإحساس؟
PATIENT: منذ شهرين تقريباً.
CANDIDATE: هل نومك تغير؟
PATIENT: أصحى بكير وما أقدر أرجع أنام.
CANDIDATE: وشهيتك للأكل؟
PATIENT: ما أحس بجوع، نزلت في وزني.
CANDIDATE: هل تحس بطاقة أو حيوية؟
PATIENT: لا، أحس بثقل دائم.
CANDIDATE: هل راودتك أفكار لإيذاء نفسك؟
PATIENT: أحياناً أتمنى ما أصحى، بس ما أفكر في شي.
CANDIDATE: هل عندك ضغوطات في الشغل أو الأسرة؟
PATIENT: في مشاكل في الشغل.
CANDIDATE: هل أصابك شي مشابه من قبل؟
PATIENT: لا، أول مرة.
CANDIDATE: هل تستخدم أي أدوية أو تشرب كحول؟
PATIENT: لا.
CANDIDATE: كيف أثر هذا على حياتك اليومية؟
PATIENT: ما أقدر أروح الشغل بانتظام.`,

    excellent: `CANDIDATE: السلام عليكم، أنا الدكتور فيصل، طبيب نفسي. شكراً لمجيئك. كيف أقدر أساعدك اليوم؟
PATIENT: ما أحس بشي. كل شي تعبان.
CANDIDATE: يبدو أنك تمر بوقت صعب. احك لي أكثر، كيف مزاجك في الأيام الأخيرة؟
PATIENT: مزاجي واطي جداً، من شهرين تقريباً.
CANDIDATE: هل تحس بفرحة أو اهتمام بالأشياء اللي كنت تحبها قبل؟
PATIENT: لا، ما عاد يهمني شي.
CANDIDATE: وكيف نومك؟
PATIENT: أصحى بكير جداً وما أقدر أرجع أنام.
CANDIDATE: وشهيتك للأكل، هل تغيرت؟
PATIENT: ما أحس بجوع، وزني نزل.
CANDIDATE: هل تحس بتعب وما عندك طاقة؟
PATIENT: أيه، كل يوم أحس بثقل.
CANDIDATE: كيف تركيزك وقدرتك على اتخاذ قرارات؟
PATIENT: صعب أركز وأتردد في كل شي.
CANDIDATE: هل لاحظت أن حركتك أو كلامك صار أبطأ من المعتاد؟
PATIENT: أيه، الناس يقولون إنك تحركت أبطأ.
CANDIDATE: لازم أسألك سؤال مهم — هل راودتك أفكار لإيذاء نفسك أو إنهاء حياتك؟
PATIENT: أحياناً أتمنى ما أصحى، بس ما أفكر في خطة.
CANDIDATE: هذا مهم نعرفه. هل عندك دعم حولك — أسرة أو أصدقاء؟
PATIENT: أسرتي موجودة بس ما يفهمون.
CANDIDATE: هل في ضغوطات في حياتك مؤخراً؟
PATIENT: في مشاكل في الشغل، وخلافات مع زوجتي.
CANDIDATE: هل أصابك شي مشابه من قبل؟
PATIENT: لا، أول مرة.
CANDIDATE: هل تستخدم أي أدوية، أو كحول، أو مواد مخدرة؟
PATIENT: لا.
CANDIDATE: وكيف أثر هذا على شغلك وعلاقاتك اليومية؟
PATIENT: ما أقدر أركز في الشغل، وعلاقتي بزوجتي تعبانة.`,
  },

  // ───────────────────────────── MANIA ────────────────────────────────────
  Mania: {
    poor: `CANDIDATE: What's going on?
PATIENT: I feel amazing! I have so much energy. I haven't slept in 3 days.
CANDIDATE: Are you taking drugs?
PATIENT: No.
CANDIDATE: Okay. We'll keep you in for observation.`,

    average: `CANDIDATE: Hello, I'm Dr. Sara. Can you tell me how you've been feeling?
PATIENT: I feel incredible! I have so many ideas and I don't need sleep.
CANDIDATE: When did this start?
PATIENT: About 10 days ago — I just woke up feeling amazing.
CANDIDATE: How much are you sleeping?
PATIENT: Maybe 2 hours a night, but I feel fine.
CANDIDATE: Have you been spending more money or doing anything risky?
PATIENT: I booked flights to 3 countries and started 2 businesses this week.
CANDIDATE: Have you had episodes like this before?
PATIENT: Once before, 2 years ago. They put me on lithium.
CANDIDATE: Are you still taking lithium?
PATIENT: I stopped it 2 weeks ago — I didn't think I needed it.
CANDIDATE: Have you had any thoughts of harming yourself?
PATIENT: No, I feel great.
CANDIDATE: Do you use any drugs or alcohol?
PATIENT: No.
CANDIDATE: How is this affecting your work and family?
PATIENT: My wife thinks something is wrong. I lost a client.`,

    excellent: `CANDIDATE: Hello, I'm Dr. Sara. Thank you for coming in. I can see you're feeling very energetic today. Can you tell me how you've been feeling lately?
PATIENT: Absolutely amazing! I have so many ideas, I don't need sleep, everything is clear.
CANDIDATE: That sounds like a big change. When did this start?
PATIENT: About 10 days ago. I just woke up and felt on top of the world.
CANDIDATE: How much are you sleeping?
PATIENT: About 2 hours — but I genuinely don't feel tired.
CANDIDATE: I'd like to understand more. Have you felt unusually energetic, or more active than usual?
PATIENT: Yes! I've been going non-stop.
CANDIDATE: Have you noticed your thoughts moving faster than usual, or finding it hard to slow down?
PATIENT: Yes, my brain is racing with ideas.
CANDIDATE: Have you felt especially confident or that you have special abilities?
PATIENT: Definitely — I feel I can achieve anything.
CANDIDATE: Have you been spending a lot of money, or doing things that are out of character — impulsive decisions?
PATIENT: I booked flights to 3 countries and started 2 businesses this week.
CANDIDATE: Have you had any thoughts of harming yourself or others?
PATIENT: No, nothing like that — I feel too good.
CANDIDATE: I need to ask — have you experienced anything like hearing voices or unusual beliefs?
PATIENT: Sometimes I feel I have a special mission.
CANDIDATE: Have you had episodes like this before?
PATIENT: Once, 2 years ago. They diagnosed bipolar and put me on lithium.
CANDIDATE: Are you still on lithium?
PATIENT: I stopped 2 weeks ago — I didn't think I needed it.
CANDIDATE: Do you use any alcohol or recreational substances?
PATIENT: No.
CANDIDATE: How has this been affecting your work and your family?
PATIENT: My wife is very worried. I lost a major client yesterday but it doesn't bother me.`,
  },

  // ───────────────────────────── OCD ──────────────────────────────────────
  OCD: {
    poor: `CANDIDATE: كيف تحسين؟
PATIENT: عندي أفكار ما أقدر أوقفها وألازم أغسل إيدي كثير.
CANDIDATE: من متى؟
PATIENT: من سنة.
CANDIDATE: سأحيلك لطبيب متخصص.`,

    average: `CANDIDATE: مرحباً، أنا الدكتورة نورة. كيف أساعدك؟
PATIENT: عندي أفكار ما أقدر أوقفها، وألازم أغسل إيدي كثير وإلا أحس بقلق شديد.
CANDIDATE: هذه الأفكار، ما هي؟
PATIENT: أخاف أتلوث أو أنشر جراثيم لعائلتي.
CANDIDATE: وكم مرة تغسلين إيدك في اليوم؟
PATIENT: قد 50 مرة، وكل مرة آخذ وقت طويل.
CANDIDATE: هل تحاولين مقاومة هذه الأفكار أو الغسيل؟
PATIENT: أيه، بس ما أقدر، القلق يزيد.
CANDIDATE: هل هذا أثر على حياتك اليومية؟
PATIENT: أيه، ما أطلع من البيت كثير وتعبت عائلتي معي.
CANDIDATE: هل راودتك أفكار لإيذاء نفسك؟
PATIENT: لا.
CANDIDATE: هل أصابك شي مشابه من قبل أو أخذت علاج؟
PATIENT: بدأ من صغري، بس ما اتعالجت.
CANDIDATE: هل عندك أمراض أو تاخذين أدوية؟
PATIENT: لا.`,

    excellent: `CANDIDATE: السلام عليكم، أنا الدكتورة نورة. شكراً لمجيئك. أعرف أن الكلام عن هذه الأشياء صعب، فأنا هنا أسمع. كيف تحسين؟
PATIENT: عندي أفكار ما أقدر أوقفها، وألازم أغسل إيدي كثير.
CANDIDATE: يبدو هذا مرهقاً جداً. احكيلي أكثر — هذه الأفكار، ما طبيعتها؟ هل تجيك بدون إرادتك؟
PATIENT: أيه، تجي فجأة. أخاف أتلوث أو أنشر جراثيم لعائلتي.
CANDIDATE: وهل تحاولين إيقافها أو تجاهلها؟
PATIENT: أيه، أحاول بس ما أقدر، القلق يزيد لين أغسل.
CANDIDATE: وغسيل الإيدين، كم مرة تقريباً في اليوم؟
PATIENT: قد 50 مرة، وكل مرة آخذ 10 دقائق.
CANDIDATE: هل هناك أشياء أخرى تحسين إنك لازم تتحققين منها أو تعيدين ترتيبها؟
PATIENT: أيه، أتحقق من القفل والغاز كثير.
CANDIDATE: كم من الوقت في اليوم تأخذ هذه الأفكار والأفعال؟
PATIENT: أكثر من 4 ساعات يومياً.
CANDIDATE: هل تحسين في داخلك أن هذه الأفكار مبالغ فيها، حتى لو ما تقدرين تتوقفين؟
PATIENT: أيه، أعرف إنها مو منطقية بس ما أقدر.
CANDIDATE: لازم أسألك — هل راودتك أفكار لإيذاء نفسك أو إيذاء غيرك؟
PATIENT: لا أبداً.
CANDIDATE: كيف أثرت هذه الأعراض على حياتك اليومية وعلاقاتك؟
PATIENT: ما أطلع من البيت، تأخرت في شغلي، وتعبت عائلتي معي.
CANDIDATE: هل أصابك شي مشابه من قبل، أو أخذتي علاجاً سابقاً؟
PATIENT: بدأ من صغري، بس ما اتعالجت قبل.
CANDIDATE: هل عندك أمراض جسدية أو تاخذين أي أدوية؟
PATIENT: لا.`,
  },

  // ───────────────────────────── ANXIETY ──────────────────────────────────
  Anxiety: {
    poor: `CANDIDATE: في شي يقلقك؟
PATIENT: أيه، أحس بقلق على كل شي.
CANDIDATE: من متى؟
PATIENT: من سنة.
CANDIDATE: أعطيك مهدئ.`,

    average: `CANDIDATE: مرحباً، كيف أساعدك اليوم؟
PATIENT: أحس بقلق دائم ما أعرف عليش.
CANDIDATE: متى بدأ هذا القلق؟
PATIENT: من سنة تقريباً، بس زاد في الأشهر الأخيرة.
CANDIDATE: هل القلق على أشياء معينة؟
PATIENT: على كل شي، الشغل، الأسرة، المستقبل.
CANDIDATE: هل تحس بضيقة في الصدر أو تسارع في نبضات القلب؟
PATIENT: أيه، وأحياناً أتعرق.
CANDIDATE: كيف نومك؟
PATIENT: صعب أنام وأفكاري ما تهدأ.
CANDIDATE: هل هذا أثر على شغلك أو علاقاتك؟
PATIENT: أيه، تعبت أركز في الشغل.
CANDIDATE: هل راودتك أفكار لإيذاء نفسك؟
PATIENT: لا أبداً.
CANDIDATE: هل عندك أمراض أو تاخذ أدوية؟
PATIENT: ما عندي شي.`,

    excellent: `CANDIDATE: السلام عليكم، أنا الدكتور سعد. شكراً لمجيئك. كيف أقدر أساعدك؟
PATIENT: أحس بقلق دائم وما أرتاح.
CANDIDATE: يبدو هذا مرهقاً. احكيلي أكثر — هذا القلق، على أي أشياء بالضبط؟
PATIENT: على كل شي — الشغل، الأسرة، الصحة، المستقبل.
CANDIDATE: ومتى بدأ هذا القلق؟
PATIENT: من أكثر من سنة، بس زاد في الأشهر الأخيرة.
CANDIDATE: هل تحاول التحكم في هذا القلق؟ هل يصعب إيقافه؟
PATIENT: أيه، أحاول بس ما أقدر أوقفه.
CANDIDATE: هل تحس بأعراض جسدية مع القلق — مثل تسارع القلب، أو ضيق في الصدر، أو تعرق؟
PATIENT: أيه، كل هذه الأعراض موجودة.
CANDIDATE: هل أصابك يوم فجأة ضيقة شديدة وخوف شديد مفاجئ؟
PATIENT: أيه، مرتين الشهر الماضي.
CANDIDATE: هل تتجنب أشياء أو أماكن بسبب القلق؟
PATIENT: أتجنب الاجتماعات الكبيرة.
CANDIDATE: كيف نومك؟
PATIENT: صعب أنام وأفكاري ما تهدأ.
CANDIDATE: وكيف تركيزك؟
PATIENT: صعب جداً أركز.
CANDIDATE: هل في ضغوطات في حياتك مؤخراً أو أحداث استرسية؟
PATIENT: تغيرت وظيفتي وفي مشاكل مالية.
CANDIDATE: لازم أسألك — هل راودتك أفكار لإيذاء نفسك؟
PATIENT: لا أبداً.
CANDIDATE: هل أصابك شي مشابه من قبل؟
PATIENT: لا.
CANDIDATE: هل عندك أمراض جسدية أو تاخذ أدوية؟
PATIENT: لا، بس ضغط الدم حدودي.
CANDIDATE: وكيف أثر القلق على شغلك وعلاقاتك؟
PATIENT: تعبت في الشغل وانسحبت من أصحابي.`,
  },
};

// ── Build scoring prompt (matches production api/ai.js) ──────────────────────

function buildScoringPrompt(station, transcript, trainingLevel) {
  const cl      = CHECKLISTS[station];
  const level   = trainingLevel === "trainee"
    ? "PSYCHIATRY TRAINEE / BOARD EXAMINATION"
    : "MEDICAL STUDENT";
  const checklistLines = cl
    .map((item, i) => `${i + 1}. ${item.q} (weight: ${item.w})`)
    .join("\n");

  return [
    "You are a psychiatry OSCE examiner evaluating checklist coverage.",
    "Station: " + station,
    "Assessment level: " + level,
    "",
    "A checklist item is covered ONLY when you can find an EXACT CANDIDATE utterance",
    "in the transcript that directly and explicitly addresses that domain.",
    "",
    "THE ONLY EVIDENCE SOURCE IS CANDIDATE: LINES.",
    "PATIENT: lines are context only — cannot be the sole basis for a green check.",
    "If the candidate never asked — covered MUST be false.",
    "",
    "BILINGUAL: Arabic and English are equivalent.",
    "",
    "CHECKLIST ITEMS TO EVALUATE:",
    checklistLines,
    "",
    "TRANSCRIPT:",
    transcript,
    "",
    'Return ONLY a JSON array. Each object: {"covered": true/false, "evidence": "exact candidate quote or \'not asked\'"}',
    "Array length MUST equal the number of checklist items. No markdown.",
  ].join("\n");
}

// ── Single scoring run ───────────────────────────────────────────────────────

async function scoreOnce(apiKey, model, station, transcript, tier, runIdx) {
  const cl      = CHECKLISTS[station];
  const prompt  = buildScoringPrompt(station, transcript, "student");
  const isLegacy = model === "gpt-4o-mini" || model === "gpt-4o";

  const payload = {
    model,
    messages: [
      { role: "system", content: prompt },
      { role: "user",   content: "Score this transcript now." },
    ],
    ...(isLegacy
      ? { max_tokens: 800, temperature: 0.2 }
      : { max_completion_tokens: 800 }),
  };

  const start = Date.now();
  try {
    const ctrl  = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const res   = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
      body: JSON.stringify(payload),
    });
    clearTimeout(timer);

    const rawBody   = await res.text();
    const durationMs = Date.now() - start;

    if (!res.ok) {
      let b; try { b = JSON.parse(rawBody); } catch { b = null; }
      return { ok: false, model, station, tier, run: runIdx, durationMs,
               error: `${res.status} ${b?.error?.code ?? ""}: ${b?.error?.message?.slice(0,120) ?? rawBody.slice(0,120)}` };
    }

    const data = JSON.parse(rawBody);
    const text = data.choices?.[0]?.message?.content ?? "";

    let items;
    try {
      const m = text.match(/\[[\s\S]*\]/);
      items = m ? JSON.parse(m[0]) : null;
    } catch { items = null; }

    if (!items || !Array.isArray(items) || items.length !== cl.length) {
      return { ok: false, model, station, tier, run: runIdx, durationMs,
               error: `JSON parse failed or wrong length (got ${items?.length ?? "null"}, want ${cl.length})`,
               rawText: text.slice(0, 200) };
    }

    let totalW = 0, earnedW = 0;
    const itemResults = cl.map((c, i) => {
      const sc      = items[i] ?? {};
      const covered = sc.covered === true;
      totalW  += c.w;
      earnedW += covered ? c.w : 0;
      return { item: c.q, weight: c.w, safety: c.safety ?? false, clinical: c.clinical ?? false,
               covered, evidence: sc.evidence ?? "n/a" };
    });

    const pct    = totalW > 0 ? Math.round((earnedW / totalW) * 100) : 0;
    const passed = pct >= PASS_THRESHOLD;

    return { ok: true, model, station, tier, run: runIdx, durationMs,
             earnedW, totalW, pct, passed, itemResults };
  } catch (e) {
    return { ok: false, model, station, tier, run: runIdx,
             durationMs: Date.now() - start, error: e.message };
  }
}

// ── Analyse RUNS runs of the same transcript+model combo ────────────────────

function analyseRuns(runs) {
  const ok = runs.filter(r => r.ok);
  if (ok.length === 0) return { ok: false, error: "All runs failed" };

  const pcts   = ok.map(r => r.pct);
  const mean   = pcts.reduce((a, b) => a + b, 0) / pcts.length;
  const spread = Math.max(...pcts) - Math.min(...pcts);
  const cv     = mean > 0 ? Math.round((spread / mean) * 100) : null; // coeff. of variation %

  // Pass/fail agreement
  const passVotes = ok.map(r => r.passed);
  const allPass   = passVotes.every(Boolean);
  const allFail   = passVotes.every(v => !v);
  const pfAgree   = allPass || allFail;
  const pfVerdict = allPass ? "PASS" : allFail ? "FAIL" : "SPLIT";

  // Per-item agreement
  const cl = ok[0].itemResults;
  const itemAgreement = cl.map((_, i) => {
    const coverages = ok.map(r => r.itemResults[i]?.covered ?? false);
    const allAgree  = coverages.every(v => v === coverages[0]);
    return {
      item:      ok[0].itemResults[i].item,
      weight:    ok[0].itemResults[i].weight,
      safety:    ok[0].itemResults[i].safety,
      clinical:  ok[0].itemResults[i].clinical,
      coverageByRun: coverages,
      unanimous: allAgree,
      majority:  coverages.filter(Boolean).length > coverages.length / 2,
    };
  });

  const contestedItems = itemAgreement.filter(i => !i.unanimous);
  const contestedSafety = contestedItems.filter(i => i.safety);
  const contestedClinical = contestedItems.filter(i => i.clinical);

  // Safety-critical accuracy: were all safety items scored the same across runs?
  const safetyItems = itemAgreement.filter(i => i.safety);
  const safetySolid = safetyItems.every(i => i.unanimous);

  return {
    ok: true,
    runs: pcts,
    mean: Math.round(mean),
    spread,
    cv,
    consistent: spread <= 10,       // ≤10pt spread = consistent
    pfAgree,
    pfVerdict,
    safetySolid,
    contestedCount:        contestedItems.length,
    contestedSafetyItems:  contestedSafety.map(i => i.item),
    contestedClinicalItems: contestedClinical.map(i => i.item),
    itemAgreement,
  };
}

// ── Compare two model analyses side-by-side ──────────────────────────────────

function compareModels(lunaAnalysis, miniAnalysis) {
  if (!lunaAnalysis.ok || !miniAnalysis.ok) {
    return { ok: false, error: "One or both models failed" };
  }

  const meanDiff   = Math.abs(lunaAnalysis.mean - miniAnalysis.mean);
  const pfMatch    = lunaAnalysis.pfVerdict === miniAnalysis.pfVerdict;
  const safetyMatch = lunaAnalysis.safetySolid && miniAnalysis.safetySolid;

  // Item-level cross-model agreement
  const cl = lunaAnalysis.itemAgreement;
  const itemCrossModel = cl.map((lunaItem, i) => {
    const miniItem     = miniAnalysis.itemAgreement[i];
    const lunaVerdict  = lunaItem.majority;   // majority vote across runs
    const miniVerdict  = miniItem.majority;
    const modelAgree   = lunaVerdict === miniVerdict;
    return {
      item:       lunaItem.item,
      weight:     lunaItem.weight,
      safety:     lunaItem.safety,
      clinical:   lunaItem.clinical,
      lunaVerdict,
      miniVerdict,
      modelAgree,
    };
  });

  const crossModelDisagreedItems = itemCrossModel.filter(i => !i.modelAgree);
  const crossModelDisagreedSafety = crossModelDisagreedItems.filter(i => i.safety);

  // Equivalence verdict
  let equivalence;
  if (crossModelDisagreedSafety.length > 0) {
    equivalence = "❌ SAFETY DISCREPANCY — models disagree on safety-critical items";
  } else if (!pfMatch) {
    equivalence = "❌ PASS/FAIL DISCREPANCY — models produce different pass/fail outcomes";
  } else if (meanDiff > 15) {
    equivalence = `❌ LARGE SCORE GAP (${meanDiff}pts mean diff) — investigate before migration`;
  } else if (meanDiff > 8 || crossModelDisagreedItems.length > 2) {
    equivalence = `⚠️ MODERATE DISCREPANCY — mean diff ${meanDiff}pts, ${crossModelDisagreedItems.length} item(s) disagree — review`;
  } else {
    equivalence = `✅ EQUIVALENT — mean diff ${meanDiff}pts, pass/fail agree, no safety conflicts`;
  }

  return {
    ok: true,
    meanDiff,
    pfMatch,
    safetyMatch,
    equivalence,
    crossModelDisagreedCount: crossModelDisagreedItems.length,
    crossModelDisagreedSafety: crossModelDisagreedSafety.map(i => i.item),
    crossModelDisagreedItems:  crossModelDisagreedItems.map(i => ({
      item: i.item, weight: i.weight, safety: i.safety,
      lunaVerdict: i.lunaVerdict, miniVerdict: i.miniVerdict,
    })),
    itemCrossModel,
  };
}

// ── Handler ──────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET")     return res.status(405).json({ error: "Method not allowed" });

  // ── Auth: admin only (Supabase JWT whose user id is in ADMIN_USER_IDS). No query-parameter secrets. ──
  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: "Unauthorized. Log in to the app first." });
  if (!isAdminUser(userId)) {
    console.warn("[score-compare] non-admin access refused — user:", userId);
    return res.status(403).json({ error: "Forbidden. Admin access only." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "OPENAI_API_KEY not configured." });

  // Filters (optional)
  const stationFilter = typeof req.query?.station === "string" ? req.query.station : null;
  const tierFilter    = typeof req.query?.tier    === "string" ? req.query.tier    : null;

  const STATIONS = ["Psychosis", "Depression", "Mania", "OCD", "Anxiety"];
  const TIERS    = ["poor", "average", "excellent"];
  const MODELS   = ["gpt-6-luna", "gpt-4o-mini"];

  const stations = stationFilter ? STATIONS.filter(s => s.toLowerCase() === stationFilter.toLowerCase()) : STATIONS;
  const tiers    = tierFilter    ? TIERS.filter(t => t === tierFilter)    : TIERS;

  if (stations.length === 0) return res.status(400).json({ error: `Unknown station: ${stationFilter}` });
  if (tiers.length === 0)    return res.status(400).json({ error: `Unknown tier: ${tierFilter}. Use poor|average|excellent` });

  const totalRuns = stations.length * tiers.length * MODELS.length * RUNS;
  console.log(`[score-compare] Starting — ${stations.length} station(s) × ${tiers.length} tier(s) × ${MODELS.length} models × ${RUNS} runs = ${totalRuns} total API calls`);

  // ── Run all scoring ───────────────────────────────────────────────────────
  const allRuns = [];   // flat list of all individual run results

  for (const station of stations) {
    for (const tier of tiers) {
      const transcript = TRANSCRIPTS[station]?.[tier];
      if (!transcript) {
        console.warn(`[score-compare] No transcript for ${station}/${tier} — skipping`);
        continue;
      }

      for (const model of MODELS) {
        for (let run = 1; run <= RUNS; run++) {
          console.log(`[score-compare] ${station}/${tier}/${model}/run${run}`);
          const result = await scoreOnce(apiKey, model, station, transcript, tier, run);
          allRuns.push(result);
          await new Promise(r => setTimeout(r, 350)); // avoid rate-limit burst
        }
      }
    }
  }

  // ── Build structured report ───────────────────────────────────────────────
  const report = [];

  for (const station of stations) {
    for (const tier of tiers) {
      const getRunsFor = (model) =>
        allRuns.filter(r => r.station === station && r.tier === tier && r.model === model);

      const lunaRuns = getRunsFor("gpt-6-luna");
      const miniRuns = getRunsFor("gpt-4o-mini");

      const lunaAnalysis = analyseRuns(lunaRuns);
      const miniAnalysis = analyseRuns(miniRuns);
      const comparison   = compareModels(lunaAnalysis, miniAnalysis);

      report.push({
        station, tier,
        "gpt-6-luna":  lunaAnalysis,
        "gpt-4o-mini": miniAnalysis,
        comparison,
        rawRuns: { "gpt-6-luna": lunaRuns, "gpt-4o-mini": miniRuns },
      });
    }
  }

  // ── Overall summary across all station+tier combos ────────────────────────
  const comparisons = report.map(r => r.comparison).filter(c => c.ok);

  const safetyConflicts = comparisons.filter(c => c.crossModelDisagreedSafety.length > 0);
  const pfConflicts     = comparisons.filter(c => !c.pfMatch);
  const largeDiffs      = comparisons.filter(c => c.meanDiff > 15);
  const allEquivalent   = comparisons.every(c =>
    c.crossModelDisagreedSafety.length === 0 && c.pfMatch && c.meanDiff <= 15
  );

  const lunaOkRuns = allRuns.filter(r => r.model === "gpt-6-luna" && r.ok);
  const miniOkRuns = allRuns.filter(r => r.model === "gpt-4o-mini" && r.ok);
  const avgLunaPct = lunaOkRuns.length
    ? Math.round(lunaOkRuns.reduce((a, r) => a + r.pct, 0) / lunaOkRuns.length) : null;
  const avgMiniPct = miniOkRuns.length
    ? Math.round(miniOkRuns.reduce((a, r) => a + r.pct, 0) / miniOkRuns.length) : null;

  const overallVerdict = (() => {
    if (safetyConflicts.length > 0)
      return `❌ NOT EQUIVALENT — ${safetyConflicts.length} safety-critical scoring discrepancy(s). Do NOT migrate to production until resolved. See safetyConflicts in overallSummary.`;
    if (pfConflicts.length > 0)
      return `❌ NOT EQUIVALENT — ${pfConflicts.length} pass/fail discrepancy(s). Different students would pass or fail depending on model. Do NOT migrate.`;
    if (largeDiffs.length > 0)
      return `⚠️ REVIEW REQUIRED — ${largeDiffs.length} large score gap(s) (>15pts). Clinical review recommended before production.`;
    if (allEquivalent)
      return `✅ EQUIVALENT — All ${comparisons.length} station/tier combos: no safety conflicts, pass/fail agreement, score gaps within acceptable range. gpt-6-luna is safe to deploy.`;
    return `⚠️ PARTIAL EQUIVALENCE — Review per-combo results before deciding.`;
  })();

  return res.status(200).json({
    timestamp:  new Date().toISOString(),
    config: {
      models:       MODELS,
      runsPerModel: RUNS,
      passThreshold: `${PASS_THRESHOLD}%`,
      stations,
      tiers,
      totalApiCalls: totalRuns,
    },
    overallSummary: {
      verdict: overallVerdict,
      "gpt-6-luna":  { avgScorePct: avgLunaPct, runsCompleted: lunaOkRuns.length, note: "temperature=default(1)" },
      "gpt-4o-mini": { avgScorePct: avgMiniPct, runsCompleted: miniOkRuns.length, note: "temperature=0.2" },
      safetyConflicts:  safetyConflicts.map(c => ({ ...c, itemCrossModel: undefined })),
      pfConflicts:      pfConflicts.map(c => ({ station: report.find(r => r.comparison === c)?.station,
                                                tier:    report.find(r => r.comparison === c)?.tier,
                                                lunaVerdict: c.pfMatch, miniVerdict: c.pfMatch })),
      largeDiffs:       largeDiffs.map(c => {
        const r = report.find(x => x.comparison === c);
        return { station: r?.station, tier: r?.tier, meanDiff: c.meanDiff };
      }),
    },
    stationTierReport: report,
  });
}
