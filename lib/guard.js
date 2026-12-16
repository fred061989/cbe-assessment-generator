// The paper guard (Fredrick, Dec 2026: "I am charging clients… how do we handle this to avoid at all").
// Checks done in code, after the AI writes a paper and before the teacher sees it. Each finds a mistake that a
// real sample paper had, and says how the question should be written again:
//   - a table with nothing in it, a multiple-choice question with no right answer, a part with no marking scheme;
//   - a counting picture that does not match the numbers in the question;
//   - a question far too long for the grade;
//   - in a young class paper, the same task twice or the same picture twice;
//   - in a Creative Arts paper, one field (music) taking most of the marks;
//   - one sub-strand taking far more than its share of the paper.
// Nothing here calls the AI: lib/generate.js writes the questions again (guardPaper) and keeps a new one only if it
// passes these checks too. A question that still fails keeps a note for the teacher.
import { PICTURES } from "./pictures";

const LANGUAGE = /English|Kiswahili|French|German|Arabic|Mandarin|Indigenous|Literacy|Sign Language/i;
const LETTERS = ["A", "B", "C", "D"];
const words = (t) => String(t || "").split(/\s+/).filter(Boolean).length;
const isYoung = (c) => /^PP/i.test(String(c.grade || "")) || [1, 2, 3].includes(Number(c.grade));
const isPP = (c) => /^PP/i.test(String(c.grade || ""));
const marksOf = (q) => Number(q.marks) || (q.parts || []).reduce((n, p) => n + (Number(p.marks) || 0), 0) || 1;
const textOf = (q) => [q.stem, ...(q.parts || []).map((p) => p.text), ...(q.options || [])].filter(Boolean).join(" ");

// Creative Arts (Grades 4-6) and Creative Arts and Sports (7-9) join three fields.
export const FIELDS = [
  ["SPORTS", "the sport or game itself: skills, rules, phases, fitness, safety", /javelin|handball|football|netball|volleyball|basketball|hockey|rugby|swim|athletic|race|relay|indigenous games|rope|skipping|gymnastic|fitness|ball games|sport/i],
  ["MUSIC", "rhythm, melody, songs, instruments and dance", /rhythm|melody|recorder|song|music|instrument|singing|choir|dance|drum|staff|scale/i],
  ["ART AND DRAMA", "drawing, painting, sculpture, craft, beadwork, storytelling, drama and animation", /draw|paint|sculpt|bead|craft|story|animation|collage|drama|film|pottery|weav|print|etching|puppet|mosaic|model/i],
];
export const isCreative = (c) => /^Creative Arts( and Sports)?$/.test(c.learningArea || "");

// Rows sent as one flat list ("Monday", "12", "Tuesday", "0", …) are cut into rows as wide as the headers.
function fixTable(f) {
  if (f?.type !== "table" || !Array.isArray(f.rows) || !Array.isArray(f.headers) || f.headers.length < 2) return;
  if (f.rows.length && f.rows.every((r) => !Array.isArray(r))) {
    const w = f.headers.length;
    f.rows = Array.from({ length: Math.ceil(f.rows.length / w) }, (_, i) => f.rows.slice(i * w, (i + 1) * w));
  }
}
export function fixTables(paper) {
  for (const s of paper.sections || []) for (const q of s.questions || []) {
    fixTable(q.figure);
    for (const p of q.parts || []) fixTable(p.figure);
  }
}

const emptyTable = (f) => f?.type === "table" && (!Array.isArray(f.rows) || !f.rows.length
  || f.rows.every((r) => !Array.isArray(r) || r.every((x) => !String(x ?? "").trim())));

// The pictures a question shows, by id.
export function picturesOf(q) {
  const ids = [];
  for (const f of [q.figure, ...(q.parts || []).map((p) => p.figure)]) {
    if (f?.type !== "picture") continue;
    if (f.id) ids.push(f.id);
    if (Array.isArray(f.items)) ids.push(...f.items);
    if (Array.isArray(f.groups)) ids.push(...f.groups.map((g) => g?.id));
  }
  return [...new Set(ids.filter(Boolean))];
}

