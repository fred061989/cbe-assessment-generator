// Reports and change requests from teachers on single questions. Saved without the teacher's name, phone or
// email (supabase/schema.sql, question_reports), and written to the server log too, so nothing is lost if the
// table is not there yet.
import { clip } from "./reports";
import { db } from "./server";

// Only what the question says, never the school or teacher details in the paper's header.
function questionOnly(q) {
  if (!q || typeof q !== "object") return null;
  return {
    type: clip(q.type, 20), stem: clip(q.stem, 1500),
    ...(Array.isArray(q.options) ? { options: q.options.slice(0, 6).map((o) => clip(o, 300)), answer: clip(q.answer, 4) } : {}),
    ...(Array.isArray(q.parts) ? { parts: q.parts.slice(0, 8).map((p) => ({ text: clip(p?.text, 600), answer: clip(p?.answer, 600), marks: Number(p?.marks) || 0 })) } : {}),
    ...(q.passage?.text ? { passage: clip(q.passage.text, 3000) } : {}),
  };
}

export async function saveReport({ kind, reason, note, config, question }) {
  const row = {
    kind: ["change", "bank"].includes(kind) ? kind : "report",
    reason: clip(reason, 60), note: clip(note, 400),
    area: clip(config?.learningArea, 80), grade: clip(config?.grade, 10),
    sub_strand: clip(question?.meta?.subStrand, 160), question: questionOnly(question),
  };
  console.log(JSON.stringify({ event: "question_report", kind: row.kind, reason: row.reason, note: row.note, area: row.area, grade: row.grade, subStrand: row.sub_strand }));
  const supa = db();
  if (!supa) return;
  const { error } = await supa.from("question_reports").insert(row);
  if (error) console.error("reports: save failed", error.message);
}

