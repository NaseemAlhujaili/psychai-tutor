/**
 * /api/admin-reset — Secure admin-only endpoint to reset a user's daily usage counter.
 *
 * Authentication: Supabase JWT (Authorization: Bearer <token>) required.
 * Authorization:  Caller's user ID must be in ADMIN_USER_IDS env var.
 *
 * Usage:
 *   POST /api/admin-reset
 *   Body: { "feature": "osce_start_station" }
 *   (feature defaults to "osce_start_station" if omitted)
 *
 * To add ADMIN_USER_IDS in Vercel:
 *   Settings → Environment Variables → Preview
 *   Name: ADMIN_USER_IDS
 *   Value: <your-supabase-user-uuid>
 *   (comma-separate multiple UUIDs for a team)
 *
 * To find your user UUID:
 *   Open the app → Supabase dashboard → Authentication → Users
 */

import { resetUsage } from "./_usageLimit.js";

const SUPABASE_URL  = process.env.SUPABASE_URL;
const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY;

async function verifyUser(authHeader) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { "apikey": SUPABASE_ANON, "Authorization": `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.id ?? null;
  } catch (e) {
    return null;
  }
}

function isAdminUser(userId) {
  const admins = process.env.ADMIN_USER_IDS ?? "";
  if (!admins.trim()) return false;
  return admins.split(",").map(s => s.trim()).includes(userId);
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")    return res.status(405).json({ error: "Method not allowed" });

  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: "Authentication required." });

  if (!isAdminUser(userId)) {
    console.warn("[admin-reset] Unauthorized attempt by user:", userId);
    return res.status(403).json({ error: "Admin access required." });
  }

  const { feature = "osce_start_station", targetUserId } = req.body ?? {};

  // Allow resetting own counter, or a specified user (admin only)
  const resetFor = targetUserId ?? userId;

  const validFeatures = ["osce_start_station", "ddx", "mcq", "mse", "tts"];
  if (!validFeatures.includes(feature)) {
    return res.status(400).json({ error: `Unknown feature: ${feature}. Valid: ${validFeatures.join(", ")}` });
  }

  try {
    const result = await resetUsage(resetFor, feature);
    console.log(`[admin-reset] Reset ${feature} for user ${resetFor} by admin ${userId} — status: ${result.status}`);
    return res.status(200).json({
      ok: true,
      message: `${feature} counter reset for user ${resetFor}`,
      feature,
      userId: resetFor,
    });
  } catch (err) {
    console.error("[admin-reset] Error:", err.message);
    return res.status(500).json({ error: "Reset failed: " + err.message });
  }
}
