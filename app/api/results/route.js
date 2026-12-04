import { db, getUser, json } from "@/lib/server";
import { totals } from "@/lib/marking";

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
  return json({ assessment: a, submissions: subs || [] });
}

// Teacher sets or changes the mark for one item (used for drawings, or to override AI marking).
export async function POST(req) {
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet." }, 503);
  const { id, key, submissionId, item, awarded } = await req.json();
  const { data: a } = await supa.from("assessments").select("owner_key, user_id").eq("id", id).maybeSingle();
  if (!a) return json({ error: "Assessment not found." }, 404);
  const user = await getUser(req);
  if (key !== a.owner_key && !(user && user.id === a.user_id)) return json({ error: "Not allowed" }, 403);
  const { data: sub } = await supa.from("submissions").select("marks").eq("id", submissionId).eq("assessment_id", id).maybeSingle();
  if (!sub?.marks?.[item]) return json({ error: "Item not found." }, 404);
  const m = sub.marks[item];
  const marks = { ...sub.marks, [item]: { ...m, awarded: Math.max(0, Math.min(m.max, Math.round(Number(awarded) || 0))), pending: false, feedback: "Marked by teacher." } };
  const t = totals(marks);
  const { error } = await supa.from("submissions").update({ marks, score: t.score, total: t.total }).eq("id", submissionId);
  if (error) return json({ error: error.message }, 500);
  return json({ marks, score: t.score, total: t.total });
}
