// Shared helpers for numbering, totals and labels (used by the page and by both exporters).
import { gradeName } from "./grades.js";
export const LETTERS = ["A", "B", "C", "D"];
export const PART_LABELS = "abcdefghijklmnopqrstuvwxyz".split("");

export function numbered(paper) {
  let n = 0;
  return (paper?.sections || []).map((s) => {
    const questions = s.questions.map((q) => ({ ...q, no: ++n }));
    // A passage, poem or cloze text shared by the questions after it: put it, with its
    // intro line, on the first question of each run of questions that use it.
    for (let i = 0; i < questions.length; i++) {
      const id = questions[i].passageId, ps = id && s.passages?.[id];
      if (!ps || (i > 0 && questions[i - 1].passageId === id)) continue;
      let j = i;
      while (j + 1 < questions.length && questions[j + 1].passageId === id) j++;
      const from = questions[i].no, to = questions[j].no;
      const text = ps.kind === "cloze" ? String(ps.text || "").replace(/\[(\d+)\]/g, (m, k) => `____${from + Number(k) - 1}____`) : String(ps.text || "");
      questions[i] = { ...questions[i], lead: { kind: ps.kind, title: ps.title || "", intro: passageIntro(ps, from, to), text } };
    }
    return { ...s, questions, total: s.questions.reduce((t, q) => t + (Number(q.marks) || 0), 0) };
  });
}

// "Read the passage below and answer questions 16 to 20." In Kiswahili for Kiswahili papers.
export function passageIntro(ps, from, to) {
  const sw = ps.lang === "sw", one = from === to;
  if (sw) {
    const what = { poem: "shairi lifuatalo", dialogue: "mazungumzo yafuatayo", notice: "tangazo lifuatalo" }[ps.kind] || "kifungu kifuatacho";
    if (ps.kind === "cloze") return one ? `Soma kifungu kifuatacho. Chagua jibu bora kwa pengo la ${from}.` : `Soma kifungu kifuatacho. Kwa kila pengo, nambari ${from} hadi ${to}, chagua jibu bora kati ya yale uliyopewa.`;
    return `Soma ${what} kisha ujibu ${one ? `swali la ${from}` : `maswali ${from} hadi ${to}`}.`;
  }
  if (ps.kind === "cloze") return one ? `Read the passage below. Choose the best answer for blank ${from}.` : `Read the passage below. For each numbered blank, ${from} to ${to}, choose the best answer from the choices given.`;
  const what = { poem: "Read the poem", dialogue: "Read the conversation", notice: "Study the notice" }[ps.kind] || "Read the passage";
  return `${what} below and answer ${one ? `question ${from}` : `questions ${from} to ${to}`}.`;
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
