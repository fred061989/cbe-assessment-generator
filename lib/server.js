// Server-only helpers: Supabase admin client, auth, ids, rate limit, answer stripping.
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { cleanSupabaseUrl } from "./paper";

let admin = null;
export function db() {
  const url = cleanSupabaseUrl(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !key) return null;
  if (!admin) admin = createClient(url, key, { auth: { persistSession: false } });
  return admin;
}

export async function getUser(req) {
  const supa = db();
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!supa || !token) return null;
  const { data } = await supa.auth.getUser(token);
  return data?.user || null;
}

export function shortId(len = 8) {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(len);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function secretKey() {
  return crypto.randomBytes(18).toString("base64url");
}

export function json(data, status = 200) {
  return Response.json(data, { status });
}

function ipHash(req) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  return crypto.createHash("sha256").update(ip + (process.env.IP_SALT || "cbe")).digest("hex").slice(0, 32);
}

// Free daily generation limit per device/IP (signed-in teachers get a higher limit).
export async function checkRateLimit(req, user) {
  const supa = db();
  if (!supa) return { ok: true };
  // The owner (emails in OWNER_EMAILS, comma-separated, set in Vercel) has no daily limit.
  const owners = String(process.env.OWNER_EMAILS || "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  if (user?.email && owners.includes(user.email.toLowerCase())) return { ok: true };
  const limit = Number(user ? process.env.DAILY_LIMIT_SIGNED_IN || 20 : process.env.DAILY_LIMIT_ANON || 5);
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const hash = ipHash(req);
  let q = supa.from("generation_log").select("id", { count: "exact", head: true }).gte("created_at", since);
  q = user ? q.eq("user_id", user.id) : q.eq("ip_hash", hash);
  const { count } = await q;
  if ((count || 0) >= limit) return { ok: false, limit };
  await supa.from("generation_log").insert({ ip_hash: hash, user_id: user?.id || null });
  return { ok: true };
}

// Remove answers and marking scheme before sending a paper to learners.
export function stripAnswers(paper) {
  return {
    ...paper,
    check: undefined, // the checker's notes are for the teacher only
    sections: (paper.sections || []).map((s) => ({
      ...s,
      questions: s.questions.map((q) => ({
        type: q.type,
        stem: q.stem,
        options: q.options,
        marks: q.marks,
        figure: q.figure,
        ...(q.passageId ? { passageId: q.passageId } : {}),
        parts: q.parts?.map((p) => ({ text: p.text, marks: p.marks, answerSpace: p.answerSpace })),
      })),
    })),
  };
}

// Errors from the AI service (no credit, busy, no network) carry an HTTP status or an API name.
// Teachers get a plain message; the full error stays in the server log.
export function teacherError(e, fallback) {
  const fromAi = e && (typeof e.status === "number" || /^API|Anthropic/.test(e.name || "") || /anthropic|credit balance|overloaded/i.test(e.message || ""));
  if (fromAi) return "Elimu AI is not available right now. Please try again in a few minutes.";
  return (e && e.message) || fallback;
}
