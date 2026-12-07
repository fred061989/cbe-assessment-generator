import { markSubmission } from "@/lib/marking";
import { readAnswers, storeImages } from "@/lib/answerImages";
import { db, json } from "@/lib/server";

export const maxDuration = 120;

export async function POST(req) {
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet." }, 503);
  const { id, learnerName, admNo, answers } = await req.json();
  if (!learnerName?.trim()) return json({ error: "Please enter your name." }, 400);
  const { data: a } = await supa.from("assessments").select("*").eq("id", id).maybeSingle();
  if (!a || !a.is_online) return json({ error: "This assessment is closed." }, 403);

  // Drawings come as pictures: marked by the AI as a first mark, then kept privately for the teacher.
  const { answers: text, images } = readAnswers(a.paper, answers);
  const result = await markSubmission(a.paper, text, images);
  const stored = await storeImages(supa, id, images);
  const { error } = await supa.from("submissions").insert({
    assessment_id: id,
    learner_name: learnerName.trim().slice(0, 120),
    adm_no: (admNo || "").trim().slice(0, 40),
    answers: { ...text, ...stored },
    marks: result.marks,
    score: result.score,
    total: result.total,
  });
  if (error) return json({ error: error.message }, 500);
    if (!a.show_score) return json({ submitted: true });
  // Learners see right/wrong and feedback, but not the correct letters (so answers don't leak to classmates).
  // A drawing's first mark is for the teacher to check, so the learner sees only that it is waiting.
  const marks = Object.fromEntries(Object.entries(result.marks).map(([k, m]) => [k, m.pending ? { awarded: 0, max: m.max, pending: true, feedback: "Your teacher will check this drawing." } : { awarded: m.awarded, max: m.max, feedback: m.feedback }]));
  return json({ ...result, marks });
}
