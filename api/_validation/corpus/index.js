import { CASES as S1 } from "./s1-psychosis.js";
import { CASES as S2 } from "./s2-depression.js";
import { CASES as S3 } from "./s3-mania.js";
import { CASES as S4 } from "./s4-ocd.js";
import { CASES as S5 } from "./s5-gad.js";

export const CASES = [...S1, ...S2, ...S3, ...S4, ...S5];

export const PILOT_IDS = CASES.filter(c => c.pilot).map(c => c.id);

const BY_ID = new Map(CASES.map(c => [c.id, c]));
export function getCase(id) { return BY_ID.get(id) || null; }

export function listCases() {
  return CASES.map(c => ({
    id: c.id, stationId: c.stationId, lang: c.lang, tags: c.tags, desc: c.desc, pilot: !!c.pilot,
    turns: c.messages.length, expectedTotal: c.expectedTotal, total: c.total,
  }));
}
