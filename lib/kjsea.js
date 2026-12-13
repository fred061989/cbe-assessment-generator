// Full junior school papers (Grades 7-9), laid out like the KJSEA sample papers of January 2025.
// Teachers can change every number afterwards.
// Where KNEC's written questions carry different marks, the nearest equal-marks layout is used.
// choice: the paper ends a part with "Answer EITHER question … OR question …" (one extra question, counted once).
const mixed = (code, title, a, b, bMarks, minutes, choice = false) => ({ code, title, format: "mixed", mcq: { count: a, marks: 1 }, structured: { count: b, marks: bMarks, ...(choice ? { choice: true } : {}) }, minutes });
// Project and practical papers, laid out like the sample 905/2, 906/2, 911/1 and 912/2 papers (layout only).
// Each task is one written question. Task kinds:
//   practical (905/2): materials, instructions, safety, two procedure parts (3 + 3), an observation table (4), 5 questions.
//   procedure (906/2): materials, instructions, a procedure of about 10 steps (10), 5 questions (1 each).
//   steps (911/1): materials and the steps of the activity, scored with a rubric; one task per area.
//   stages (912/2): one item to make, in stages with marks (planning, cutting, joining, finishing, testing, evidence).
// time: printed instead of minutes ("1 week"); sections: each task is a section of its own (SECTION A, SECTION B).
const project = (code, title, time, minutes, tasks, sections = false) => ({
  code, title, format: "structured", mcq: { count: 0, marks: 1 }, structured: { count: tasks.length, marks: tasks[0].marks },
  project: { time, tasks, sections }, minutes,
});
const RELIGION = (code) => ({ "1": mixed(code, "Paper", 20, 10, 8, 90) });

export const KJSEA = {
  English: {
    "1": { code: "901/1", title: "Paper 1: Reading, speaking skills and grammar", format: "mcq", mcq: { count: 50, marks: 1 }, structured: { count: 5, marks: 10 }, minutes: 100 },
    // plan "literature": composition (compMarks, 15 unless the teacher changes it), then oral narrative 10, poem 5, play 10, novella 10.
    "2": { code: "901/2", title: "Paper 2: Composition and literature", format: "structured", mcq: { count: 20, marks: 1 }, structured: { count: 5, marks: 10, plan: "literature", compMarks: 15 }, minutes: 105 },
  },
  Kiswahili: {
    "1": { code: "902/1", title: "Karatasi ya 1: Lugha", format: "mcq", mcq: { count: 50, marks: 1 }, structured: { count: 5, marks: 10 }, minutes: 100 },
    // Kiswahili: insha, then fasihi simulizi 10, novela 10, tamthilia 10, ushairi 5.
    "2": { code: "902/2", title: "Karatasi ya 2: Insha na Fasihi", format: "structured", mcq: { count: 20, marks: 1 }, structured: { count: 5, marks: 10, plan: "literature", compMarks: 15 }, minutes: 105 },
  },
  Mathematics: { "1": mixed("903", "Paper", 20, 20, 4, 120) },
  "Integrated Science": { "1": mixed("905/1", "Paper 1: Theory", 30, 10, 4, 100), "2": project("905/2", "Paper 2: Practical", "", 120, [{ kind: "practical", marks: 15 }, { kind: "practical", marks: 15 }], true) },
  Agriculture: { "1": mixed("906/1", "Paper 1: Theory", 30, 10, 4, 100), "2": project("906/2", "Paper 2: Project", "1 week", 0, [{ kind: "procedure", marks: 15 }, { kind: "procedure", marks: 15 }]) },
  "Social Studies": { "1": mixed("907", "Paper", 20, 10, 8, 90) },
  "Christian Religious Education": RELIGION("908"),
  "Islamic Religious Education": RELIGION("909"),
  "Hindu Religious Education": RELIGION("910"),
  "Creative Arts and Sports": { "1": project("911/1", "Paper 1: Project", "1 week", 0, [{ kind: "steps", marks: 10, area: "Visual Arts" }, { kind: "steps", marks: 10, area: "Music and Dance" }, { kind: "steps", marks: 10, area: "Sports" }]), "2": mixed("911/2", "Paper 2: Theory", 40, 13, 5, 100, true) },
  "Pre-Technical Studies": { "1": mixed("912/1", "Paper 1: Theory", 30, 10, 5, 100), "2": project("912/2", "Paper 2: Project", "1 week", 0, [{ kind: "stages", marks: 26 }]) },
};

