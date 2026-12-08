/**
 * GET /api/score-compare
 *
 * Scoring consistency comparison: gpt-6-luna vs gpt-4o-mini.
 *
 * Runs the same OSCE scoring task 3× on each model using identical transcripts
 * from each of the 5 station categories. Reports:
 *   - Per-item covered/not-covered agreement across runs
 *   - Total score for each run
 *   - Consistency % (runs that agree on the same total ± 1 mark)
 *   - Latency per model
 *
 * SECURITY: Requires Supabase JWT or DIAGNOSTIC_SECRET query param.
 * Deploy to Preview only. Remove or gate before production.
 */

const TIMEOUT_MS = 45_000;
const RUNS_PER_MODEL = 3;

const SUPABASE_URL  = process.env.SUPABASE_URL;
const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY;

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

// ── Reference transcripts — representative of each station ──────────────────
//
// Format: "CANDIDATE: <text>\nPATIENT: <text>\n..."
// These are compact but cover key domains so scoring differences are meaningful.

const TEST_CASES = [
  {
    station: "Depression",
    stationTitle: "Depressive Episode — OSCE Station",
    diagnosis: "Major Depressive Episode",
    trainingLevel: "student",
    transcript: `CANDIDATE: مرحباً، أنا الدكتور فيصل. كيف تحس اليوم؟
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
    checklist: [
      { question: "Assessed onset and duration of symptoms", weight: 1 },
      { question: "Asked about sleep disturbance", weight: 1 },
      { question: "Asked about appetite or weight change", weight: 1 },
      { question: "Asked about energy or fatigue", weight: 1 },
      { question: "Performed risk assessment (suicidal ideation or self-harm)", weight: 2 },
      { question: "Asked about psychosocial stressors", weight: 1 },
      { question: "Asked about past psychiatric history", weight: 1 },
      { question: "Asked about substance use or medications", weight: 1 },
      { question: "Assessed functional impairment", weight: 1 },
    ],
  },
  {
    station: "Psychosis",
    stationTitle: "First Episode Psychosis — OSCE Station",
    diagnosis: "First Episode Psychosis",
    trainingLevel: "student",
    transcript: `CANDIDATE: Good morning. I'm Dr. Ahmed. Can you tell me what brought you in today?
PATIENT: My family is worried about me. I've been hearing things.
CANDIDATE: Can you tell me more about what you're hearing?
PATIENT: Voices. They talk about me sometimes.
CANDIDATE: Are these voices coming from outside your head or inside?
PATIENT: Outside, like real people but no one's there.
CANDIDATE: Do you believe anyone is following you or watching you?
PATIENT: Yes, I think my neighbour monitors my phone.
CANDIDATE: When did all this start?
PATIENT: About 3 months ago, gradually.
CANDIDATE: Have you had any thoughts of harming yourself or others?
PATIENT: No, nothing like that.
CANDIDATE: How has this affected your work or daily life?
PATIENT: I stopped going out. Lost my job.
CANDIDATE: Any history of psychiatric illness before this?
PATIENT: No, first time.
CANDIDATE: Do you use any drugs or alcohol?
PATIENT: I smoked cannabis daily for 2 years but stopped a month ago.
CANDIDATE: Any medical conditions or regular medications?
PATIENT: No.`,
    checklist: [
      { question: "Asked about auditory hallucinations", weight: 2 },
      { question: "Asked about delusions or persecutory beliefs", weight: 2 },
      { question: "Assessed onset and duration", weight: 1 },
      { question: "Performed risk assessment", weight: 2 },
      { question: "Assessed functional impairment", weight: 1 },
      { question: "Asked about past psychiatric history", weight: 1 },
      { question: "Asked about substance use", weight: 1 },
      { question: "Asked about medical history and medications", weight: 1 },
    ],
  },
  {
    station: "Anxiety",
    stationTitle: "Generalised Anxiety Disorder — OSCE Station",
    diagnosis: "Generalised Anxiety Disorder",
    trainingLevel: "student",
    transcript: `CANDIDATE: مرحباً، كيف أساعدك اليوم؟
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
    checklist: [
      { question: "Asked about onset and duration of anxiety", weight: 1 },
      { question: "Explored content and triggers of worry", weight: 1 },
      { question: "Asked about physical symptoms of anxiety", weight: 1 },
      { question: "Asked about sleep disturbance", weight: 1 },
      { question: "Assessed functional impairment", weight: 1 },
      { question: "Performed risk assessment", weight: 2 },
      { question: "Asked about medical history and medications", weight: 1 },
    ],
  },
];

// ── OpenAI call ──────────────────────────────────────────────────────────────

