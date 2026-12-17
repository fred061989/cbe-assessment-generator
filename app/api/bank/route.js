// The question bank, for a teacher building a paper: checked questions from earlier papers, by sub-strand.
//   GET ?area=&grade=&lang=&sub=&kind=mcq|structured&page=0 → { items: [{ id, n, marks, subStrand, unit }], more }
// A unit is one question, or a story with its questions. Free sample questions are left out (they are shown to
// everyone), and so are weak questions (bad >= 2) and ones that break today's rules.
// Paging is capped per network each day, so the bank cannot be copied out in bulk.
import { dailyCap, db, getUser, json } from "@/lib/server";
import { langOf } from "@/lib/library";
import { questionFault } from "@/lib/guard";

const PAGE = 12;

export async function GET(req) {
  const p = new URL(req.url).searchParams;
  const area = String(p.get("area") || "").slice(0, 80), grade = String(p.get("grade") || "").slice(0, 10);
  const kind = p.get("kind") === "structured" ? "structured" : "mcq";
  const sub = String(p.get("sub") || "").slice(0, 200);
  const page = Math.min(50, Math.max(0, Number(p.get("page")) || 0));
  if (!area || !grade) return json({ error: "Choose a grade and learning area first." }, 400);
  const supa = db();
  if (!supa) return json({ items: [], more: false });
  const user = await getUser(req);
  const cap = await dailyCap(req, user, "bank", Number(process.env.BANK_LIMIT || 400));
  if (!cap.ok) return json({ error: "You have looked through many questions today. Please try again tomorrow." }, 429);
  const ask = (noSamples) => {
    let q = supa.from("question_bank").select("id, n, marks, sub_strand, unit")
      .eq("area", area).eq("grade", grade).eq("lang", langOf(area, p.get("lang") || "")).eq("kind", kind).lt("bad", 2)
      .order("uses", { ascending: false }).order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE);
    if (noSamples) q = q.eq("sample", false);
    if (sub) q = q.eq("sub_strand", sub);
    return q;
  };
  let res = await ask(true);
  if (res.error) res = await ask(false); // the sample column is not in the database yet
  if (res.error) return json({ items: [], more: false });
  await cap.log().catch(() => {});
  const rows = res.data || [];
  const items = rows.slice(0, PAGE).filter((r) => !r.unit?.questions?.some((q) => questionFault(q, { learningArea: area, grade })))
    .map((r) => ({ id: r.id, n: r.n, marks: r.marks, subStrand: r.sub_strand, unit: r.unit }));
  return json({ items, more: rows.length > PAGE });
}
