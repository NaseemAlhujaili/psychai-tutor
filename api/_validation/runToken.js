// Stateless, signed run plans.
//
// `plan` signs the exact set of (case, repetition) pairs an admin approved after seeing the cost estimate;
// `run` refuses anything outside that plan. This bounds a run without needing a database table.
// The signing key is derived (HMAC) from a server-side secret that already exists; it is never returned.

import crypto from "node:crypto";

function key() {
  const base = process.env.VALIDATION_RUN_SECRET || process.env.OPENAI_API_KEY || "";
  if (!base) throw new Error("no server secret available to sign run plans");
  return crypto.createHmac("sha256", base).update("psychai-validation-suite:run-token:v1").digest();
}

export function signPlan(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", key()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyPlan(token) {
  if (typeof token !== "string" || token.length > 20_000) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", key()).update(body).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload || payload.v !== 1 || typeof payload.exp !== "number" || Date.now() > payload.exp) return null;
    return payload;
  } catch { return null; }
}