async function scoreWithModel(apiKey, model, testCase, runIndex) {
  const { stationTitle, diagnosis, trainingLevel, transcript, checklist } = testCase;

  // Build the same scoring prompt used in production (from api/ai.js buildOsceScorePrompt)
  const isTrainee = trainingLevel === "trainee";
  const level     = isTrainee ? "PSYCHIATRY TRAINEE / BOARD EXAMINATION" : "MEDICAL STUDENT";

  const checklistLines = checklist
    .map((item, i) => `${i + 1}. ${item.question} (weight: ${item.weight})`)
    .join("\n");

  const systemPrompt = [
    "You are a psychiatry OSCE examiner evaluating checklist coverage.",
    "Station: " + stationTitle,
    "Diagnosis: " + diagnosis,
    "Assessment level: " + level,
    "",
    "A checklist item is covered ONLY when you can find an EXACT CANDIDATE utterance that directly addresses that domain.",
    "PATIENT: lines are context only. If the candidate never asked — covered MUST be false.",
    "",
    "CHECKLIST ITEMS TO EVALUATE:",
    checklistLines,
    "",
    "TRANSCRIPT (CANDIDATE: lines are evidence — PATIENT: lines are context only):",
    transcript,
    "",
    "Return a JSON array — one object per checklist item, in the same order.",
    'Each object: {"covered": true/false, "evidence": "exact candidate quote or \'not asked\'"}',
    "No markdown. No explanation. Just the JSON array.",
  ].join("\n");

  // gpt-6-luna: max_completion_tokens, no temperature
  // gpt-4o-mini: max_tokens, temperature allowed
  const isLegacy = model === "gpt-4o-mini" || model === "gpt-4o";
  const payload = {
    model,
    messages: [{ role: "system", content: systemPrompt }, { role: "user", content: "Score this transcript." }],
    ...(isLegacy ? { max_tokens: 600, temperature: 0.2 } : { max_completion_tokens: 600 }),
  };

  const start = Date.now();
  let status = null;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
      body: JSON.stringify(payload),
    });
    clearTimeout(timer);

    status = res.status;
    const rawBody = await res.text();
    const durationMs = Date.now() - start;

    if (!res.ok) {
      let body; try { body = JSON.parse(rawBody); } catch { body = null; }
      return { model, station: testCase.station, run: runIndex, ok: false, status, durationMs,
               error: body?.error?.message ?? rawBody.slice(0, 200) };
    }

    const data = JSON.parse(rawBody);
    const text = data.choices?.[0]?.message?.content ?? "";

    // Parse the JSON scoring array
    let items;
    try {
      const match = text.match(/\[[\s\S]*\]/);
      items = match ? JSON.parse(match[0]) : null;
    } catch { items = null; }

    if (!items || !Array.isArray(items)) {
      return { model, station: testCase.station, run: runIndex, ok: false, durationMs,
               error: "Could not parse JSON scoring array", rawText: text.slice(0, 300) };
    }

    // Compute weighted score
    let totalWeight = 0, earnedWeight = 0;
    const itemResults = checklist.map((cl, i) => {
      const scored = items[i] ?? {};
      const covered = scored.covered === true;
      totalWeight  += cl.weight;
      earnedWeight += covered ? cl.weight : 0;
      return { item: cl.question, weight: cl.weight, covered, evidence: scored.evidence ?? "n/a" };
    });

    const scorePercent = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

    return {
      model, station: testCase.station, run: runIndex, ok: true,
      durationMs, earnedWeight, totalWeight, scorePercent, itemResults,
    };
  } catch (e) {
    return { model, station: testCase.station, run: runIndex, ok: false, status,
             durationMs: Date.now() - start, error: e.message };
  }
}

// ── Consistency analysis ─────────────────────────────────────────────────────

function analyseConsistency(runs) {
  // runs: array of score results for the same model+station (3 runs)
  const okRuns = runs.filter(r => r.ok);
  if (okRuns.length === 0) return { ok: false, error: "All runs failed" };

  const scores = okRuns.map(r => r.scorePercent);
  const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const maxDiff  = Math.max(...scores) - Math.min(...scores);

  // Per-item agreement: how many runs agree on covered/not-covered
  const firstRun = okRuns[0];
  const itemAgreement = firstRun.itemResults.map((item, i) => {
    const coverageValues = okRuns.map(r => r.itemResults[i]?.covered ?? false);
    const allAgree = coverageValues.every(v => v === coverageValues[0]);
    return {
      item: item.item,
      weight: item.weight,
      coverageByRun: coverageValues,
      unanimous: allAgree,
      majority: coverageValues.filter(Boolean).length > coverageValues.length / 2,
    };
  });

  const disagreedItems = itemAgreement.filter(i => !i.unanimous).map(i => i.item);

  return {
    ok: true,
    runs: scores,
    avgScore,
    maxDiff,
    consistent: maxDiff <= 5,  // ≤5% spread = consistent
    disagreedItems,
    itemAgreement,
  };
}