// "7 mangoes" in the words, but 6 mangoes drawn.
function countMismatch(q) {
  const groups = q.figure?.type === "picture" && Array.isArray(q.figure.groups) ? q.figure.groups : null;
  if (!groups?.length) return "";
  const text = textOf(q).toLowerCase();
  for (const id of new Set(groups.map((g) => g?.id))) {
    const name = String(PICTURES[id]?.name || id).toLowerCase().replace(/_/g, " ").split(/\s+/).pop();
    if (!name || name.length < 3) continue;
    const drawn = new Set(groups.filter((g) => g?.id === id).map((g) => Number(g.n)));
    const total = [...groups.filter((g) => g?.id === id)].reduce((n, g) => n + Number(g.n || 0), 0);
    const re = new RegExp(String.raw`\b(\d+)\s+(?:\w+\s+)?${name.replace(/[^a-z]/g, "")}(?:e?s)?\b`, "g");
    for (const m of text.matchAll(re)) {
      const n = Number(m[1]);
      if (!drawn.has(n) && n !== total) return `the picture shows ${[...drawn].join(" and ")} ${name}s but the question says ${n}`;
    }
  }
  return "";
}

// One question on its own: returns why it is wrong (for the teacher, in simple English), or "".
export function questionFault(q, c = {}) {
  for (const f of [q.figure, ...(q.parts || []).map((p) => p.figure)]) if (emptyTable(f)) return "its table is empty";
  if (q.type === "mcq") {
    if (!LETTERS.includes(String(q.answer || "").trim().toUpperCase())) return "it has no correct answer marked";
  } else if ((q.parts || []).some((p) => !String(p.answer ?? "").trim()) && !(q.parts || []).some((p) => p.rubric)) {
    return "a part has no marking scheme";
  }
  const count = countMismatch(q);
  if (count) return count;
  // Long questions (Fredrick, Dec 2026: "many wordings before asking questions"). Language papers carry their
  // texts in the stem, so they are left out.
  const g = Number(c.grade);
  if (g >= 4 && !LANGUAGE.test(c.learningArea || "") && !q.passageId && !c.litPart) {
    // Only the situation: some stems carry their own parts "(a) … (b) …", which are not counted.
    const n = words(String(q.stem || "").split(/(?:^|\n|\s)\(?[a-e]\)\s/)[0]), max = q.type === "mcq" ? (g <= 6 ? 50 : 65) : 90;
    if (n > max) return `the question is too long (${n} words)`;
  }
  return "";
}

// The kind of task a young class question is ("Say the first sound", "Name the pictures" …).
const TASKS = [
  ["sound", /first sound|\bsounds?\b/i], ["name", /\bname\b/i], ["count", /\bcount\b|how many/i], ["colour", /colou?r/i],
  ["draw", /\bdraw\b/i], ["match", /\bmatch\b/i], ["missing", /missing/i], ["pattern", /pattern|\bcopy\b/i], ["read", /\bread\b/i],
];
const taskOf = (q) => (TASKS.find(([, re]) => re.test(String(q.stem || ""))) || [null])[0];

// Introduction, components and analysis sub-strands touch every field; a question moved to a field goes to its own.
const general = (t) => /introduction|components|analysis/i.test(t.subStrand || "");

// Which field a Creative Arts question tests: by its own words first, then by its sub-strand.
function fieldOf(q, fields) {
  const t = textOf(q);
  const hits = fields.map(([, , re]) => (t.match(new RegExp(re.source, "gi")) || []).length);
  const best = Math.max(...hits);
  if (best > 0 && hits.filter((h) => h === best).length === 1) return hits.indexOf(best);
  const s = String(q.meta?.subStrand || "");
  const by = fields.findIndex(([, , re]) => re.test(s));
  return by >= 0 && fields.filter(([, , re]) => re.test(s)).length === 1 ? by : -1;
}