// Grade 6 papers, laid out like the KPSEA papers of October 2025 that Fredrick shared (601 to 605).
// Every KPSEA paper is all multiple choice, marked on a separate answer sheet by shading circles.
// 604 (Integrated Science) covers Science and Technology with Agriculture and Nutrition: each gets half.
// 605 has three parts: Creative Arts (questions 1-30), Social Studies (31-40) and Religious Education (41-50).
const choice = (code, title, count, minutes) => ({ code, title, format: "mcq", mcq: { count, marks: 1 }, structured: { count: 0, marks: 0 }, minutes });
// The whole 604 and 605 papers, as schools set them for mocks: one paper across several learning areas.
// parts: each part is written from its own learning area's strands (the whole year), numbered on from the last.
const whole = (code, title, subject, parts, minutes) => ({ ...choice(code, title, parts.reduce((t, p) => t + p.count, 0), minutes), subject, parts });
const SCI604 = whole("604", "Whole Integrated Science paper", "Integrated Science", [
  { area: "Science and Technology", count: 25 },
  { area: "Agriculture and Nutrition", count: 25 },
], 100);
const CASS605 = whole("605", "Whole Creative Arts and Social Studies paper", "Creative Arts and Social Studies", [
  { area: "Creative Arts", count: 30, name: "PART I: CREATIVE ARTS" },
  { area: "Social Studies", count: 10, name: "PART II: SOCIAL STUDIES" },
  { area: "Christian Religious Education", count: 10, name: "PART III: RELIGIOUS EDUCATION" },
], 100);
export const KPSEA = {
  English: { "1": choice("601", "Paper", 30, 60) },
  Kiswahili: { "1": choice("602", "Karatasi", 30, 60) },
  Mathematics: { "1": choice("603", "Paper", 30, 80) },
  "Science and Technology": { "1": choice("604", "Science part of the Integrated Science paper", 25, 50), "2": SCI604 },
  "Agriculture and Nutrition": { "1": choice("604", "Agriculture part of the Integrated Science paper", 25, 50), "2": SCI604 },
  "Creative Arts": { "1": choice("605", "Part I of the Creative Arts and Social Studies paper", 30, 60), "2": CASS605 },
  "Social Studies": { "1": choice("605", "Part II of the Creative Arts and Social Studies paper", 10, 20), "2": CASS605 },
  "Christian Religious Education": { "1": choice("605", "Part III of the Creative Arts and Social Studies paper", 10, 20), "2": CASS605 },
  "Islamic Religious Education": { "1": choice("605", "Part III of the Creative Arts and Social Studies paper", 10, 20) },
  "Hindu Religious Education": { "1": choice("605", "Part III of the Creative Arts and Social Studies paper", 10, 20) },
};

// Lower primary (Grades 1-3), from the Grade 3 papers Fredrick shared (Dec 2026): the national Grade 3 assessment
// is a set of tasks that teachers score by performance level on the national system (English 4 tasks, Mathematics 5).
// School papers (second batch: English, Kiswahili, Mathematics, Hygiene, Religious Activities) are out of 50:
// short 1-mark items grouped under one instruction each (word box, match, draw, write, sums), with a table of
// levels at the end. Here each task is one written question of 5 parts, 1 mark each: 10 tasks, 50 marks.
// The time is a guess; teachers can change it.
const tasks = (count = 10, minutes = 60) => ({ code: "", title: "Tasks", tasks: true, format: "structured", mcq: { count: 0, marks: 1 }, structured: { count, marks: 5 }, minutes });
export const LOWER = {
  "English Activities": { "1": tasks() },
  "Kiswahili Activities": { "1": tasks() },
  "Mathematical Activities": { "1": tasks() },
  "Environmental Activities": { "1": tasks() },
  "Creative Activities": { "1": tasks() },
  "Religious Education Activities (CRE)": { "1": tasks() },
  "Religious Education Activities (IRE)": { "1": tasks() },
  "Indigenous Language Activities": { "1": tasks() },
};