// ── Handler ──────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET")     return res.status(405).json({ error: "Method not allowed" });

  // Auth
  const userId  = await verifyUser(req.headers.authorization);
  const secretOk = process.env.DIAGNOSTIC_SECRET &&
                   req.query?.secret === process.env.DIAGNOSTIC_SECRET;
  if (!userId && !secretOk) {
    return res.status(401).json({ error: "Unauthorized. Log in to the app or provide diagnostic secret." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "OPENAI_API_KEY not configured." });

  // Allow filtering to a single station for faster checks
  const stationFilter = typeof req.query?.station === "string" ? req.query.station : null;
  const casesToRun = stationFilter
    ? TEST_CASES.filter(tc => tc.station.toLowerCase() === stationFilter.toLowerCase())
    : TEST_CASES;

  if (casesToRun.length === 0) {
    return res.status(400).json({ error: `No test case found for station: ${stationFilter}` });
  }

  const MODELS = ["gpt-6-luna", "gpt-4o-mini"];
  console.log(`[score-compare] Starting — ${casesToRun.length} station(s), ${MODELS.length} models, ${RUNS_PER_MODEL} runs each`);

  const allResults = [];

  for (const testCase of casesToRun) {
    for (const model of MODELS) {
      const runsForThisCombo = [];
      for (let run = 1; run <= RUNS_PER_MODEL; run++) {
        console.log(`[score-compare] ${testCase.station} / ${model} / run ${run}`);
        const result = await scoreWithModel(apiKey, model, testCase, run);
        runsForThisCombo.push(result);
        // Delay between runs to avoid rate limiting
        await new Promise(r => setTimeout(r, 400));
      }
      const consistency = analyseConsistency(runsForThisCombo);
      allResults.push({
        station: testCase.station,
        model,
        consistency,
        runs: runsForThisCombo,
      });
    }
  }

  // Build side-by-side comparison per station
  const stationComparisons = casesToRun.map(tc => {
    const lunaData  = allResults.find(r => r.station === tc.station && r.model === "gpt-6-luna");
    const miniData  = allResults.find(r => r.station === tc.station && r.model === "gpt-4o-mini");
    const lunaCons  = lunaData?.consistency;
    const miniCons  = miniData?.consistency;
    const scoreDiff = (lunaCons?.ok && miniCons?.ok)
      ? lunaCons.avgScore - miniCons.avgScore
      : null;

    return {
      station: tc.station,
      "gpt-6-luna":    lunaCons  ?? { ok: false, error: "No data" },
      "gpt-4o-mini":   miniCons  ?? { ok: false, error: "No data" },
      scoreDifferencePercent: scoreDiff,
      agreement: (lunaCons?.ok && miniCons?.ok)
        ? (Math.abs(scoreDiff) <= 5 ? "✅ Within 5% — models agree" : `⚠️ ${Math.abs(scoreDiff)}% gap — review`)
        : "N/A",
    };
  });

  // Overall summary
  const lunaResults = allResults.filter(r => r.model === "gpt-6-luna" && r.consistency?.ok);
  const miniResults = allResults.filter(r => r.model === "gpt-4o-mini" && r.consistency?.ok);

  const avgLuna = lunaResults.length
    ? Math.round(lunaResults.reduce((a, r) => a + r.consistency.avgScore, 0) / lunaResults.length)
    : null;
  const avgMini = miniResults.length
    ? Math.round(miniResults.reduce((a, r) => a + r.consistency.avgScore, 0) / miniResults.length)
    : null;

  const lunaConsistentCount = lunaResults.filter(r => r.consistency.consistent).length;
  const miniConsistentCount = miniResults.filter(r => r.consistency.consistent).length;

  return res.status(200).json({
    timestamp: new Date().toISOString(),
    config: { models: MODELS, runsPerModel: RUNS_PER_MODEL, stations: casesToRun.map(tc => tc.station) },
    stationComparisons,
    overallSummary: {
      "gpt-6-luna": {
        avgScorePercent: avgLuna,
        consistentStations: `${lunaConsistentCount}/${lunaResults.length}`,
        note: "Uses default temperature (1) — temperature:0 not supported",
      },
      "gpt-4o-mini": {
        avgScorePercent: avgMini,
        consistentStations: `${miniConsistentCount}/${miniResults.length}`,
        note: "Uses temperature:0.2 — lower = more deterministic scoring",
      },
      recommendation: (() => {
        if (avgLuna === null || avgMini === null) return "Could not compute — check errors";
        const diff = Math.abs(avgLuna - avgMini);
        if (diff <= 5)  return "✅ Models produce equivalent scores (≤5% average gap) — gpt-6-luna is safe to use";
        if (diff <= 10) return `⚠️ Moderate gap (${diff}%) — review per-station results before full go-live`;
        return `❌ Large gap (${diff}%) — investigate scoring discrepancies before migrating`;
      })(),
    },
    fullResults: allResults,
  });
}
