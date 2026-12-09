/**
 * Corpus builder for the clinical validation suite.
 *
 * Expected competency levels are NOT taken from the evaluator. They are derived here from
 * what each scripted student question is declared (by the clinical author) to demonstrate,
 * combined using the approved rubric rules:
 *
 *   - direct credit      L(item, level)        a single question that earns that level on its own
 *   - component credit   P(item, "part")       one component of a compound item;
 *                                              all components present → 2, some → 1, none → 0
 *   - an item's level    = max(direct credits, component rule)
 *
 * Each expectation carries a `status` so the report can separate firm results from questions
 * that need clinical sign-off:
 *
 *   approved   an explicit ruling from the clinical lead (cited in `basis`)
 *   derived    a direct application of the written rubric criterion
 *   contested  the written criterion and a stated clinical principle/ruling disagree, or the
 *              clinical lead asked for review — the expectation follows the stated principle
 *              and a mismatch is reported as REVIEW, not FAIL
 *
 * `accept` (optional array of extra acceptable levels) is used only where the rubric is
 * genuinely tolerant (e.g. a collateral item that either 0 or 1 would be defensible for).
 */

export const L = (item, level, status = "derived", basis = "") => ({ item, level, status, basis });
export const P = (item, part, status = "derived", basis = "") => ({ item, part, status, basis });

const LANG_KEYS = new Set(["en", "ar", "mx"]);

function combineStatus(credits) {
  if (credits.length === 0) return "derived";
  if (credits.some(c => c.status === "contested")) return "contested";
  if (credits.every(c => c.status === "approved")) return "approved";
  return "derived";
}

/**
 * @param {object} cfg
 * @param {object} cfg.station     { id, category, checklist:[{question,weight}] } (generated from App.jsx)
 * @param {{en:string,ar:string}} cfg.opening  patient's opening line
 * @param {object} cfg.parts       { [itemNo]: ["partA","partB"] } compound items
 * @param {number[]} cfg.l1Specific item numbers whose written Level-1 text is component-specific
 *                                 (all other items have a "broad question" Level-1 definition)
 * @param {object} cfg.atoms       { key: { c:[credits], en:[q,a], ar:[q,a], mx?:[q,a] } }
 * @param {object[]} cfg.cases     [{ id, lang, tags, desc, atoms:[refs], overrides?, pilot? }]
 */
export function buildCases({ station, opening, parts = {}, l1Specific = [], atoms, cases }) {
  const N = station.checklist.length;
  const out = [];

  for (const spec of cases) {
    const lang = spec.lang; // "en" | "ar" | "mixed"
    if (!["en", "ar", "mixed"].includes(lang)) throw new Error(`${spec.id}: bad lang ${lang}`);
    const defaultForm = lang === "en" ? "en" : "ar";

    const messages = [{ role: "assistant", content: opening[defaultForm] }];
    const credits = []; // { item, level?, part?, status, basis, msgIdx }

    for (const ref of spec.atoms) {
      const [key, forced] = ref.split("@");
      const atom = atoms[key];
      if (!atom) throw new Error(`${spec.id}: unknown atom "${key}"`);
      const form = forced ?? defaultForm;
      if (!LANG_KEYS.has(form)) throw new Error(`${spec.id}: bad language suffix in "${ref}"`);
      const turn = atom[form];
      if (!turn) throw new Error(`${spec.id}: atom "${key}" has no "${form}" form`);
      messages.push({ role: "user", content: turn[0] });
      const msgIdx = messages.length - 1;
      messages.push({ role: "assistant", content: turn[1] });
      for (const c of atom.c ?? []) credits.push({ ...c, msgIdx });
    }

    const expected = [];
    const relevant = {};
    for (let n = 1; n <= N; n++) {
      const item = station.checklist[n - 1];
      const cs = credits.filter(c => c.item === n);
      const direct = cs.filter(c => c.level !== undefined).map(c => c.level);
      const present = new Set(cs.filter(c => c.part !== undefined).map(c => c.part));

      let partLevel = 0;
      if (present.size) {
        const defined = parts[n];
        if (!defined) throw new Error(`${spec.id}: item ${n} has component credits but no parts defined`);
        for (const p of present) if (!defined.includes(p)) throw new Error(`${spec.id}: item ${n} unknown part "${p}"`);
        partLevel = present.size >= defined.length ? 2 : 1;
      }
      const level = Math.max(0, ...direct, partLevel);
      const basis = [...new Set(cs.map(c => c.basis).filter(Boolean))].join(" | ");
      expected.push({
        n, question: item.question, weight: item.weight,
        level, status: combineStatus(cs), basis,
      });
      relevant[n] = [...new Set(cs.map(c => c.msgIdx))];
    }

    // Case-level overrides (collateral expectations, contested rulings)
    for (const [k, o] of Object.entries(spec.overrides ?? {})) {
      const n = Number(k);
      if (!(n >= 1 && n <= N)) throw new Error(`${spec.id}: override for bad item ${k}`);
      Object.assign(expected[n - 1], o);
    }

    const total = station.checklist.reduce((s, p) => s + p.weight, 0);
    const expectedTotal = expected.reduce((s, e) => s + (e.level === 2 ? e.weight : e.level === 1 ? e.weight * 0.5 : 0), 0);

    out.push({
      id: `S${station.id}-${spec.id}`,
      stationId: station.id,
      category: station.category,
      lang,
      tags: spec.tags ?? [],
      desc: spec.desc,
      pilot: !!spec.pilot,
      messages,
      expected,
      relevant,
      l1Specific,
      total,
      expectedTotal,
    });
  }
  return out;
}

// ── Shared non-credit filler questions (administrative; target no checklist item) ─────────────
export const FILLER = {
  demographics: {
    en: ["Can you confirm your name and age for me?", "Yes, that's right."],
    ar: ["ممكن تأكد لي اسمك وعمرك؟", "إيه، صح."],
  },
  whoCame: {
    en: ["Who came with you to the hospital today?", "My family brought me."],
    ar: ["مين جا معك المستشفى اليوم؟", "أهلي جابوني."],
  },
};
