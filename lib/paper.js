// Shared helpers for numbering, totals and labels (used by the page and by both exporters).
import { gradeName } from "./grades.js";
export const LETTERS = ["A", "B", "C", "D"];
export const PART_LABELS = "abcdefghijklmnopqrstuvwxyz".split("");

export function numbered(paper) {
  let n = 0;
  return (paper?.sections || []).map((s) => ({
    ...s,
    questions: s.questions.map((q) => ({ ...q, no: ++n })),
    total: s.questions.reduce((t, q) => t + (Number(q.marks) || 0), 0),
  }));
}

export function totalMarks(paper) {
  return (paper?.sections || []).reduce(
    (t, s) => t + s.questions.reduce((u, q) => u + (Number(q.marks) || 0), 0),
    0
  );
}

export function marksLabel(m) {
  return `(${m} mark${Number(m) === 1 ? "" : "s"})`;
}

export function defaultInstructions(header, paper) {
  const mixed = (paper?.sections || []).length > 1;
  const list = [
    "Write your name, admission number and class in the spaces provided above.",
    mixed
      ? "This paper has two sections: Section A (multiple choice) and Section B (structured questions). Answer ALL the questions."
      : "Answer ALL the questions.",
    mixed
      ? "For Section A, circle or write the letter of the correct answer. For Section B, write your answers in the spaces provided."
      : (paper?.sections || []).some((s) => s.questions?.some((q) => q.type === "mcq"))
      ? "For each question, circle or write the letter of the correct answer."
      : "Write your answers in the spaces provided.",
    "Marks for each question are shown in brackets.",
    "Do not write on the margins.",
  ];
  return header?.instructions?.trim() ? header.instructions.split("\n").filter(Boolean) : list;
}

export function fileBase(header) {
  const parts = [header?.learningArea, header?.grade ? gradeName(header.grade) : "", header?.examTitle]
    .filter(Boolean)
    .join(" ");
  return (parts || "Assessment").replace(/[^\p{L}\p{N} ._-]/gu, "").trim();
}

// Supabase project address without a copied "/rest/v1/" or trailing slash, which break every request.
export function cleanSupabaseUrl(url) {
  return (url || "").trim().replace(/\/(rest|auth|storage)\/v1\/?.*$/i, "").replace(/\/+$/, "");
}

export function answerLines(marks) {
  return Math.min(10, Math.max(2, Math.ceil(Number(marks) * 1.2)));
}

// "work" = blank space with no lines, for calculations (default for Mathematics structured parts).
export function isWorking(space) {
  return space?.type === "work";
}
// Height of a working space, in writing lines (about 2 lines per mark).
export function workingLines(marks) {
  return Math.min(16, Math.max(4, Math.ceil(Number(marks) * 2)));
}
