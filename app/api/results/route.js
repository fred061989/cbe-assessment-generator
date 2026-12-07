import { db, getUser, json } from "@/lib/server";
import { totals } from "@/lib/marking";
import { signImages } from "@/lib/answerImages";

export async function GET(req) {
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet." }, 503);
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const key = url.searchParams.get("key");
  const { data: a } = await supa.from("assessments").select("*").eq("id", id).maybeSingle();
  if (!a) return json({ error: "Assessment not found." }, 404);
  const user = await getUser(req);
  if (key !== a.owner_key && !(user && user.id === a.user_id)) return json({ error: "Not allowed" }, 403);
  const { data: subs } = await supa
    .from("submissions")
    .select("*")
    .eq("assessment_id", id)
    .order("created_at", { ascending: true });
  return json({ assessment: a, submissions: await signImages(supa, subs || []) });
}

// Teacher sets or changes the mark for one item (used for drawings, or to override AI marking).
export async function POST(req) {
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet." }, 503);
  const { id, key, submissionId, item, awarded, acceptAll } = await req.json();
  const { data: a } = await supa.from("assessments").select("owner_key, user_id").eq("id", id).maybeSingle();
  if (!a) return json({ error: "Assessment not found." }, 404);
  const user = await getUser(req);
  if (key !== a.owner_key && !(user && user.id === a.user_id)) return json({ error: "Not allowed" }, 403);
  if (acceptAll) return acceptDrawingMarks(supa, id);
  const { data: sub } = await supa.from("submissions").select("marks").eq("id", submissionId).eq("assessment_id", id).maybeSingle();
  if (!sub?.marks?.[item]) return json({ error: "Item not found." }, 404);
  const m = sub.marks[item];
  const marks = { ...sub.marks, [item]: { ...m, awarded: Math.max(0, Math.min(m.max, Math.round(Number(awarded) || 0))), pending: false, feedback: m.suggested !== undefined ? m.feedback : "Marked by teacher.", byTeacher: true } };
  const t = totals(marks);
  const { error } = await supa.from("submissions").update({ marks, score: t.score, total: t.total }).eq("id", submissionId);
  if (error) return json({ error: error.message }, 500);
  return json({ marks, score: t.score, total: t.total });
}

// The teacher accepts every first mark the AI gave to drawings in this test, in one tap.
async function acceptDrawingMarks(supa, id) {
  const { data: subs } = await supa.from("submissions").select("id, marks").eq("assessment_id", id);
  let accepted = 0;
  for (const s of subs || []) {
    const items = Object.entries(s.marks || {}).filter(([, m]) => m.pending && m.suggested !== undefined);
    if (!items.length) continue;
    const marks = { ...s.marks };
    for (const [k, m] of items) marks[k] = { ...m, awarded: m.suggested, pending: false, byTeacher: true };
    const t = totals(marks);
    const { error } = await supa.from("submissions").update({ marks, score: t.score, total: t.total }).eq("id", s.id);
    if (!error) accepted += items.length;
  }
  return json({ accepted });
}
