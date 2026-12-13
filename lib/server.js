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

// Free papers: FREE_PAPERS a year (default 2) per device, whether the teacher is signed in or not.
// The device is a random code in a cookie (eid): it holds nothing about the teacher. A signed-in teacher's
// papers count on every device they use, and signing in or out does not start the count again.
// The owner (emails in OWNER_EMAILS, comma-separated, set in Vercel) has no limit.
const YEAR = 365 * 24 * 3600 * 1000;
const hashOf = (s) => crypto.createHash("sha256").update(s + (process.env.IP_SALT || "cbe")).digest("hex").slice(0, 32);

export function deviceOf(req) {
  const m = /(?:^|;\s*)eid=([a-z0-9]{24})(?:;|$)/.exec(req.headers.get("cookie") || "");
  return m ? { id: m[1], fresh: false } : { id: shortId(24), fresh: true };
}
export function deviceCookie(device) {
  return `eid=${device.id}; Path=/; Max-Age=${3 * 365 * 24 * 3600}; HttpOnly; Secure; SameSite=Lax`;
}

// Returns { ok, limit, left, log }: call log() once the paper is made, so a failed paper is not counted.
export async function checkRateLimit(req, user, device) {
  const supa = db();
  if (!supa) return { ok: true, log: async () => {} };
  const owners = String(process.env.OWNER_EMAILS || "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  if (user?.email && owners.includes(user.email.toLowerCase())) return { ok: true, log: async () => {} };
  const limit = Number(process.env.FREE_PAPERS || 2);
  const since = new Date(Date.now() - YEAR).toISOString();
  const dev = hashOf("device:" + device.id);
  const row = { ip_hash: ipHash(req), user_id: user?.id || null, device: dev };
  let q = supa.from("generation_log").select("id", { count: "exact", head: true }).gte("created_at", since);
  q = user ? q.or(`device.eq.${dev},user_id.eq.${user.id}`) : q.eq("device", dev);
  const { count, error } = await q;
  if (error) {
    // The device column is not in the database yet (supabase/schema.sql): the old daily limit stays on.
    console.error("free papers: device count failed", error.message);
    const old = Number(user ? 20 : 5);
    let o = supa.from("generation_log").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
    o = user ? o.eq("user_id", user.id) : o.eq("ip_hash", row.ip_hash);
    const r = await o;
    const { device: _, ...oldRow } = row;
    return { ok: (r.count || 0) < old, limit: old, daily: true, log: async () => { await supa.from("generation_log").insert(oldRow); } };
  }
  const used = count || 0;
  return { ok: used < limit, limit, left: Math.max(0, limit - used - 1), log: async () => { await supa.from("generation_log").insert(row); } };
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
