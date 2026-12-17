// Shared helpers for numbering, totals and labels (used by the page and by both exporters).
import { gradeName } from "./grades.js";
export const LETTERS = ["A", "B", "C", "D"];
export const PART_LABELS = "abcdefghijklmnopqrstuvwxyz".split("");

export function numbered(paper) {
  let n = 0;
  return (paper?.sections || []).map((s) => {
    // "OR" on a section's first question has nothing to pair with: it is an ordinary question.
    const questions = s.questions.map((q, i) => ({ ...q, no: ++n, ...(q.or && i === 0 ? { or: false } : {}) }));
    // A passage, poem or cloze text shared by the questions after it: put it, with its
    // intro line, on the first question of each run of questions that use it.
    for (let i = 0; i < questions.length; i++) {
      const id = questions[i].passageId, ps = id && s.passages?.[id];
      if (!ps || (i > 0 && questions[i - 1].passageId === id)) continue;
      let j = i;
      while (j + 1 < questions.length && questions[j + 1].passageId === id) j++;
      const from = questions[i].no, to = questions[j].no;
      // Blanks [1], [2] … in a cloze passage or a conversation take the numbers of their questions.
      const text = ps.kind === "cloze" || ps.kind === "dialogue" ? String(ps.text || "").replace(/\[(\d+)\]/g, (m, k) => `____${from + Number(k) - 1}____`) : String(ps.text || "");
      questions[i] = { ...questions[i], lead: { kind: ps.kind, title: ps.title || "", intro: passageIntro(ps, from, to), text } };
      // Every question of the run knows its text's kind: cloze and conversation choices are laid out as on the national papers.
      for (let k = i; k <= j; k++) questions[k] = { ...questions[k], inKind: ps.kind };
    }
    return { ...s, questions, total: s.questions.reduce((t, q, i) => t + qMarks(q, i), 0) };
  });
}

// "Answer EITHER question 47 OR question 48": a question with "or" is a choice with the one before it.
// Learners answer one of the two, so only one of them counts in the total.
const qMarks = (q, i = 1) => (q.or && i > 0 ? 0 : Number(q.marks) || 0);
export function choicePairs(paper) {
  const out = [];
  for (const s of numbered(paper)) s.questions.forEach((q, i) => { if (q.or && i > 0) out.push([s.questions[i - 1].no, q.no]); });
  return out;
}
export function choiceLines(paper, sw = false) {
  return choicePairs(paper).map(([a, b]) => (sw ? `Jibu ama swali la ${a} AU swali la ${b}.` : `Answer EITHER question ${a} OR question ${b}.`));
}

