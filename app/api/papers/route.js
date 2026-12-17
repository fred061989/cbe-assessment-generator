// Save / list / load papers. Works without login (owner key) and with login (user id).
import { db, getUser, json, secretKey, shortId, stripAnswers } from "@/lib/server";
import { choiceKey, remarkChoices, totals } from "@/lib/marking";

export async function GET(req) {
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet (Supabase keys missing)." }, 503);
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const key = url.searchParams.get("key");

  if (url.searchParams.get("mine")) {
    const user = await getUser(req);
    if (!user) return json({ error: "Sign in to see your saved papers." }, 401);
    const { data, error } = await supa
      .from("assessments")
      .select("id, owner_key, title, header, config, paper, is_online, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return json({ error: error.message }, 500);
    return json({ papers: data });
  }

  if (!id) return json({ error: "Missing id" }, 400);
  const { data, error } = await supa.from("assessments").select("*").eq("id", id).maybeSingle();
  if (error || !data) return json({ error: "Assessment not found." }, 404);

  const user = await getUser(req);
  const isOwner = (key && key === data.owner_key) || (user && user.id === data.user_id);
  if (isOwner) return json({ assessment: data });
  if (!data.is_online) return json({ error: "This assessment is not open for online taking." }, 403);
  return json({
    assessment: { id: data.id, title: data.title, header: data.header, paper: stripAnswers(data.paper) },
  });
}

export async function POST(req) {
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet (Supabase keys missing)." }, 503);
  const body = await req.json();
  const user = await getUser(req);
  const row = {
    title: body.title || body.header?.examTitle || "Assessment",
    config: body.config || {},
    header: body.header || {},
    paper: body.paper || {},
    updated_at: new Date().toISOString(),
  };
  if (typeof body.online === "boolean") row.is_online = body.online;
  // Online tests are for signed-in teachers: results stay with the account.
  if (body.online === true && !user) return json({ error: "Sign in first to put a test online.", signIn: true }, 401);

  if (body.id) {
    const { data: existing } = await supa.from("assessments").select("owner_key, user_id, paper").eq("id", body.id).maybeSingle();
    if (!existing) return json({ error: "Not found" }, 404);
    const allowed = body.ownerKey === existing.owner_key || (user && user.id === existing.user_id);
    if (!allowed) return json({ error: "Not allowed" }, 403);
    if (user && !existing.user_id) row.user_id = user.id; // claim on sign-in
    // Learners' answers are kept by question number and part. Once some have answered, adding, removing or
    // moving questions would put their answers and marks against the wrong questions.
    if (body.paper && shape(body.paper) !== shape(existing.paper)) {
      const { count } = await supa.from("submissions").select("id", { count: "exact", head: true }).eq("assessment_id", body.id);
      if (count) return json({ error: "Learners have already answered this test, so its questions cannot be added, removed or moved. You can still fix words and answers. To change the questions, make a new paper." }, 409);
    }
    const { error } = await supa.from("assessments").update(row).eq("id", body.id);
    if (error) return json({ error: error.message }, 500);
    // A multiple-choice answer fixed after learners answered: their scores are worked out again.
    let remarked = 0;
    if (body.paper && choiceKey(body.paper) !== choiceKey(existing.paper)) remarked = await remarkAll(supa, body.id, body.paper).catch(() => 0);
    return json({ id: body.id, ownerKey: existing.owner_key, ...(remarked ? { remarked } : {}) });
  }

  const id = shortId();
  const ownerKey = secretKey();
  const { error } = await supa.from("assessments").insert({ ...row, id, owner_key: ownerKey, user_id: user?.id || null });
  if (error) return json({ error: error.message }, 500);
  return json({ id, ownerKey });
}

// The questions in order: their kind and number of parts.
function shape(paper) {
  return (paper?.sections || []).flatMap((s) => (s.questions || []).map((q) => `${q.type}:${q.parts?.length || 0}${q.or ? "|or" : ""}`)).join(",");
}

async function remarkAll(supa, id, paper) {
  const { data: subs } = await supa.from("submissions").select("id, marks").eq("assessment_id", id);
  let n = 0;
  for (const sub of subs || []) {
    const marks = remarkChoices(paper, sub.marks || {});
    if (!marks) continue;
    const t = totals(marks);
    const { error } = await supa.from("submissions").update({ marks, score: t.score, total: t.total }).eq("id", sub.id);
    if (!error) n++;
  }
  return n;
}
