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

export function json(data, status = 200, headers = undefined) {
  return Response.json(data, { status, headers });
}

export function ipHash(req) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  return crypto.createHash("sha256").update(ip + (process.env.IP_SALT || "cbe")).digest("hex").slice(0, 32);
}

// Setting a paper is paid (payment by M-Pesa is coming); only the owner sets papers until then.
// OPEN_SETTING=1 in Vercel opens free setting again, with the limit below.
// Free papers (OPEN_SETTING=1 only): FREE_PAPERS a year (default 2) per device, whether the teacher is signed in or not.
// The device is a random code in a cookie (eid): it holds nothing about the teacher. A signed-in teacher's
// papers count on every device they use, and signing in or out does not start the count again.
// The owner (emails in OWNER_EMAILS, comma-separated, set in Vercel) has no limit.
const YEAR = 365 * 24 * 3600 * 1000;
export const hashOf = (s) => crypto.createHash("sha256").update(s + (process.env.IP_SALT || "cbe")).digest("hex").slice(0, 32);

export function deviceOf(req) {
  const m = /(?:^|;\s*)eid=([a-z0-9]{24})(?:;|$)/.exec(req.headers.get("cookie") || "");
  return m ? { id: m[1], fresh: false } : { id: shortId(24), fresh: true };
}
export function deviceCookie(device) {
  return `eid=${device.id}; Path=/; Max-Age=${3 * 365 * 24 * 3600}; HttpOnly; Secure; SameSite=Lax`;
}

const ownerEmails = () => String(process.env.OWNER_EMAILS || "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
export const isOwner = (user) => !!user?.email && ownerEmails().includes(user.email.toLowerCase());

// A daily limit per network for a kind of free action ("question", "upload"), to stop misuse.
// Fails open: if the database cannot count, the action goes ahead. Call log() once it has worked.
export async function dailyCap(req, user, kind, limit) {
  const supa = db();
  if (!supa || isOwner(user)) return { ok: true, log: async () => {} };
  const ip_hash = ipHash(req);
  const { count, error } = await supa.from("generation_log").select("id", { count: "exact", head: true })
    .eq("ip_hash", ip_hash).eq("kind", kind).gte("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
  if (error) return { ok: true, log: async () => {} };
  return { ok: (count || 0) < limit, log: async () => { await supa.from("generation_log").insert({ ip_hash, user_id: user?.id || null, kind }); } };
}

// One question (Change it, or "Ask AI for a question" while building a paper) is free, up to QUESTION_LIMIT a
// day per network (default 120: a teacher may build a whole paper this way, and a school shares one network).
export const questionCap = (req, user) => dailyCap(req, user, "question", Number(process.env.QUESTION_LIMIT || 120));

// Whole-paper drafts (the hub: free until printed): DRAFT_LIMIT a day for each teacher (default 3), counted by
// device and, when signed in, by account; and DRAFT_NETWORK_LIMIT a day per network (default 40), so clearing
// cookies does not give endless drafts. Fails open.
export async function draftCap(req, user, device) {
  const supa = db();
  const none = { ok: true, log: async () => {} };
  if (!supa || isOwner(user)) return none;
  const per = Number(process.env.DRAFT_LIMIT || 3), net = Number(process.env.DRAFT_NETWORK_LIMIT || 40);
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const dev = hashOf("device:" + device.id), ip = ipHash(req);
  const mine = supa.from("generation_log").select("id", { count: "exact", head: true }).eq("kind", "draft").gte("created_at", since);
  const [a, b] = await Promise.all([
    user ? mine.or(`ip_hash.eq.${dev},user_id.eq.${user.id}`) : mine.eq("ip_hash", dev),
    supa.from("generation_log").select("id", { count: "exact", head: true }).eq("kind", "draft-net").eq("ip_hash", ip).gte("created_at", since),
  ]);
  if (a.error || b.error) return none;
  const log = async () => { await supa.from("generation_log").insert([{ ip_hash: dev, user_id: user?.id || null, kind: "draft" }, { ip_hash: ip, user_id: user?.id || null, kind: "draft-net" }]); };
  if ((a.count || 0) >= per) return { ok: false, log, error: `You have made ${per} whole papers today. Build your paper question by question instead (tap "Add a question"), or try again tomorrow.` };
  if ((b.count || 0) >= net) return { ok: false, log, error: "Many whole papers were made on this network today. Build your paper question by question, or try again tomorrow." };
  return { ok: true, log };
}

// Returns { ok, limit, left, log }: call log() once the paper is made, so a failed paper is not counted.
export async function checkRateLimit(req, user, device) {
  const supa = db();
  if (!supa) return { ok: true, log: async () => {} };
  if (isOwner(user)) return { ok: true, log: async () => {} };
  const limit = Number(process.env.FREE_PAPERS || 2);
  const since = new Date(Date.now() - YEAR).toISOString();
  const dev = hashOf("device:" + device.id);
  const row = { ip_hash: ipHash(req), user_id: user?.id || null, device: dev };
  let q = supa.from("generation_log").select("id", { count: "exact", head: true }).gte("created_at", since);
  q = (user ? q.or(`device.eq.${dev},user_id.eq.${user.id}`) : q.eq("device", dev)).eq("kind", "paper");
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
        // "Answer question 21 OR question 22": without it the learner sees two questions to answer.
        ...(q.or ? { or: true } : {}),
        parts: q.parts?.map((p) => ({ text: p.text, marks: p.marks, answerSpace: p.answerSpace })),
      })),
    })),
  };
}

// Errors from the AI service (no credit, busy, no network) carry an HTTP status or an API name.
// Teachers get a plain message; the full error stays in the server log.
// The AI is busy (too many papers in this minute, or Anthropic is overloaded): the teacher waits and the page tries again.
export function aiBusy(e) {
  return Boolean(e && (e.status === 429 || e.status === 529 || /overloaded|rate.?limit/i.test(e.message || "")) && !/credit balance/i.test(e.message || ""));
}

export function teacherError(e, fallback) {
  const fromAi = e && (typeof e.status === "number" || /^API|Anthropic/.test(e.name || "") || /anthropic|credit balance|overloaded/i.test(e.message || ""));
  if (fromAi) return "Elimu AI is not available right now. Please try again in a few minutes.";
  return (e && e.message) || fallback;
}
