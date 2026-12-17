// Sharing questions and points (the hub, step 2, Dec 2026).
// A signed-in teacher may share a question they wrote: they tick a box saying they wrote it themselves and it
// is not copied. It is checked (the same code and AI checks a paper gets), then it joins the question bank under
// its grade, learning area and sub-strand. Each time another teacher first prints a paper with it, the sharer
// gets 1 point. POINTS_PER_PAPER points (default 20) give one free paper, at most FREE_PER_MONTH (default 3) a
// month. A free paper is a payments row with amount 0 (lib/payments.js uses it like any paid paper).
import crypto from "node:crypto";
import { db } from "./server";
import { fingerprint, similar } from "./library";

export const POINTS_PER_PAPER = Math.max(1, Number(process.env.POINTS_PER_PAPER) || 20);
export const FREE_PER_MONTH = Math.max(0, Number(process.env.FREE_PER_MONTH ?? 3));

// A paid paper was printed: its bank questions count as used once more, and each shared one gives its sharer a
// point (never for the sharer's own papers; a paper counts once for each question).
export async function countPrint(bankIds, { key, user, paid } = {}) {
  const supa = db();
  if (!supa || !bankIds.length || !key) return;
  const { data } = await supa.from("question_bank").select("id, uses, owner_id").in("id", bankIds);
  const rows = data || [];
  await Promise.allSettled(rows.map((r) => supa.from("question_bank").update({ uses: r.uses + 1 }).eq("id", r.id)));
  if (!paid) return;
  const earn = rows.filter((r) => r.owner_id && r.owner_id !== user?.id).map((r) => ({ user_id: r.owner_id, bank_id: r.id, paper_key: key }));
  if (earn.length) await supa.from("points").upsert(earn, { onConflict: "bank_id,paper_key", ignoreDuplicates: true });
}

const monthStart = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString(); };

// { points, shared, freeThisMonth, canRedeem }
export async function pointsOf(user) {
  const supa = db();
  if (!supa || !user) return null;
  const count = (q) => q.then((r) => (r.error ? null : r.count || 0));
  const [earned, used, month, shared] = await Promise.all([
    count(supa.from("points").select("id", { count: "exact", head: true }).eq("user_id", user.id)),
    count(supa.from("payments").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("note", "points")),
    count(supa.from("payments").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("note", "points").gte("created_at", monthStart())),
    count(supa.from("question_bank").select("id", { count: "exact", head: true }).eq("owner_id", user.id)),
  ]);
  if (earned === null || used === null) return null;
  const points = Math.max(0, earned - used * POINTS_PER_PAPER);
  const freeThisMonth = Math.max(0, FREE_PER_MONTH - (month || 0));
  return { points, shared: shared || 0, perPaper: POINTS_PER_PAPER, freeThisMonth, canRedeem: points >= POINTS_PER_PAPER && freeThisMonth > 0 };
}

// Turns POINTS_PER_PAPER points into one free paper. Returns the new state, or { error }.
export async function redeem(user, device) {
  const supa = db();
  const now = await pointsOf(user);
  if (!supa || !now) return { error: "Points are not set up yet." };
  if (now.points < POINTS_PER_PAPER) return { error: `You need ${POINTS_PER_PAPER} points for a free paper. You have ${now.points}.` };
  if (now.freeThisMonth < 1) return { error: `You can get ${FREE_PER_MONTH} free papers from points each month. Try again next month.` };
  const { error } = await supa.from("payments").insert({ user_id: user.id, device, phone: "points", amount: 0, papers: 1, status: "paid", note: "points", paid_at: new Date().toISOString() });
  if (error) return { error: "We could not add your free paper. Please try again." };
  return pointsOf(user);
}

// Adds a checked question the teacher wrote to the bank. Returns { id } or { error }.
export async function shareQuestion(user, { area, grade, lang, question }) {
  const supa = db();
  if (!supa) return { error: "Sharing is not set up yet." };
  const q = structuredClone(question);
  for (const k of ["check", "no", "qid", "passageId", "or", "lead"]) delete q[k];
  q.meta = { ...(q.meta || {}), from: "shared" };
  delete q.meta.bankId;
  const unit = { questions: [q] };
  const fp = fingerprint(unit);
  const old = await supa.from("question_bank").select("fp").eq("area", area).eq("grade", String(grade)).eq("kind", q.type).eq("sub_strand", q.meta.subStrand || "").limit(500);
  if (!old.error && (old.data || []).some((r) => similar(r.fp, fp) >= 0.8)) return { error: "A question very like this one is already in the question bank." };
  const row = {
    area, grade: String(grade), lang: lang || "", kind: q.type, marks: Number(q.marks) || 1, part: "", story: false,
    strand: q.meta.strand || "", sub_strand: q.meta.subStrand || "", difficulty: q.meta.difficulty || "", n: 1, unit,
    fp, fp_hash: crypto.createHash("sha1").update(fp).digest("hex"), owner_id: user.id, shared_at: new Date().toISOString(),
  };
  const ins = await supa.from("question_bank").insert(row).select("id").single();
  if (ins.error) return { error: /duplicate|unique/i.test(ins.error.message) ? "A question very like this one is already in the question bank." : "We could not share your question. Please try again." };
  return { id: ins.data.id };
}
