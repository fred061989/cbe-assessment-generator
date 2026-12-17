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
import { hasPoem, noPoemNote, poemsOf } from "./poem";
export { hasPoem, noPoemNote, poemsOf } from "./poem";

export const LANGUAGE = /English|Kiswahili|French|German|Arabic|Mandarin|Indigenous|Literacy|Sign Language/i;
const LETTERS = ["A", "B", "C", "D"];
const words = (t) => String(t || "").split(/\s+/).filter(Boolean).length;
const isYoung = (c) => /^PP/i.test(String(c.grade || "")) || [1, 2, 3].includes(Number(c.grade));
const isPP = (c) => /^PP/i.test(String(c.grade || ""));
const marksOf = (q) => Number(q.marks) || (q.parts || []).reduce((n, p) => n + (Number(p.marks) || 0), 0) || 1;
// "1.2 Metals and Alloys (physical properties …)" and "Metals and Alloys" are the same sub-strand.
export const subKey = (s) => String(s || "").replace(/\s*\(.*$/, "").replace(/^[\d.]+\s*/, "").trim().toLowerCase();
const STOP = new Set("which what with that this from they their there these those have been were will shall your when where shows below above figure table following each into than then them used uses using give state name explain write learner learners class school".split(" "));
const keyWords = (q) => new Set((String([q.stem, ...(q.parts || []).map((p) => p.text)].join(" ")).toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !STOP.has(w)));
const figKey = (f) => (f ? JSON.stringify(f, Object.keys(f).sort()) : "");
const textOf = (q) => [q.stem, ...(q.parts || []).map((p) => p.text), ...(q.options || [])].filter(Boolean).join(" ");

// Creative Arts (Grades 4-6) and Creative Arts and Sports (7-9) join three fields.
export const FIELDS = [
  ["SPORTS", "the sport or game itself: skills, rules, phases, fitness, safety", /javelin|handball|football|netball|volleyball|basketball|hockey|rugby|swim|athletic|race|relay|indigenous games|rope|skipping|gymnastic|fitness|ball games|sport/i],
  ["MUSIC", "rhythm, melody, songs, instruments and dance", /rhythm|melody|recorder|song|music|instrument|singing|choir|dance|drum|staff|scale|crotchet|minim|quaver|semibreve|beats?\b|tune|time signature|key signature/i],
  ["ART AND DRAMA", "drawing, painting, sculpture, craft, beadwork, storytelling, drama, film and photography", /draw|paint|sculpt|bead|craft|story|animation|collage|drama|film|pottery|weav|print|etching|puppet|mosaic|model|photo|camera|logo|poster|costume|stage|script|\bplay\b|colou?r/i],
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
// A table typed into the words with "|" ("Material | Type | Pages"): printed as a real table, and never twice
// (an English Grade 8 paper printed the typed lines and then the same table under them).
function pipeTable(t) {
  const lines = String(t || "").split("\n");
  const cells = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());
  const width = (l) => (l.includes("|") ? cells(l).length : 0);
  const at = lines.findIndex((l, i) => width(l) >= 2 && width(lines[i + 1] || "") === width(l));
  if (at < 0) return null;
  let end = at;
  while (end < lines.length && width(lines[end]) === width(lines[at])) end++;
  const rows = lines.slice(at, end).filter((l) => !/^[\s|:-]+$/.test(l)).map(cells);
  if (rows.length < 3) return null;
  const text = [...lines.slice(0, at), ...lines.slice(end)].join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { text, table: { type: "table", headers: rows[0], rows: rows.slice(1) } };
}
export function fixTables(paper) {
  for (const s of paper.sections || []) for (const q of s.questions || []) {
    fixTable(q.figure);
    for (const p of q.parts || []) fixTable(p.figure);
    // A prism the question calls right-angled is drawn with its right angle.
    if (q.figure?.type === "prism" && /right[- ]angled/i.test(q.stem || "")) q.figure.right = true;
    if (q.type === "mcq") continue;
    const t = pipeTable(q.stem);
    if (t && (!q.figure || q.figure.type === "table")) { q.stem = t.text; if (!q.figure) q.figure = t.table; }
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
  if (c.noPoem && hasPoem(q)) return "it has a poem or song, and the paper already has one";
  for (const f of [q.figure, ...(q.parts || []).map((p) => p.figure)]) if (emptyTable(f)) return "its table is empty";
  if (q.type === "mcq") {
    if (!LETTERS.includes(String(q.answer || "").trim().toUpperCase())) return "it has no correct answer marked";
    // The right answer in the question's own words, and no wrong one ("… the Kikuyu's, the Bantu group?" →
    // Kikuyu; "a claw hammer … which part pulls out nails?" → Claw). Language papers quote their texts, so not there.
    if (!LANGUAGE.test(c.learningArea || "") && !q.passageId) {
      const k = LETTERS.indexOf(String(q.answer).trim().toUpperCase());
      const has = (o) => { const t = String(o || "").toLowerCase().replace(/[.\s]+$/, "").trim(); return t.length >= 4 && new RegExp(`(?<![a-z0-9])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`).test(String(q.stem || "").toLowerCase()); };
      if (has(q.options?.[k]) && !(q.options || []).some((o, i) => i !== k && has(o))) return "its question gives away the answer";
    }
  } else if ((q.parts || []).some((p) => !String(p.answer ?? "").trim()) && !(q.parts || []).some((p) => p.rubric)) {
    return "a part has no marking scheme";
  }
  // "A is a contour line, B is the summit …" in the words, with the letters on the picture: the answer is given away.
  const lettered = [q.figure, ...(q.parts || []).map((p) => p.figure)].some((f) => f?.labels === "letters");
  if (lettered && (String(q.stem || "").match(/\b[A-H] (?:is|are|shows|marks) (?:an?|the)\b/g) || []).length >= 2) return "it tells the learner which letter is which";
  // One part names a lettered item that another part asks for ("Name the metal of item C" and later
  // "why aluminium (item C) suits a sufuria").
  if (lettered && (q.parts || []).length > 1) {
    const said = [q.stem, ...(q.parts || []).map((p) => p.text)].map((t) => String(t || ""));
    const named = [];
    for (const t of said) {
      for (const m of t.matchAll(/\b([A-Za-z][a-z]+(?: [a-z]+)?) \((?:item|tool|picture|object|material|part)?\s*([A-H])\)/g)) named.push([m[1], m[2]]);
      for (const m of t.matchAll(/\b(?:item|tool|picture|object|material|part) ([A-H]) \(([A-Za-z][a-z]+(?: [a-z]+)?)\)/g)) named.push([m[2], m[1]]);
    }
    for (const [name, letter] of named) {
      const w = name.toLowerCase().split(" ").pop();
      if (w.length < 4) continue;
      const asks = (q.parts || []).find((p) => new RegExp(`\\b${letter}\\b`).test(p.text || "") && /\b(?:name|identify|state|which|what)\b/i.test(p.text || "")
        && new RegExp(`\\b${w}`, "i").test(p.answer || "") && !new RegExp(`\\b${w}`, "i").test(p.text || ""));
      if (asks) return `one part gives away the answer to another (it says item ${letter} is ${w})`;
    }
  }
  // English from Grade 4: a question that asks for a grammar label ("Which pair of words are abstract nouns?",
  // "Identify three compound nouns", "Write the subject and the verb"). Language is tested in use.
  if (/^English$/.test(c.learningArea || "") && Number(c.grade) >= 4) {
    const KIND = String.raw`(?:abstract|concrete|common|proper|collective|compound|count|non-count|countable|uncountable|possessive|demonstrative|personal|relative|gradable)?\s*(?:nouns?|adjectives?|adverbs?|verbs?|pronouns?|prepositions?|conjunctions?|determiners?|articles?|interjections?|auxiliar(?:y|ies)|subject and the verb)`;
    const label = new RegExp(String.raw`\b(?:which|what)\s+(?:pair of\s+|two\s+|one\s+)?(?:words?|nouns?)\s+(?:is|are)\s+(?:an?\s+)?${KIND}\b|\b(?:identify|name|write down|list|underline|pick out|find)\s+(?:the\s+|two\s+|three\s+|four\s+|all the\s+)?${KIND}\s+(?:in|from|used)\b|\bwhich noun is an?\s+\w+(?:-\w+)?\s+noun\b|\bwrite the subject and the verb\b|\buse\b[^.?]{0,60}\ban?\s+(?:common|proper|abstract|concrete|countable|uncountable|collective)\s+noun\b|\bwords?\s+(?:in|from)\s+the\s+(?:passage|text|sentences?)\s+that\s+(?:name|names|show|shows|describe|describes)\s+(?:a group|an action|a quality|how|when|where)\b`, "i");
    for (const t of [q.stem, ...(q.parts || []).map((p) => p.text)]) if (label.test(String(t || ""))) return "it asks learners to name a kind of word instead of using it";
  }
  // "Write the correct spelling of the word in brackets" with the words already spelt right in the brackets
  // (an English Grade 8 paper printed "(dependence)" and the scheme wanted "dependence").
  if (LANGUAGE.test(c.learningArea || "")) {
    for (const p of q.parts || []) {
      if (!/correct(?:ly)?\s+spell|spelling/i.test(p.text || "")) continue;
      const bw = (t) => [...String(t || "").matchAll(/\(([A-Za-z]{4,})\)/g)].map((m) => m[1].toLowerCase()).filter((w) => !/^(?:i{1,3}|iv|vi{0,3}|ix)$/.test(w));
      const given = bw(p.text).length ? bw(p.text) : bw(q.stem);
      const ans = String(p.answer || "").toLowerCase();
      const same = given.filter((w) => new RegExp(`\\b${w}\\b`).test(ans)).length;
      if (given.length && same * 2 >= given.length) return "it asks for the correct spelling but prints the words already spelt correctly";
    }
  }
  // A part with items (i), (ii), (iii) whose marking scheme answers fewer of them.
  for (const p of q.parts || []) {
    const items = new Set((String(p.text || "").match(/\((?:i{1,3}|iv|v|vi)\)/g) || []));
    if (items.size < 2 || /\bany\b/i.test(p.answer || "")) continue;
    const answered = [...items].filter((x) => String(p.answer || "").includes(x)).length;
    if (answered && answered < items.size) return `the marking scheme answers only ${answered} of the ${items.size} items in a part`;
  }
  // "A: …; B: …; C: … (1 mark each)" for a part worth 2 marks.
  for (const p of q.parts || []) {
    const a = String(p.answer || "");
    const items = (a.match(/(?:^|[;.]\s*)[A-H]\s*[:–-]\s/g) || []).length;
    if (/1 mark each/i.test(a) && !/any\s+(?:two|three|\d)/i.test(a) && items > (Number(p.marks) || 0)) return `a part asks for ${items} answers at 1 mark each but is worth ${p.marks} marks`;
  }
  // Numbers above the class's range in a young maths paper (a PP1 paper asked for a sh.100 note; PP1 counts to 10).
  const top = /^Mathematical Activities$/.test(c.learningArea || "") ? ({ PP1: 10, PP2: 20, 1: 50, 2: 100, 3: 1000 })[String(c.grade).toUpperCase()] : 0;
  if (top) {
    const said = [textOf(q), ...(q.parts || []).map((p) => p.answer), q.explanation].join(" ").replace(/\(?\b\d+\s*marks?\b\)?/gi, "").replace(/\b(?:question|picture|group|part)\s+\d+/gi, "");
    // Years on a calendar (2026) are not counted.
    const nums = (said.match(/\d[\d,]*/g) || []).map((n) => Number(n.replace(/,/g, ""))).filter((n) => n < 1900 || n > 2100);
    const drawn = [q.figure, ...(q.parts || []).map((p) => p.figure)].flatMap((f) => [
      ...(Array.isArray(f?.groups) ? f.groups.map((g) => Number(g?.n) || 0) : []),
      ...(f?.type === "picture" ? [f.id, ...(f.items || [])].map((id) => Number(String(id || "").match(/^(?:coin|money)_(\d+)/)?.[1] || 0)) : []),
    ]);
    const big = Math.max(0, ...nums, ...drawn);
    if (big > top) return `it uses the number ${big}, but this class works with numbers up to ${top}`;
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
const general = (t) => /introduction|components|analysis|careers/i.test(t.subStrand || "");

// Which field a Creative Arts question tests: by its own words first, then by its sub-strand.
function fieldOf(q, fields) {
  if (["rhythm", "melody"].includes(q.figure?.type)) { const m = fields.findIndex(([l]) => l === "MUSIC"); if (m >= 0) return m; }
  const t = textOf(q);
  const hits = fields.map(([, , re]) => (t.match(new RegExp(re.source, "gi")) || []).length);
  const best = Math.max(...hits);
  if (best > 0 && hits.filter((h) => h === best).length === 1) return hits.indexOf(best);
  const s = String(q.meta?.subStrand || "");
  if (general({ subStrand: s })) return -1;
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

  // One poem in a paper, whichever way a question was written or rewritten: the poetry task (or else the first
  // poem) stays, and each other question with its own poem is written again without one.
  // (Language papers only: a Creative Arts paper may have several songs.) Before Dec 2026 this counted every
  // question that said "poem" or "song", so an oral story with a song in it, or "Read the poem in question 21
  // again", counted as a second poem, and a rewrite that still had a poem was kept.
  const poems = LANGUAGE.test(c.learningArea || "") ? poemsOf(paper) : [];
  if (poems.length > 1) {
    const keep = poems.find((p) => p.q.meta?.litPart === "poem") || poems[0];
    for (const p of poems) if (p !== keep && !p.passageId) add(p, `the paper already has a poem, in question ${keep.no}`, { note: noPoemNote(keep.no) });
  }

  // The same question twice in other words (Dec 2026: two rusting-nail experiments with the same three test tubes
  // in one Grade 9 paper; two questions on the same claw hammer picture): the same figure in two questions, or two
  // structured questions on one sub-strand that share most of their words.
  if (!isYoung(c)) {
    for (let j = 1; j < all.length; j++) {
      const b = all[j];
      if (b.q.passageId) continue;
      for (let i = 0; i < j; i++) {
        const a = all[i];
        if (a.q.passageId || taken.has(a.q)) continue;
        const sameFig = a.q.figure && figKey(a.q.figure) === figKey(b.q.figure);
        let sameText = false;
        if (a.q.type === "structured" && b.q.type === "structured" && subKey(a.q.meta?.subStrand) && subKey(a.q.meta?.subStrand) === subKey(b.q.meta?.subStrand)) {
          const A = keyWords(a.q), B = keyWords(b.q);
          const both = [...A].filter((w) => B.has(w)).length;
          sameText = Math.min(A.size, B.size) >= 8 && both / Math.min(A.size, B.size) >= 0.45;
        }
        // Two multiple-choice questions on one sub-strand with the same right answer ("Jump shot" three times).
        const right = (q) => String(q.options?.[LETTERS.indexOf(String(q.answer || "").toUpperCase())] || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
        if (a.q.type === "mcq" && b.q.type === "mcq" && subKey(a.q.meta?.subStrand) === subKey(b.q.meta?.subStrand)) {
          const x = right(a.q), y = right(b.q);
          if (x.length >= 3 && y.length >= 3 && (x === y || (Math.min(x.length, y.length) >= 6 && (x.startsWith(y) || y.startsWith(x))))) sameText = true;
        }
        // The same pictures again ("iron nails" and "a sufuria" in two questions).
        const pa = picturesOf(a.q), pb = picturesOf(b.q);
        const shared = pb.filter((id) => pa.includes(id));
        if (!sameFig && shared.length >= 2) {
          add(b, `it uses the same pictures as question ${i + 1}`, { note: `This paper already shows these pictures: ${pa.join(", ")}. Use other pictures or none.` });
          break;
        }
        // Two structured questions on one learning outcome while the paper has other sub-strands to test
        // (two "safety threats" questions, one in a shed and one in a kitchen).
        const out = (q) => String(q.meta?.outcome || "").toLowerCase().replace(/[^a-z ]/g, "").trim();
        if (!sameFig && !sameText && a.q.type === "structured" && b.q.type === "structured" && (c.topics || []).length >= 2
          && out(a.q).length > 10 && out(a.q) === out(b.q) && subKey(a.q.meta?.subStrand) === subKey(b.q.meta?.subStrand)) {
          const same = (c.topics || []).filter((t) => subKey(t.subStrand) === subKey(b.q.meta?.subStrand)).slice(0, 1);
          add(b, `it tests the same thing as question ${i + 1}`, { topics: same.length ? same : c.topics, note: `This paper already has a question on the outcome "${a.q.meta.outcome}". Test a DIFFERENT learning outcome of this sub-strand, with another situation.` });
          break;
        }
        if (sameFig || sameText) {
          add(b, `it repeats question ${i + 1} in other words`, { note: `This paper already has this question: "${String(a.q.stem || "").slice(0, 200)}". Write a DIFFERENT question on this sub-strand: another situation, another activity${sameFig ? ", and not the same picture or figure" : ""}.` });
          break;
        }
      }
    }
  }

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
  // A literature task (composition, oral narrative, poem, play, novella) keeps its kind: it is never rewritten
  // on another sub-strand (an English 901/2 "Task 3 – Poetry" came out as reported speech, Dec 2026).
  const free = (x) => !taken.has(x.q) && !x.q.passageId && !x.q.or && !x.q.bankId && !x.q.meta?.litPart;

  // Creative Arts: a field with less than 70% of its fair share of marks gets questions moved to it from the
  // field with the most.
  if (isCreative(c) && total) {
    const fields = FIELDS.filter(([, , re]) => topics.some((t) => re.test(t.subStrand || "")));
    if (fields.length >= 2) {
      const fair = total / fields.length;
      const has = fields.map(() => 0), of = new Map();
      for (const x of all) { const f = fieldOf(x.q, fields); of.set(x.q, f); if (f >= 0) has[f] += marksOf(x.q); }
      for (let low = 0; low < fields.length; low++) {
        while (has[low] < fair * 0.7) {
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

  // Language papers: the same grammar point in more than two multiple-choice questions (Dec 2026: "Last week,
  // Mutua ___", "Yesterday, Kipchoge ___", "Last term, our class ___", all the simple past) while other chosen
  // sub-strands are left out. English and Kiswahili only: their sub-strands are single grammar points; foreign
  // language sub-strands are broad skills ("Oral Expression") that many questions share.
  if (/^(?:English|Kiswahili)/i.test(c.learningArea || "")) {
    const mcqs = all.filter((x) => x.q.type === "mcq" && !x.q.passageId && subKey(x.q.meta?.subStrand));
    const names = [...new Set(topics.map((t) => subKey(t.subStrand)).filter(Boolean))];
    if (mcqs.length >= 10 && names.length * 2 >= mcqs.length) {
      const by = new Map();
      for (const x of mcqs) { const k = subKey(x.q.meta.subStrand); by.set(k, [...(by.get(k) || []), x]); }
      const used = (k) => (by.get(k) || []).length;
      for (const [k, list] of by) for (const x of list.slice(2)) {
        if (!free(x)) continue;
        const inPaper = new Set(all.map((y) => subKey(y.q.meta?.subStrand)));
        const to = topics.filter((t) => !inPaper.has(subKey(t.subStrand))).sort((a, b) => used(subKey(a.subStrand)) - used(subKey(b.subStrand)))[0]
          || topics.filter((t) => used(subKey(t.subStrand)) < 2)[0];
        if (!to) break;
        const name = String(x.q.meta.subStrand).replace(/^[\d.]+\s*/, "").replace(/\s*\(.*$/, "");
        add(x, `"${name}" was tested in more than two questions`, { topics: [to], note: `This paper already has two questions on ${name}. Write this one on the sub-strand given above.` });
        by.set(subKey(to.subStrand), [...(by.get(subKey(to.subStrand)) || []), x]);
      }
    }
  }

  // English and Kiswahili: two structured questions on one grammar point (Dec 2026: comparatives in questions 21
  // and 24 of a Grade 8 paper) while other chosen sub-strands are left out.
  if (/^(?:English|Kiswahili)/i.test(c.learningArea || "")) {
    const long = all.filter((x) => x.q.type !== "mcq" && !x.q.passageId && subKey(x.q.meta?.subStrand));
    const inPaper = new Set(all.map((y) => subKey(y.q.meta?.subStrand)));
    const spare = topics.filter((t) => !inPaper.has(subKey(t.subStrand)));
    const seen = new Map();
    for (const x of long) {
      const k = subKey(x.q.meta.subStrand);
      if (seen.has(k) && free(x) && spare.length) {
        const to = spare.shift();
        const name = String(x.q.meta.subStrand).replace(/^[\d.]+\s*/, "").replace(/\s*\(.*$/, "");
        add(x, `it tests ${name} again, like question ${seen.get(k)}`, { topics: [to], note: `This paper already has a long question on ${name}. Write this one on the sub-strand given above.` });
      } else if (!seen.has(k)) seen.set(k, all.indexOf(x) + 1);
    }
  }

  // One sub-strand with more than 30% of the marks (and over three times its share) when four or more were chosen.
  // Language papers are set to a fixed plan (a long reading or writing task is meant to be big), so they are left out.
  if (topics.length >= 4 && total && !LANGUAGE.test(c.learningArea || "")) {
    const by = new Map();
    // Questions already being written again (on another field) no longer count for their sub-strand.
    // Marks by sub-strand (by its name, whatever its number or notes); a question already being written again
    // (on another field, or because it repeats another) no longer counts for its sub-strand.
    for (const x of all) { const k = subKey(x.q.meta?.subStrand); if (k && !taken.has(x.q)) by.set(k, (by.get(k) || 0) + marksOf(x.q)); }
    const cap = Math.max(total * 0.3, (total / topics.length) * 3);
    for (const [sub, m] of [...by]) {
      let left = m;
      const mine = all.filter((x) => free(x) && subKey(x.q.meta?.subStrand) === sub).sort((a, b) => marksOf(b.q) - marksOf(a.q));
      const name = String(mine[0]?.q.meta?.subStrand || sub).replace(/\s*\(.*$/, "");
      for (const x of mine) {
        if (left <= cap) break;
        // To the chosen sub-strands with the fewest marks so far.
        const spare = topics.filter((t) => subKey(t.subStrand) !== sub).sort((a, b) => (by.get(subKey(a.subStrand)) || 0) - (by.get(subKey(b.subStrand)) || 0) || general(a) - general(b));
        const to = spare[0];
        if (!to) break;
        add(x, `"${name}" had too many questions`, { topics: [to], note: `This paper already has many questions on ${name}. Write this one on the sub-strand given above.` });
        left -= marksOf(x.q);
        by.set(subKey(to.subStrand), (by.get(subKey(to.subStrand)) || 0) + marksOf(x.q));
      }
    }
  }
  return out;
}

// Answers spread over A, B, C and D. The AI tends to put most right answers on one letter (13 of 20 on B in one
// Grade 9 paper), so a learner who guesses one letter scores well. A question's options are turned round where it
// helps: numbers stay in order (smallest first, or largest first); other options may swap places. Questions
// whose text names an option letter (picture labels, "both A and C", a note saying the answer changed) stay as they are.
const LETTERS4 = ["A", "B", "C", "D"];
// The number an option starts with: 13 m, -Ksh 230, 1/4, 2^8, 12 000 litres. NaN when it has none.
const nums = (o) => {
  const t = String(o).replace(/[\s,]/g, "");
  const m = t.match(/(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?)|\^(\d+))?/);
  if (!m) return NaN;
  const v = m[2] ? Number(m[1]) / Number(m[2]) : m[3] ? Number(m[1]) ** Number(m[3]) : Number(m[1]);
  return /^[−-]/.test(t) ? -v : v;
};
const numeric = (os) => os.every((o) => !Number.isNaN(nums(o)));
// Choices that only make sense in their place ("All of the above", "Yote hapo juu"), and explanations that
// name a letter ("B is correct because …"): moving the choices would make them wrong, so these stay as written.
const POSITIONAL = /\b(above|below|the (first|second|third|last) (one|option|choice)|hapo (juu|chini)|yaliyotangulia)\b/i;
const LETTER_IN = /\b[BCD]\b|\bA\b\s*(?:is|was|ni|na|and|or|[,.;:)]|$)/;
const namesLetter = (q) => q.options.some((o) => /^\s*\(?[A-D]\)?\s*$/.test(o) || /\b(both|all|none|neither|either)\b[^.]*\b[A-D]\b/i.test(o) || /\b[A-D] (and|or|&) [A-D]\b/.test(o) || POSITIONAL.test(o))
  || /\b(option|choice|letter|answer)\s*\(?[A-D]\b/i.test(`${q.stem} ${q.explanation}`) || /\([A-D]\)/.test(q.explanation || "") || LETTER_IN.test(q.explanation || "")
  || (q.check?.notes || []).some((n) => /\b[A-D]\b/.test(n));
export function spreadAnswers(paper) {
  const qs = paper.sections.flatMap((s) => s.questions).filter((q) => q.type === "mcq" && q.options?.length === 4 && LETTERS4.includes(q.answer));
  if (qs.length < 8) return 0;
  const count = { A: 0, B: 0, C: 0, D: 0 };
  for (const q of qs) count[q.answer]++;
  const fair = Math.ceil(qs.length / 4) + 1;
  let moved = 0;
  for (const q of qs) {
    const from = q.answer;
    if (count[from] <= fair || q.meta?.bankId || namesLetter(q)) continue;
    const right = q.options[LETTERS4.indexOf(from)];
    // Numbers stay in order, smallest first or largest first; other options may swap places.
    let ways;
    if (numeric(q.options)) {
      const up = [...q.options].sort((x, y) => nums(x) - nums(y));
      ways = [up, [...up].reverse()];
    } else {
      const i = LETTERS4.indexOf(from);
      ways = [0, 1, 2, 3].filter((k) => k !== i).map((k) => { const o = [...q.options]; [o[i], o[k]] = [o[k], o[i]]; return o; });
    }
    const best = ways.map((o) => ({ o, to: LETTERS4[o.indexOf(right)] })).filter((w) => w.to !== from).sort((x, y) => count[x.to] - count[y.to])[0];
    if (!best || count[best.to] + 1 >= count[from]) continue;
    const to = best.to;
    q.options = best.o;
    q.answer = to;
    count[from]--; count[to]++;
    moved++;
  }
  return moved;
}