// The whole paper: [{ si, qi, why, fix }] where fix = { topics, note } says how to write the question again.
export function paperFaults(paper, c = {}) {
  const all = [];
  (paper.sections || []).forEach((s, si) => (s.questions || []).forEach((q, qi) => all.push({ q, si, qi })));
  const out = [], taken = new Set();
  const add = (x, why, fix = {}) => { if (taken.has(x.q)) return; taken.add(x.q); out.push({ si: x.si, qi: x.qi, q: x.q, why, fix }); };

  for (const x of all) { const why = questionFault(x.q, c); if (why) add(x, why); }

  if (isYoung(c)) {
    const seenTask = new Map(), seenPic = new Map(), seenStem = new Map();
    for (const x of all) {
      if (x.q.passageId) continue;
      const stem = String(x.q.stem || "").toLowerCase().replace(/\(oral\)|[^a-z ]/g, "").replace(/\s+/g, " ").trim();
      const task = isPP(c) && x.q.type !== "mcq" ? taskOf(x.q) : null;
      const pics = picturesOf(x.q);
      const twinStem = stem.length > 8 && seenStem.get(stem);
      const twinTask = task && seenTask.get(task);
      const twinPic = pics.find((id) => seenPic.has(id));
      if (twinStem || twinTask) add(x, `it is the same task as question ${twinStem || twinTask}`, { note: `This paper already has a task "${x.q.stem}". Write a DIFFERENT kind of task on this sub-strand.` });
      else if (twinPic) add(x, `it uses the same picture as question ${seenPic.get(twinPic)}`, { note: `Do not use these pictures, which the paper already uses: ${[...seenPic.keys()].join(", ")}.` });
      const no = all.indexOf(x) + 1;
      if (stem.length > 8 && !seenStem.has(stem)) seenStem.set(stem, no);
      if (task && !seenTask.has(task)) seenTask.set(task, no);
      for (const id of pics) if (!seenPic.has(id)) seenPic.set(id, no);
    }
  }

  const total = all.reduce((n, x) => n + marksOf(x.q), 0);
  const topics = c.topics || [];
  const free = (x) => !taken.has(x.q) && !x.q.passageId && !x.q.or && !x.q.bankId;

  // Creative Arts: a field with less than half its fair share of marks gets questions moved to it from the
  // field with the most.
  if (isCreative(c) && total) {
    const fields = FIELDS.filter(([, , re]) => topics.some((t) => re.test(t.subStrand || "")));
    if (fields.length >= 2) {
      const fair = total / fields.length;
      const has = fields.map(() => 0), of = new Map();
      for (const x of all) { const f = fieldOf(x.q, fields); of.set(x.q, f); if (f >= 0) has[f] += marksOf(x.q); }
      for (let low = 0; low < fields.length; low++) {
        while (has[low] < fair * 0.5) {
          const top = has.indexOf(Math.max(...has));
          if (top === low || has[top] <= fair) break;
          const pick = all.filter((x) => free(x) && of.get(x.q) === top).sort((a, b) => marksOf(b.q) - marksOf(a.q))
            .find((x) => has[top] - marksOf(x.q) >= fair * 0.5);
          if (!pick) break;
          const [label, what, re] = fields[low];
          const use = topics.filter((t) => re.test(t.subStrand || "") && !general(t));
          add(pick, `the paper had too little ${label.toLowerCase()}`, { topics: use.length ? use : topics, note: `This paper has too few questions on ${label}. Write this question on ${label} (${what}), not on ${fields[top][0].toLowerCase()}.` });
          has[top] -= marksOf(pick.q); has[low] += marksOf(pick.q);
        }
      }
    }
  }

  // One sub-strand with more than 30% of the marks (and over three times its share) when four or more were chosen.
  if (topics.length >= 4 && total) {
    const by = new Map();
    // Questions already being written again (on another field) no longer count for their sub-strand.
    for (const x of all) { const s = x.q.meta?.subStrand; if (s && !taken.has(x.q)) by.set(s, (by.get(s) || 0) + marksOf(x.q)); }
    const cap = Math.max(total * 0.3, (total / topics.length) * 3);
    for (const [sub, m] of by) {
      let left = m;
      const mine = all.filter((x) => free(x) && x.q.meta?.subStrand === sub).sort((a, b) => marksOf(b.q) - marksOf(a.q));
      for (const x of mine) {
        if (left <= cap) break;
        // To the chosen sub-strands with the fewest marks so far.
        const spare = topics.filter((t) => t.subStrand !== sub).sort((a, b) => (by.get(a.subStrand) || 0) - (by.get(b.subStrand) || 0) || general(a) - general(b));
        const to = spare[0];
        if (!to) break;
        add(x, `"${sub.replace(/\s*\(.*$/, "")}" had too many questions`, { topics: [to], note: `This paper already has many questions on ${sub.replace(/\s*\(.*$/, "")}. Write this one on the sub-strand given above.` });
        left -= marksOf(x.q);
        by.set(to.subStrand, (by.get(to.subStrand) || 0) + marksOf(x.q));
      }
    }
  }
  return out;
}
