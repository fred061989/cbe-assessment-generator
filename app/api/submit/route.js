import { markSubmission } from "@/lib/marking";
import { db, json } from "@/lib/server";

export const maxDuration = 120;

export async function POST(req) {
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet." }, 503);
  const { id, learnerName, admNo, answers } = await req.json();
  if (!learnerName?.trim()) return json({ error: "Please enter your name." }, 400);
  const { data: a } = await supa.from("assessments").select("*").eq("id", id).maybeSingle();
  if (!a || !a.is_online) return json({ error: "This assessment is closed." }, 403);

  const result = await markSubmission(a.paper, answers || {});
  const { error } = await supa.from("submissions").insert({
    assessment_id: id,
    learner_name: learnerName.trim().slice(0, 120),
    adm_no: (admNo || "").trim().slice(0, 40),
    answers: answers || {},
    marks: result.marks,
    score: result.score,
    total: result.total,
  });
  if (error) return json({ error: error.message }, 500);
    if (!a.show_score) return json({ submitted: true });
  // Learners see right/wrong and feedback, but not the correct letters (so answers don't leak to classmates).
  const marks = Object.fromEntries(Object.entries(result.marks).map(([k, m]) => [k, { awarded: m.awarded, max: m.max, feedback: m.feedback, pending: m.pending }]));
  return json({ ...result, marks });
}
