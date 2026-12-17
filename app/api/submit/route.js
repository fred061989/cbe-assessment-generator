import { markSubmission } from "@/lib/marking";
import { readAnswers, storeImages } from "@/lib/answerImages";
import { dailyCap, db, json } from "@/lib/server";

// The AI marks up to MARK_LIMIT tests a day for one paper (default 300) and for one network (default 600),
// so a prank cannot run up the bill. Past that, tests are still saved and multiple choice is still marked;
// written answers wait for the teacher. Real classes stay far below both.
const PER_PAPER = () => Number(process.env.MARK_LIMIT || 300);
const PER_NETWORK = () => Number(process.env.MARK_NETWORK_LIMIT || 600);

export const maxDuration = 120;

export async function POST(req) {
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet." }, 503);
  const { id, learnerName, admNo, answers } = await req.json().catch(() => ({}));
  if (!learnerName?.trim()) return json({ error: "Please enter your name." }, 400);
  const { data: a } = await supa.from("assessments").select("*").eq("id", id).maybeSingle();
  if (!a || !a.is_online) return json({ error: "This assessment is closed." }, 403);

  // Drawings come as pictures: marked by the AI as a first mark, then kept privately for the teacher.
  const { answers: text, images } = readAnswers(a.paper, answers);
  const name = learnerName.trim().slice(0, 120), adm = (admNo || "").trim().slice(0, 40);
  // Sent twice (the internet dropped after the first one arrived, and the phone sent it again): the first is
  // kept, and the learner gets its result, so the teacher does not see the learner twice.
  const { data: before } = await supa.from("submissions").select("answers, marks, score, total").eq("assessment_id", id).eq("learner_name", name).eq("adm_no", adm).gte("created_at", new Date(Date.now() - 30 * 60_000).toISOString()).order("created_at", { ascending: false }).limit(1);
  const last = before?.[0];
  if (last && sameAnswers(last.answers, text, images)) return reply(a, { marks: last.marks, score: last.score, total: last.total });
  // The same learner sending a new set of answers (for example after "Next learner" on their own phone):
  // kept, but marked as a second try so the teacher sees it.
  const { count: tries } = await supa.from("submissions").select("id", { count: "exact", head: true }).eq("assessment_id", id).eq("learner_name", name).eq("adm_no", adm);
  const { count: today } = await supa.from("submissions").select("id", { count: "exact", head: true }).eq("assessment_id", id).gte("created_at", new Date(Date.now() - 24 * 3600_000).toISOString());
  const cap = await dailyCap(req, null, "mark", PER_NETWORK());
  const useAI = cap.ok && (today || 0) < PER_PAPER();
  if (!useAI) console.log(JSON.stringify({ event: "mark_limit", paper: id, today }));
  const result = await markSubmission(a.paper, text, images, useAI);
  if (result.usedAI) await cap.log().catch(() => {});
  const stored = await storeImages(supa, id, images);
  const { error } = await supa.from("submissions").insert({
    assessment_id: id,
    learner_name: name,
    adm_no: adm,
    answers: { ...text, ...stored, ...(tries ? { _try: tries + 1 } : {}) },
    marks: result.marks,
    score: result.score,
    total: result.total,
  });
  if (error) return json({ error: error.message }, 500);
  return reply(a, result);
}

// The same written answers, and drawings for the same questions (a kept drawing is stored as { image, how }).
function sameAnswers(kept, text, images) {
  const k = kept || {};
  const drawn = Object.keys(k).filter((x) => k[x] && typeof k[x] === "object").sort().join(",");
  if (drawn !== Object.keys(images || {}).sort().join(",")) return false;
  const keys = new Set([...Object.keys(k).filter((x) => typeof k[x] !== "object" && !x.startsWith("_")), ...Object.keys(text || {})]);
  for (const x of keys) if (String(k[x] ?? "") !== String(text?.[x] ?? "")) return false;
  return true;
}

function reply(a, result) {
  if (!a.show_score) return json({ submitted: true });
  // Learners see right/wrong and feedback, but not the correct letters (so answers don't leak to classmates).
  // A drawing's first mark is for the teacher to check, so the learner sees only that it is waiting.
  const marks = Object.fromEntries(Object.entries(result.marks).map(([k, m]) => [k, m.pending ? { awarded: 0, max: m.max, pending: true, feedback: "Your teacher will check this answer." } : { awarded: m.awarded, max: m.max, feedback: m.feedback }]));
  const { usedAI: _, ...rest } = result;
  return json({ ...rest, marks });
}