// Pre-primary (PP1-PP2), from PP2 papers Fredrick shared (Dec 2026: CRE, English, Environmental, Kiswahili and an
// integrated paper; layout only): mostly pictures to name, colour or draw, missing letters, patterns, a word to choose
// from brackets and oral questions, with a levels table (EE 35-50, ME 25-34, AE 13-24, BE 0-12 of 50).
// 6 tasks of 5 one-mark parts, 30 marks, 30 minutes: a guess for young children; teachers can change it.
const pre = () => tasks(6, 30);
export const PRE = {
  "Language Activities": { "1": pre() },
  "Mathematical Activities": { "1": pre() },
  "Creative Activities": { "1": pre() },
  "Environmental Activities": { "1": pre() },
  "Christian Religious Education": { "1": pre() },
  "Hindu Religious Education": { "1": pre() },
  "Islamic Religious Education": { "1": pre() },
};

// Marks of the four literature questions after the composition on a language Paper 2.
export const LIT_REST = 35;
// A project or practical paper: its tasks are fixed by the layout.
export const projectOf = (c) => (c?.kind === "full" && c?.project?.tasks?.length ? c.project : null);
export const projectMarks = (p) => p.tasks.reduce((t, x) => t + x.marks, 0);
export const isLiterature = (c) => c?.kind === "full" && c?.format !== "mcq" && c?.structured?.plan === "literature";

export const isJuniorGrade = (g) => [7, 8, 9].includes(Number(g));
// Fredrick: the Grade 6 layout applies to the whole of upper primary (Grades 4-6).
export const isKpseaGrade = (g) => [4, 5, 6].includes(Number(g));
export const isLowerGrade = (g) => [1, 2, 3].includes(Number(g));
export const isPreGrade = (g) => ["PP1", "PP2"].includes(String(g));
// The parts of a whole 604 or 605 paper, or null.
export function paperParts(c) {
  return c?.kind === "full" ? kjseaPapers(c.grade, c.learningArea)?.[c.paper]?.parts || null : null;
}
// Grades with a full national-style paper.
export const hasFullPapers = (g) => isJuniorGrade(g) || isKpseaGrade(g) || isLowerGrade(g) || isPreGrade(g);
// The papers a teacher can pick for this class and subject, or null when there is no full-paper layout yet.
export function kjseaPapers(grade, area) {
  // The paper codes belong to Grade 6; Grades 4 and 5 get the same layout without a code.
  if (isKpseaGrade(grade)) return KPSEA[area] ? (Number(grade) === 6 ? KPSEA[area] : Object.fromEntries(Object.entries(KPSEA[area]).map(([k, p]) => [k, { ...p, code: "" }]))) : null;
  if (isLowerGrade(grade)) return LOWER[area] || null;
  if (isPreGrade(grade)) return PRE[area] || null;
  return isJuniorGrade(grade) && KJSEA[area] ? KJSEA[area] : null;
}
// The first paper that can be made.
export function firstPaper(papers) {
  return Object.keys(papers || {}).find((k) => !papers[k].soon) || null;
}
// Short line under a paper button: "50 questions · 1 hr 40 min".
export function paperFacts(p, fmtMinutes) {
  if (p.soon) return "Coming soon";
  if (p.project) return `${p.project.tasks.length} ${p.project.tasks.length === 1 ? "task" : "tasks"} · ${projectMarks(p.project)} marks · ${p.project.time || fmtMinutes(p.minutes)}`;
  if (p.structured?.plan === "literature") return `Composition + 4 literature questions · ${(p.structured.compMarks || 15) + LIT_REST} marks · ${fmtMinutes(p.minutes)}`;
  const a = p.format !== "structured" ? p.mcq.count : 0, b = p.format !== "mcq" ? p.structured.count : 0;
  const marks = a * (p.mcq?.marks || 1) + (b - (b > 1 && p.structured?.choice ? 1 : 0)) * (p.structured?.marks || 0);
  const qs = p.tasks ? `${b} tasks` : p.format === "mixed" ? `${a} + ${b} questions` : `${a || b} questions`;
  return `${qs} · ${marks} marks · ${fmtMinutes(p.minutes)}`;
}