// Laid out like the national papers (Dec 2026, from the official English 901/1 sample):
// a blank "____21____" prints as a long line with its number in the middle.
export function blankParts(text) {
  return String(text || "").split(/_{2,}(\d+)_{2,}/).map((t, i) => (i % 2 ? { blank: t } : { text: t })).filter((x) => x.blank || x.text);
}
// A conversation as rows of speaker and words: "Maru: Hello." A line without "Name:" continues the line before.
export function dialogueRows(text) {
  const rows = [];
  for (const line of String(text || "").split("\n")) {
    if (!line.trim()) continue;
    const m = line.match(/^\s*([^:\n]{1,24}):\s*(.*)$/);
    if (m && !/\d$/.test(m[1])) rows.push({ who: m[1].trim(), says: m[2] });
    else if (rows.length) rows[rows.length - 1].says += " " + line.trim();
    else rows.push({ who: "", says: line.trim() });
  }
  return rows;
}
// Paragraphs of a passage, split at blank lines.
export const paragraphs = (text) => String(text || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
// How a multiple-choice question's four answers are laid out: "row" (a cloze blank: A B C D on one line, as the
// national papers do), "list" (a blank in a conversation, or a question with no words of its own: one under another,
// the first on the number's line).
export function optionLayout(q) {
  if (q.type !== "mcq" || String(q.stem || "").trim()) return "normal";
  return q.inKind === "cloze" && q.options.every((o) => String(o || "").length <= 18) ? "row" : "list";
}

// "Read the passage below and answer questions 16 to 20." In Kiswahili for Kiswahili papers.
export function passageIntro(ps, from, to) {
  const sw = ps.lang === "sw", one = from === to;
  if (sw) {
    const what = { poem: "shairi lifuatalo", dialogue: "mazungumzo yafuatayo", notice: "tangazo lifuatalo" }[ps.kind] || "kifungu kifuatacho";
    if (ps.kind === "cloze") return one ? `Soma kifungu kifuatacho. Chagua jibu bora kwa pengo la ${from}.` : `Soma kifungu kifuatacho. Kwa kila pengo, nambari ${from} hadi ${to}, chagua jibu bora kati ya yale uliyopewa.`;
    return `Soma ${what} kisha ujibu ${one ? `swali la ${from}` : `maswali ${from} hadi ${to}`}.`;
  }
  if (ps.kind === "cloze") return one ? `Read the passage below. It has a blank space numbered ${from}. Choose the best answer for it.` : `Read the passage below. It has blank spaces numbered ${from} to ${to}. For each blank space, choose the best answer from the choices given.`;
  // A conversation with blanks [1], [2] … (now numbered) asks for the best reply for each blank.
  if (ps.kind === "dialogue" && /\[\d+\]/.test(ps.text || "")) return one ? `Read the conversation below. It has a blank space numbered ${from}. Choose the best reply for it.` : `Read the conversation below. It has blank spaces numbered ${from} to ${to}. For each blank space, choose the best reply from the choices given.`;
  const what = { poem: "Read the poem", dialogue: "Read the conversation", notice: "Study the notice" }[ps.kind] || "Read the passage";
  return `${what} below and answer ${one ? `question ${from}` : `questions ${from} to ${to}`}.`;
}

export function totalMarks(paper) {
  return (paper?.sections || []).reduce(
    (t, s) => t + s.questions.reduce((u, q, i) => u + qMarks(q, i), 0),
    0
  );
}

export function marksLabel(m, h) {
  if (SW(h)) return `(alama ${m})`;
  return `(${m} mark${Number(m) === 1 ? "" : "s"})`;
}

// The paper's own words (cover, sections, marks, marking scheme) in Kiswahili on Kiswahili papers
// (Fredrick, Dec 2026: a Kiswahili paper should not mix in English). Papers already saved keep their
// English section names, so those are changed here, when the paper is shown or printed.
const SW_SECTION = {
  "Multiple Choice Questions": "Maswali ya Kuchagua Jibu",
  "Structured Questions": "Maswali ya Kuandika Majibu",
  "Choose the correct answer from the choices given.": "Chagua jibu sahihi kutoka kwa majibu uliyopewa.",
  "Answer ALL the questions in the spaces provided.": "Jibu maswali YOTE katika nafasi ulizopewa.",
};
const swSection = (t) => SW_SECTION[t] || String(t || "").replace(/^SECTION\b/, "SEHEMU");
export function paperWords(h) {
  const sw = SW(h);
  return sw ? {
    time: "MUDA: ", totalMarks: "JUMLA YA ALAMA: ", name: "JINA:", adm: "NAMBARI YA USAJILI:", cls: "DARASA:", date: "TAREHE:",
    instr: "MAAGIZO KWA WANAFUNZI", examiner: "Kwa Matumizi ya Mtahini Pekee", section: "Sehemu", max: "Alama ya upeo", score: "Alama ya mwanafunzi",
    level: "Kiwango", total: "JUMLA", paper: "Karatasi", levels: "Viwango: ", or: "AU", scheme: "MWONGOZO WA KUSAHIHISHA", explanations: "Maelezo",
    outcome: "Matokeo", learningOutcome: "Matokeo ya ujifunzaji", pictureKey: "Ufunguo wa picha",
    question: (no, m, or) => `Swali la ${no} (alama ${m})${or ? ` — chaguo na swali la ${no - 1}` : ""}`,
    page: (a, b) => `Ukurasa ${a} kati ya ${b}`,
    sectionName: swSection, sectionText: swSection, grade: (g) => gradeName(g).replace(/^Grade/, "Gredi"),
    key: (t) => String(t).replace("(score %)", "(asilimia ya alama)"),
  } : {
    time: "TIME: ", totalMarks: "TOTAL MARKS: ", name: "NAME:", adm: "ADM NO:", cls: "CLASS:", date: "DATE:",
    instr: "INSTRUCTIONS TO LEARNERS", examiner: "For Examiner's Use Only", section: "Section", max: "Maximum score", score: "Learner's score",
    level: "Performance level", total: "TOTAL", paper: "Paper", levels: "Levels: ", or: "OR", scheme: "MARKING SCHEME", explanations: "Explanations",
    outcome: "Outcome", learningOutcome: "Learning outcome", pictureKey: "Picture key",
    question: (no, m, or) => `Question ${no} (${m} marks)${or ? ` — a choice with question ${no - 1}` : ""}`,
    page: (a, b) => `Page ${a} of ${b}`,
    sectionName: (t) => t, sectionText: (t) => t, grade: (g) => gradeName(g), key: (t) => t,
  };
}
// "SECTION A — MULTIPLE CHOICE QUESTIONS (20 marks)", or in Kiswahili "SEHEMU A — MASWALI YA KUCHAGUA JIBU (alama 20)".
export function sectionHead(s, h, upper = true) {
  const w = paperWords(h), title = s.title ? w.sectionText(s.title) : "";
  return `${w.sectionName(s.name)}${title ? ` — ${upper ? title.toUpperCase() : title}` : ""} ${SW(h) ? `(alama ${s.total})` : `(${s.total} marks)`}`;
}

// The first lines of the instructions say what is really in the paper (Dec 2026). Before, any paper with more
// than one section was told "Section A (multiple choice) and Section B (structured questions)", also a project
// with four written sections, or a paper in three multiple-choice parts (Creative Arts, Social Studies, CRE).
function paperLayout(paper, sw) {
  const secs = (paper?.sections || []).filter((s) => s.questions?.length);
  const kindOf = (s) => {
    const m = s.questions.some((q) => q.type === "mcq"), w = s.questions.some((q) => q.type !== "mcq");
    return m && w ? "both" : m ? "mcq" : "written";
  };
  const name = (s, i) => {
    const t = String(s.name || "").trim();
    const raw = t ? (sw ? swSection(t) : t) : `${sw ? "SEHEMU" : "SECTION"} ${"ABCDEFGH"[i] || i + 1}`;
    return raw.toLowerCase().replace(/(^|[\s:(])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Ii?i?|Iv|Vi?i?)\b/g, (r) => r.toUpperCase());
  };
  const kinds = secs.map(kindOf);
  return { secs, kinds, names: secs.map(name), hasM: kinds.some((k) => k !== "written"), hasW: kinds.some((k) => k !== "mcq") };
}
const andList = (a, and) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} ${and} ${a[a.length - 1]}`);
function layoutLines(paper, sw) {
  const { secs, kinds, names, hasM, hasW } = paperLayout(paper, sw);
  const t = sw
    ? { all: "Jibu maswali YOTE.", and: "na", mcq: "maswali ya kuchagua jibu", written: "maswali ya kuandika majibu", both: "maswali ya kuchagua jibu na ya kuandika majibu",
        has: (n, list) => `Karatasi hii ina sehemu ${["", "moja", "mbili", "tatu", "nne", "tano", "sita"][n] || n}: ${list}.`,
        circle: "zungushia au andika herufi ya jibu sahihi.", write: "andika majibu yako katika nafasi ulizopewa.",
        inS: (l) => `Katika ${l}, `, each: "Kwa kila swali, ", mcqQ: "Kwa maswali ya kuchagua jibu, ", others: "Kwa maswali mengine, " }
    : { all: "Answer ALL the questions.", and: "and", mcq: "multiple choice", written: "structured questions", both: "multiple choice and structured questions",
        has: (n, list) => `This paper has ${["", "one", "two", "three", "four", "five", "six"][n] || n} ${/^part/i.test(names[0] || "") ? "parts" : "sections"}: ${list}.`,
        circle: "circle or write the letter of the correct answer.", write: "write your answers in the spaces provided.",
        inS: (l) => `For ${l}, `, each: "For each question, ", mcqQ: "For the multiple-choice questions, ", others: "For the other questions, " };
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  if (secs.length < 2) return [t.all, cap(hasM ? `${t.each}${t.circle}` : t.write)];
  const same = kinds.every((k) => k === kinds[0]);
  const list = andList(names.map((n, i) => (same ? n : `${n} (${t[kinds[i]]})`)), t.and);
  const how = !hasW ? cap(`${t.each}${t.circle}`) : !hasM ? cap(t.write)
    : kinds.includes("both") ? `${t.mcqQ}${t.circle} ${t.others}${t.write}`
    : `${t.inS(andList(names.filter((n, i) => kinds[i] === "mcq"), t.and))}${t.circle} ${t.inS(andList(names.filter((n, i) => kinds[i] === "written"), t.and))}${t.write}`;
  return [`${t.has(secs.length, list)} ${t.all}`, how];
}

export function defaultInstructions(header, paper) {
  if (SW(header) && !header?.instructions?.trim()) {
    return [
      "Andika jina lako, nambari ya usajili na darasa katika nafasi zilizoachwa hapo juu.",
      ...layoutLines(paper, true),
      ...choiceLines(paper, true),
      "Alama za kila swali zimeonyeshwa katika mabano.",
      "Usiandike pembeni mwa karatasi.",
    ];
  }
  const list = [
    "Write your name, admission number and class in the spaces provided above.",
    ...layoutLines(paper, false),
    ...choiceLines(paper),
    "Marks for each question are shown in brackets.",
    "Do not write in the margins.",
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

// Writing lines for a part: a set count (a composition gets a whole page), else by its marks.
export function answerLines(marks, space) {
  if (space?.type === "lines" && Number(space.count) > 0) return Math.min(60, Number(space.count));
  return Math.min(8, Math.max(2, Math.ceil(Number(marks)))); // one line a mark, at least two: no wasted space
}
// "(a)": not shown for a question with one part and no text of its own (a composition).
export const partLabel = (q, i) => (q.parts.length === 1 ? "" : `(${PART_LABELS[i]})`);
// Project steps the teacher watches and scores: nothing to write. A table: column headings and row labels, cells empty.
export const noSpace = (space) => space?.type === "none";
export const isTable = (space) => space?.type === "table" && space.columns?.length && space.rows?.length;

// "work" = blank space with no lines, for calculations (default for Mathematics structured parts).
export function isWorking(space) {
  return space?.type === "work";
}
// Height of a working space, in writing lines of about 5.6 mm: about 3.5 lines per mark, at least 4 cm,
// so a 4-mark Maths part gets about 8 cm and a 10-mark part most of a page, as on national Maths papers.
export function workingLines(marks) {
  return Math.min(36, Math.max(7, Math.ceil(Number(marks) * 3.5)));
}

// ---------- National-style cover (full junior school papers) ----------
// Laid out like the KJSEA sample papers: candidate box, code, subject and paper, time, numbered
// instructions and, for written questions, a "For official use only" grid of tasks by strand.
// Never prints the names of the national bodies: the school's own name goes at the top.
const SW = (h) => /Kiswahili/i.test(h?.learningArea || "");
const shortStrand = (s) => String(s || "").replace(/^\s*\d+(\.\d+)*\s*/, "").trim();

// perQuestion: each written question is its own task (lower primary papers).
const LIT_NAMES = { composition: ["Composition", "Insha"], oral: ["Oral narrative", "Fasihi simulizi"], poem: ["Poetry", "Ushairi"], play: ["Play", "Tamthilia"], novella: ["Novella", "Novela"] };
// name(q): the row's name, in place of the question's strand.
export function coverTasks(paper, perQuestion = false, name = null) {
  const tasks = [];
  for (const s of numbered(paper)) {
    for (const [qi, q] of s.questions.entries()) {
      if (q.type === "mcq") continue;
      const label = (name && name(q)) || shortStrand(q.meta?.strand);
      const key = perQuestion ? `${q.no}|${label}` : label || "—";
      let t = tasks.find((x) => x.key === key);
      if (!t) tasks.push((t = { key, nos: [], max: 0 }));
      t.nos.push(q.no);
      t.max += qMarks(q, qi);
    }
  }
  return tasks.map((t, i) => ({ ...t, label: `Task ${i + 1}`, strand: perQuestion ? t.key.split("|")[1] : t.key === "—" ? "" : t.key }));
}

// National-style Maths papers put a "Working Space" box beside each multiple-choice question.
// PP1 to Grade 9: school papers look like the national papers (Fredrick, Dec 2026): multiple choice in two columns
// with a line down the middle, and Mathematics with the working space beside each question.
export const schoolGrade = (g) => /^PP[12]$/i.test(String(g)) || (Number(g) >= 1 && Number(g) <= 9);
// PP1 to Grade 3: the short one-sheet paper (lib/exportPdf.js, youngPaper).
export const youngGrade = (g) => /^PP[12]$/i.test(String(g)) || [1, 2, 3].includes(Number(g));
export const twoColumnMcq = (h) => Boolean(h?.national || schoolGrade(h?.grade));
export function mcqWorkingSpace(h) {
  return Boolean(twoColumnMcq(h) && /Mathemat/i.test(h?.learningArea || ""));
}

// "Saa 1 dakika 45" for Kiswahili papers.
function swTime(m) {
  m = Number(m);
  if (!m) return "";
  const hrs = Math.floor(m / 60), min = m % 60;
  return [hrs ? `Saa ${hrs}` : "", min ? `${hrs ? "dakika" : "Dakika"} ${min}` : ""].filter(Boolean).join(" ");
}

// A word box at the end of a stem ("Words: cat, run, red" or "Maneno: …"), printed in a frame as on lower primary papers.
export function wordBox(stem) {
  const m = String(stem || "").match(/^([\s\S]*?)\n\s*(?:Words|Maneno)\s*:\s*(.+)\s*$/i);
  return m ? { text: m[1].trim(), words: m[2].split(/\s*,\s*/).filter(Boolean) } : { text: stem || "", words: null };
}

// Score bands for the four levels, scaled from 50 marks: EE 48-50, ME 40-47, AE 30-39, BE 0-29.
// Pre-primary papers use lower cut points: EE 35-50, ME 25-34, AE 13-24, BE 0-12 of 50.
export function levelBands(total, sw = false, cuts = [0.96, 0.8, 0.6]) {
  const t = Number(total) || 0, at = (f) => Math.round(t * f);
  const names = sw ? ["Kuzidi Matarajio", "Kufikia Matarajio", "Kukaribia Matarajio", "Chini ya Matarajio"] : ["Exceeds Expectation", "Meets Expectation", "Approaching Expectation", "Below Expectation"];
  const lo = [at(cuts[0]), at(cuts[1]), at(cuts[2]), 0], hi = [t, at(cuts[0]) - 1, at(cuts[1]) - 1, at(cuts[2]) - 1];
  return { title: sw ? "Viwango" : "Levels", rows: names.map((n, i) => ({ name: n, short: ["EE", "ME", "AE", "BE"][i], range: `${lo[i]}–${hi[i]}` })) };
}

export function nationalCover(h, paper) {
  const sw = SW(h);
  const secs = numbered(paper);
  const mcqNos = secs.flatMap((s) => s.questions.filter((q) => q.type === "mcq").map((q) => q.no));
  const wrNos = secs.flatMap((s) => s.questions.filter((q) => q.type !== "mcq").map((q) => q.no));
  const onlyMcq = mcqNos.length > 0 && wrNos.length === 0;
  const range = (a) => (a.length > 1 ? `${a[0]} to ${a[a.length - 1]}` : String(a[0]));
  const rangeSw = (a) => (a.length > 1 ? `${a[0]} hadi ${a[a.length - 1]}` : String(a[0]));
  const maths = /Mathematics/i.test(h?.learningArea || "");
  // Grade 6 papers (KPSEA style): the answer sheet has a circle for each letter, shaded with an HB pencil.
  const circles = [4, 5, 6].includes(Number(h?.grade));
  // Lower primary (Grades 1-3): a few tasks, each given a performance level.
  const pp = ["PP1", "PP2"].includes(String(h?.grade));
  const lower = pp || [1, 2, 3].includes(Number(h?.grade));
  // Project and practical papers: the kind of task is kept on each question (meta.task).
  const task = secs.flatMap((s) => s.questions).find((q) => q.meta?.task)?.meta.task || "";
  const practical = task === "practical";
  let list;
  if (practical) {
    list = [
      `This paper has ${secs.length === 2 ? "two sections, A and B," : secs.length > 2 ? `${secs.length} sections` : "one task"} with a total of ${totalMarks(paper)} marks.`,
      "Read the instructions for each task and follow the steps carefully.",
      "Observe all the safety measures given.",
      "Write your observations and answers in the spaces provided.",
    ];
  } else if (task) {
    list = [
      "Work in groups of 4 to 5 learners.",
      "Every member of the group must take an active part in the project.",
      "Use materials found around you wherever you can.",
      "Ask your subject teacher for help if anything is not clear.",
    ];
  } else if (pp) {
    list = ["The teacher writes the learner's name and the date in the spaces above.", "The teacher reads each task aloud.", "Do ALL the tasks.", "For oral tasks, the learner answers aloud and the teacher writes the answer."];
  } else if (lower) {
    list = sw
      ? ["Andika jina lako na tarehe katika nafasi zilizo hapo juu.", "Fanya kazi ZOTE.", "Andika majibu yako katika nafasi ulizopewa.", "Msikilize mwalimu wako. Mwalimu anaweza kukusomea maswali."]
      : ["Write your name and the date in the spaces above.", "Do ALL the tasks.", "Write your answers in the spaces given.", "Listen to your teacher. Your teacher may read the tasks to you."];
  } else if (onlyMcq && circles) {
    list = sw
      ? [
          `Umepewa kijitabu hiki cha maswali na karatasi ya majibu. Kijitabu hiki kina maswali ${mcqNos.length}. Jibu maswali yote.`,
          "Fanyia kazi yako yote ya kujaribu katika kijitabu hiki.",
          "Ukishachagua jibu lako, lionyeshe kwenye KARATASI YA MAJIBU, wala si katika kijitabu hiki.",
          "Weka karatasi ya majibu ikiwa safi. Usiikunje.",
          "Tumia penseli ya kawaida ya HB.",
          `Kwa kila swali, ${rangeSw(mcqNos)}, umepewa majibu manne: A, B, C na D. Kila herufi imo ndani ya kiduara. Jibu MOJA tu ndilo sahihi.`,
          "Kwenye karatasi ya majibu, jaza kiduara chenye herufi ya jibu ulilochagua. Hakikisha jibu lako kabla ya kujaza kiduara.",
          "Usiweke alama yoyote nje ya viduara. Kwa kila swali, jaza kiduara KIMOJA tu.",
        ]
      : [
          `You have been given this question paper and a separate answer sheet. The question paper has ${mcqNos.length} questions. Answer ALL the questions.`,
          ...(maths ? ["Do all your rough work in the Working Space on this question paper."] : ["Do any rough work on this question paper."]),
          "When you have chosen your answer, mark it on the ANSWER SHEET, NOT on this question paper.",
          "Keep the answer sheet clean. Do NOT fold it.",
          "Use an ordinary HB pencil.",
          `Each of the questions ${range(mcqNos)} has four choices: A, B, C and D. Each letter is inside a circle. Only ONE choice is correct.`,
          "On the answer sheet, shade the WHOLE circle with the letter you have chosen. Be sure of your answer before you shade.",
          "Do NOT make any marks outside the circles. For each question, shade ONLY ONE circle.",
        ];
    // A whole 605 paper: say which questions are in which part.
    const named = secs.filter((s) => s.name && s.questions.length);
    if (named.length > 1) list.splice(1, 0, `The paper has ${["", "", "two", "three", "four"][named.length] || named.length} parts: ${named.map((s) => `${s.name.replace(/^PART\s+([IVX]+):\s*/i, "Part $1, ").replace(/(, )(.*)$/, (m, a, b) => a + b.toLowerCase().replace(/\b\w/g, (x) => x.toUpperCase()))} (questions ${s.questions[0].no} to ${s.questions[s.questions.length - 1].no})`).join("; ")}.`);
  } else if (onlyMcq) {
    list = sw
      ? [
          `Umepewa kijitabu hiki na karatasi ya majibu. Kijitabu hiki kina maswali ${mcqNos.length}.`,
          "Jibu maswali yote kwenye karatasi ya majibu uliyopewa, wala si katika kijitabu hiki.",
          "Fanyia kazi yako yote ya kujaribu katika kijitabu hiki.",
          "Tumia penseli ya kawaida ya HB.",
          `Kwa kila swali, ${rangeSw(mcqNos)}, umepewa majibu manne: A, B, C na D. Jibu moja tu ndilo sahihi.`,
          "Kwenye karatasi ya majibu, chora kistari kizito ndani ya kisanduku chenye herufi ya jibu ulilochagua.",
          "Kwa kila swali, chora kistari katika kisanduku kimoja tu.",
        ]
      : [
          `You have been given this question paper and a separate answer sheet. The question paper has ${mcqNos.length} multiple-choice questions.`,
          "Answer ALL questions on the ANSWER SHEET provided, NOT on the question paper.",
          "Do all the necessary rough work on the question paper.",
          "Use an ordinary HB pencil.",
          `Each of the questions ${range(mcqNos)} has four options: A, B, C and D. Only ONE option is correct. Choose it.`,
          "On the answer sheet, draw a DARK LINE inside the box with the letter you have chosen.",
          "For each question, mark ONLY ONE box.",
        ];
  } else {
    const two = mcqNos.length > 0 && wrNos.length > 0;
    list = sw
      ? [
          "Andika jina lako na nambari yako ya tathmini katika nafasi uliyoachiwa hapo juu.",
          "Andika jina na nambari ya shule yako katika nafasi uliyoachiwa hapo juu.",
          "Tia sahihi na uandike tarehe ya tathmini katika nafasi uliyoachiwa hapo juu.",
          ...(secs.length > 1 ? [`Karatasi hii ina sehemu ${secs.length === 2 ? "mbili: A na B" : "tatu: A, B na C"}.`] : []),
          ...(two ? [`Sehemu ya A ina maswali ya kuchagua jibu, ${rangeSw(mcqNos)}. Jibu maswali hayo kwenye karatasi ya majibu uliyopewa.`] : []),
          "Jibu maswali yote.",
          "Andika majibu yote katika nafasi ulizoachiwa katika kijitabu hiki.",
          ...choiceLines(paper, true),
          "Usitoe ukurasa wowote kutoka kwenye kijitabu hiki.",
          "Majibu yote ni lazima yaandikwe kwa lugha ya Kiswahili.",
        ]
      : [
          "Write your name and assessment number in the spaces provided above.",
          "Write the name and code of your school in the spaces provided above.",
          "Sign and write the date of the assessment in the spaces provided above.",
          ...(secs.length > 1 ? [`This paper consists of ${secs.length === 2 ? "two sections: A and B" : "three sections: A, B and C"}.`] : []),
          ...(two
            ? [
                `Section A has multiple-choice questions numbered ${range(mcqNos)}.`,
                `Section B has short structured questions numbered ${range(wrNos)}.`,
                "Answer ALL the questions in Section A on the separate ANSWER SHEET provided.",
                "Answer ALL the questions in Section B in the spaces provided in this question paper.",
              ]
            : ["Answer ALL the questions.", "Write ALL the answers in the spaces provided in this question paper."]),
          ...(maths
            ? [
                `Show all your working${two ? " in Section B" : ""} in the spaces provided.`,
                "Non-programmable calculators may be used, except where stated otherwise.",
                "Give non-exact answers correct to 3 significant figures, and angles in degrees correct to 1 decimal place, unless a different accuracy is asked for.",
                "For π, use either the calculator value or 3.142.",
              ]
            : []),
          ...choiceLines(paper),
          "Do NOT remove any page from this question paper.",
          "Answer ALL the questions in English.",
        ];
  }
  if (h?.instructions?.trim()) list = h.instructions.split("\n").filter(Boolean);
  // Language Paper 2: one row per question, named by its part (Composition, Oral narrative, ...).
  const lit = secs.some((s) => s.questions.some((q) => q.meta?.litPart));
  const tasks = onlyMcq ? [] : coverTasks(paper, lower || Boolean(task) || lit, lit ? (q) => LIT_NAMES[q.meta?.litPart]?.[sw ? 1 : 0] : null);
  return {
    sw,
    circles: onlyMcq && circles,
    box: !onlyMcq,
    boxRows: lower
      ? sw ? [["Jina la Mwanafunzi", "Nambari ya Tathmini"], ["Jina la Shule", "Tarehe"]] : [["Learner's Name", "Assessment Number"], ["School Name", "Date"]]
      : sw
      ? [["Jina la Mtahiniwa", "Nambari ya Tathmini"], ["Jina la Shule", "Msimbo wa Shule"], ["Sahihi ya Mtahiniwa", "Tarehe"]]
      : [["Candidate's Name", "Assessment Number"], ["School Name", "School Code"], ["Candidate's Signature", "Date"]],
    school: (h?.school || "").toUpperCase(),
    exam: [h?.examTitle, [h?.term, h?.year].filter(Boolean).join(" ")].filter(Boolean).join(" — ").toUpperCase(),
    code: h?.paperCode || "",
    subject: `${(h?.subject || h?.learningArea || "").toUpperCase()}${h?.paperSub ? ` (${h.paperSub})` : ""}`,
    paperLine: h?.paperName || "",
    grade: h?.grade ? (sw ? gradeName(h.grade).replace(/^Grade/, "Gredi") : gradeName(h.grade)) : "",
    time: sw ? `Muda: ${swTime(h?.minutes) || h?.time || ""}` : `Time: ${(h?.timeText || h?.time || "").replace(/^\w/, (x) => x.toUpperCase())}`,
    instrTitle: lower || task ? (sw ? "MAAGIZO KWA WANAFUNZI" : "INSTRUCTIONS TO LEARNERS") : sw ? "MAAGIZO KWA WATAHINIWA" : "INSTRUCTIONS TO CANDIDATES",
    instructions: list,
    officialTitle: sw ? "Kwa Matumizi ya Mtahini Pekee" : "For official use only",
    tasks,
    // Lower primary: the whole paper's score gives the level, as on the school papers Fredrick shared (48-50, 40-47, 30-39, 0-29 of 50).
    bands: lower ? levelBands(totalMarks(paper), sw, pp ? [0.7, 0.5, 0.26] : undefined) : null,
    head: lower
      ? sw ? { task: "Kazi", qs: "Swali", max: "Alama ya upeo", score: "Alama ya mwanafunzi", total: "JUMLA" } : { task: "Task", qs: "Question", max: "Maximum score", score: "Learner's score", total: "TOTAL" }
      : sw ? { task: "Zoezi", qs: "Maswali", max: "Alama ya upeo", score: "Alama ya mtahiniwa", total: "JUMLA" } : { task: "Task", qs: "Question numbers", max: "Maximum score", score: "Candidate's score", total: "TOTAL" },
    pages: (n) => (sw ? `Kijitabu hiki kina kurasa ${n} zilizopigwa chapa.` : `This paper consists of ${n} printed pages.`),
    check: sw ? "Hakikisha kuwa kurasa zote zipo na maswali yote yamo." : "Check that all the pages are printed and that no questions are missing.",
    turnOver: sw ? "Geuza ukurasa" : "Turn over",
    last: sw ? "HUU NDIO UKURASA WA MWISHO." : "THIS IS THE LAST PRINTED PAGE.",
  };
}

// Powers written as 2^5 or x^(n+1) are shown raised (2⁵) on the screen, in the PDF and in Word.
// Returns [{ text, sup }] runs; text with no ^ comes back as one plain run.
const POWER = /\^(\([^()\s]{1,12}\)|[−-]?[0-9A-Za-z]+(?:\.[0-9]+)?)/g;
// A minus sign the AI typed as a hyphen, printed as a real minus (−): a hyphen is short and easy to miss, so
// "-5" could be read as 5. Only where it is plainly a minus: a negative number ("-5", "(-3)", "= -2") and a
// sum with spaces ("120 - 96", "x - 2"). Words ("Mid-Term"), dates ("2024-12-17") and ranges ("Grades 4 - 6",
// "pages 5 - 10") stay as they are. Only how the paper looks changes, never the saved words.
const RANGE_WORD = /\b(grades?|ages?|pages?|years?|between|from|questions?|chapters?|units?|darasa|kurasa|maswali|miaka)\s+$/i;
export function minusSigns(t) {
  if (!String(t ?? "").includes("-")) return String(t ?? "");
  return String(t)
    .replace(/(\d|\)|(?<![A-Za-z])[A-Za-z])( +)-( +)(?=[\d(]|[A-Za-z](?![A-Za-z]))/g, (m, a, s1, s2, at, all) => (RANGE_WORD.test(all.slice(Math.max(0, at - 20), at).replace(/\d+$/, "")) ? m : `${a}${s1}−${s2}`))
    .replace(/(^|[\s(=,:;[{^])-(?=\d)/g, "$1−");
}

export function powerRuns(t) {
  const s = minusSigns(t);
  if (!s.includes("^")) return [{ text: s }];
  const out = [];
  let last = 0;
  for (const m of s.matchAll(POWER)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) });
    out.push({ text: m[1].replace(/^\((.*)\)$/, "$1"), sup: true });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last) });
  return out.length ? out : [{ text: s }];
}

// Deleting or moving a question in the editor, without breaking a cloze passage or conversation, whose blanks
// [1], [2] … take the numbers of their questions in order (Dec 2026).
//   Delete a blank question: its blank is filled with its right answer and the later blanks move up one.
//   A blank question is not moved: its number is the number of its blank, in the passage's order.
//   A move that would split a passage's questions apart (or put another question among them) is not made.
// Each changes the section in place and returns true when it did something.
const BLANKY = (ps) => ps && (ps.kind === "cloze" || ps.kind === "dialogue");
const blankNo = (qs, qi) => {
  const q = qs[qi];
  if (String(q.stem || "").trim()) return 0;
  return qs.slice(0, qi + 1).filter((x) => x.passageId === q.passageId && !String(x.stem || "").trim()).length;
};
export function removeQuestion(s, qi) {
  const qs = s.questions, q = qs[qi];
  if (!q) return false;
  const ps = q.passageId && s.passages?.[q.passageId];
  const k = BLANKY(ps) ? blankNo(qs, qi) : 0;
  if (k) {
    const right = q.type === "mcq" ? String(q.options?.[LETTERS.indexOf(q.answer)] ?? "").trim() : "";
    ps.text = String(ps.text || "").replace(/\[(\d+)\]/g, (m, n) => (Number(n) === k ? right || "____" : Number(n) > k ? `[${Number(n) - 1}]` : m));
  }
  // "Answer EITHER … OR …": with one of the pair gone, the other is an ordinary question again
  // (before, the second one paired itself with the question before the deleted one).
  if (!q.or && qs[qi + 1]?.or) delete qs[qi + 1].or;
  qs.splice(qi, 1);
  return true;
}
export function moveQuestion(s, qi, dir) {
  const qs = s.questions, j = qi + dir;
  if (j < 0 || j >= qs.length) return false;
  const a = qs[qi], b = qs[j];
  const together = (list) => {
    const seen = new Set();
    for (let i = 0; i < list.length; i++) {
      const id = list[i].passageId;
      if (!id || (i > 0 && list[i - 1].passageId === id)) continue;
      if (seen.has(id)) return false;
      seen.add(id);
    }
    return true;
  };
  const next = [...qs];
  [next[qi], next[j]] = [next[j], next[qi]];
  if (!together(next)) return false;
  // An EITHER/OR pair stays together: its two questions may swap, with "OR" still between them.
  const lo = Math.min(qi, j), hi = lo + 1;
  const inPair = (i) => (qs[i]?.or && i > 0) || qs[i + 1]?.or;
  if (qs[hi].or) {
    const first = { ...next[lo] }, second = { ...next[hi] };
    delete first.or;
    second.or = true;
    next[lo] = first; next[hi] = second;
  } else if (inPair(qi) || inPair(j)) return false;
  for (const [x, i] of [[a, qi], [b, j]]) if (BLANKY(x.passageId && s.passages?.[x.passageId]) && blankNo(qs, i)) return false;
  s.questions = next;
  return true;
}

// ---- Paying at print (the hub, Dec 2026) ----
// A paper is free to build, read and edit. It is paid once, when it is first printed, downloaded, shared or put
// online. After that it prints again for free, and up to FREE_CHANGES questions may be added or swapped; more
// than that makes it a new paper. Each question has an id (qid) so word edits are not counted as new questions.
// Papers made before this (no "v") were paid when they were made.
export const FREE_CHANGES = 10;
const newId = () => Math.random().toString(36).slice(2, 10);
export function withIds(paper) {
  if (!paper?.sections) return paper;
  let changed = false;
  const sections = paper.sections.map((s) => ({
    ...s,
    questions: s.questions.map((q) => { if (q.qid) return q; changed = true; return { ...q, qid: newId() }; }),
  }));
  return changed ? { ...paper, sections } : paper;
}
export const qidsOf = (paper) => (paper?.sections || []).flatMap((s) => s.questions.map((q) => q.qid).filter(Boolean));
// { paid, left }: left is how many more questions may still be added or swapped for free.
export function paidInfo(paper) {
  if (!paper?.v) return { paid: true, left: Infinity, legacy: true };
  if (!paper.paid?.base) return { paid: false, left: 0 };
  const base = new Set(paper.paid.base);
  const fresh = qidsOf(paper).filter((id) => !base.has(id)).length;
  return { paid: fresh <= FREE_CHANGES, left: Math.max(0, FREE_CHANGES - fresh), fresh };
}

// ---- Building a paper question by question ----
const MCQ_SECTION = { name: "", title: "Multiple Choice Questions", instructions: "Answer ALL the questions. Choose the correct answer from the choices given." };
const WRITTEN_SECTION = { name: "", title: "Structured Questions", instructions: "Answer ALL the questions in the spaces provided." };
// With both kinds, multiple choice is Section A and written questions Section B; with one kind, no section names.
function nameSections(paper) {
  const both = paper.sections.length > 1;
  paper.sections.forEach((s, i) => { s.name = both ? `SECTION ${"ABCD"[i]}` : ""; s.title = both ? s.title || "" : ""; });
}
// Adds questions (one, or a passage with its questions) to the right section. Returns the new paper.
export function placeQuestions(paper, questions, passage) {
  const next = structuredClone(paper || { sections: [] });
  next.sections ||= [];
  const type = questions[0]?.type === "mcq" ? "mcq" : "structured";
  const isType = (s) => s.questions.length ? s.questions.every((q) => (q.type === "mcq") === (type === "mcq")) : s.kind === type;
  let s = next.sections.find(isType);
  if (!s) {
    s = { ...(type === "mcq" ? MCQ_SECTION : WRITTEN_SECTION), kind: type, questions: [] };
    if (type === "mcq") next.sections.unshift(s); else next.sections.push(s);
  }
  let qs = questions.map((q) => { const c = structuredClone(q); delete c.no; delete c.or; delete c.lead; delete c.passageId; return c; });
  if (passage?.text) {
    const id = `p${newId()}`;
    s.passages = { ...(s.passages || {}), [id]: { kind: passage.kind || "passage", title: passage.title || "", text: passage.text, ...(passage.lang ? { lang: passage.lang } : {}) } };
    qs = qs.map((q) => ({ ...q, passageId: id }));
  }
  s.questions.push(...qs);
  nameSections(next);
  return withIds(next);
}
// A paper the teacher builds drops a section once its last question is deleted, and the others are named again.
export function tidyBuilt(paper) {
  if (!paper?.built || !paper.sections?.some((s) => !s.questions.length)) return paper;
  const next = { ...paper, sections: paper.sections.filter((s) => s.questions.length).map((s) => ({ ...s })) };
  nameSections(next);
  return next;
}
