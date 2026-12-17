// Sharing a question the teacher wrote into the question bank (lib/points.js). Signed-in teachers only, and only
// after they tick that they wrote it themselves and it is not copied.
//   POST { config, question, own: true } → { ok, id } or { error }
import { checkShared } from "@/lib/generate";
import { shareQuestion } from "@/lib/points";
import { langOf } from "@/lib/library";
import { strandsFor } from "@/lib/strands";
import { dailyCap, getUser, json } from "@/lib/server";

export const maxDuration = 60;

export async function POST(req) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to share questions and earn points." }, 401);
  const { config, question, own } = await req.json().catch(() => ({}));
  if (own !== true) return json({ error: "Tick the box to say you wrote this question yourself." }, 400);
  if (!config?.learningArea || !config?.grade || !question?.type) return json({ error: "This question could not be shared." }, 400);
  if (JSON.stringify(question).length > 60_000) return json({ error: "This question is too long to share." }, 413);
  // The sub-strand must be one of the class's own, so the question is found in the right place.
  const sub = question.meta?.subStrand;
  const strand = strandsFor(config.learningArea, config.grade).find((s) => s.subStrands.includes(sub));
  if (!strand) return json({ error: "Pick the sub-strand this question is on." }, 400);
  const cap = await dailyCap(req, user, "share", Number(process.env.SHARE_LIMIT || 30));
  if (!cap.ok) return json({ error: "You have shared many questions today. Please share more tomorrow." }, 429);
  const q = { ...question, meta: { ...(question.meta || {}), strand: strand.strand, subStrand: sub } };
  const checked = await checkShared({ ...config, source: "curriculum", kind: "strands", topics: [{ grade: config.grade, strand: strand.strand, subStrand: sub }] }, q);
  await cap.log().catch(() => {});
  if (checked.error) return json({ error: checked.error }, 422);
  const r = await shareQuestion(user, { area: config.learningArea, grade: config.grade, lang: langOf(config.learningArea, config.language), question: checked.question });
  if (r.error) return json({ error: r.error }, 409);
  console.log(JSON.stringify({ event: "question_shared", area: config.learningArea, grade: config.grade }));
  return json({ ok: true, id: r.id });
}