// The parts of a full paper that need a certain kind of content, and the ticked sub-strands that feed each part.
// The teacher ticks what they have taught; a part with nothing ticked for it is still written, on the basic skills
// of the grade (see "basicSkills" in lib/generate.js), and step 3 says so.
const text = (t) => `${t.strand} ${t.subStrand}`;
const notWriting = (t) => !/^(\d+\.\d+\s+)?(Writing|Kuandika)/i.test(String(t.strand).replace(/^\d+(\.\d+)*\s*/, ""));
const has = (re, also = () => true) => (t) => re.test(text(t)) && also(t);
const LIT_SLOTS = {
  en: [
    { id: "composition", label: "Composition", test: (t) => !notWriting(t) },
    { id: "oral", label: "Oral narrative", test: has(/oral narrative|oral literature|oral poetry|trickster|dilemma|songs|folk/i, notWriting) },
    { id: "poem", label: "Poem", test: has(/poe(m|try)/i, notWriting) },
    { id: "play", label: "Play", test: has(/\bplay\b|drama/i, notWriting) },
    { id: "novella", label: "Novella", test: has(/class reader|novel|fiction|extensive reading|independent reading/i, notWriting) },
  ],
  sw: [
    { id: "composition", label: "Insha", test: (t) => !notWriting(t) },
    { id: "oral", label: "Fasihi simulizi", test: has(/fasihi|hadithi|nyimbo|methali|ngano|nahau/i, notWriting) },
    { id: "novella", label: "Novela", test: has(/novela|riwaya|kusoma kwa mapana/i) },
    { id: "play", label: "Tamthilia", test: has(/tamthilia/i) },
    { id: "poem", label: "Ushairi", test: has(/shairi/i) },
  ],
};
const P1_SLOTS = (sw) => [
  { id: "comprehension", label: sw ? "Ufahamu" : "Comprehension", test: has(/reading|kusoma/i) },
  { id: "oral", label: sw ? "Kusikiliza na kuzungumza" : "Listening and speaking", test: has(/listening|speaking|kusikiliza|kuzungumza/i) },
  { id: "cloze", label: sw ? "Kujaza mapengo" : "Cloze", test: has(/reading|grammar|kusoma|sarufi/i) },
  { id: "grammar", label: sw ? "Sarufi" : "Grammar", test: has(/grammar|sarufi/i) },
];
const sub = (re) => (t) => re.test(String(t.subStrand));
const TASK_SLOTS = {
  "Visual Arts": sub(/draw|paint|fabric|craft|basket|montage|picture|visual|decorat|print|model/i),
  "Music and Dance": sub(/rhythm|melody|recorder|verse|dance|music|song|sing|instrument/i),
  Sports: sub(/race|netball|volleyball|swim|games|sport|athlet|football|ball|gymnast/i),
};
// keep: a language part with nothing ticked for it still gets the ticked sub-strands, so its text is written on
// their themes (Grade 7 has no play in English, and no tamthilia or ushairi in Kiswahili).
export function paperSlots(c) {
  if (c?.kind !== "full") return null;
  const sw = /Kiswahili/.test(c.learningArea || "");
  if (isLiterature(c)) return LIT_SLOTS[sw ? "sw" : "en"].map((s) => ({ ...s, keep: true }));
  const parts = paperParts(c);
  if (parts) return parts.map((p) => ({ id: p.area, label: p.area, test: (t) => t.area === p.area }));
  const tasks = c.project?.tasks?.filter((t) => t.area && TASK_SLOTS[t.area]);
  if (tasks?.length) return tasks.map((t) => ({ id: t.area, label: t.area, test: TASK_SLOTS[t.area] }));
  const n = Number(c.mcq?.count) || 0;
  if (c.format === "mcq" && /^(English|Kiswahili)$/.test(c.learningArea) && ((isJuniorGrade(c.grade) && n >= 30) || (isKpseaGrade(c.grade) && n >= 20))) return P1_SLOTS(sw).map((s) => ({ ...s, keep: true }));
  return null;
}
// The ticked sub-strands for one part, or none: then the part tests the basic skills of the grade.
export function slotTopics(c, id) {
  const slot = paperSlots(c)?.find((s) => s.id === id);
  if (!slot) return {};
  const topics = (c.topics || []).filter(slot.test);
  return topics.length ? { topics } : { topics: slot.keep ? c.topics || [] : [], basicSkills: slot.label };
}
