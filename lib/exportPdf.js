// Builds the question paper and/or marking scheme as a PDF in the browser (pdfmake).
import { BASE } from "./base";
import { LETTERS, PART_LABELS, partLabel, noSpace, isTable, wordBox, answerLines, blankParts, dialogueRows, optionLayout, paragraphs, defaultInstructions, mcqWorkingSpace, twoColumnMcq, youngGrade, nationalCover, isWorking, workingLines, fileBase, marksLabel, numbered, totalMarks, paperWords, sectionHead, powerRuns } from "./paper";
import { gradeName } from "./grades.js";
import { levelKey } from "./rubric.js";
import { pictureKey } from "./pictures.js";

// Quick check, so the Arabic/Chinese helper only loads for papers that need it.
const hasArabic = (s) => /[\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(s);
const SWH = (h) => /Kiswahili/i.test(h?.learningArea || "");
const hasChinese = (s) => /[\u3400-\u4DBF\u4E00-\u9FFF]/.test(s);

// Elimu Serif: Liberation Serif with only the letters papers use (scripts/subset-fonts.py), so it downloads fast.
const TIMES = ["ElimuSerif-Regular.ttf", "ElimuSerif-Bold.ttf", "ElimuSerif-Italic.ttf", "ElimuSerif-BoldItalic.ttf"];
let times = null;
// Starts downloading the four font files at once (also called before pdfmake itself has loaded).
export function loadFonts() {
  times ||= Promise.all(TIMES.map(async (f) => {
    const buf = new Uint8Array(await (await fetch(`${BASE}/fonts/${f}`)).arrayBuffer());
    let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return [f, btoa(s)];
  })).then(Object.fromEntries).catch((e) => { times = null; throw e; });
  return times;
}
// Downloads the PDF maker and its fonts ahead, while the teacher reads the paper, so Download is quick.
export function warmPdf() {
  return pdfmake().catch(() => {});
}
let maker = null;
function pdfmake() {
  maker ||= loadMaker().catch((e) => { maker = null; throw e; });
  return maker;
}
async function loadMaker() {
  const [pdfMake, fonts] = await Promise.all([import("pdfmake/build/pdfmake").then((m) => m.default), loadFonts()]);
  // Papers are set in a Times New Roman style font, as the national papers are (Fredrick, Dec 2026).
  // Liberation Serif has the same letter widths as Times New Roman (SIL Open Font License, public/fonts).
  // pdfmake's own Roboto fonts are never used, so they are not downloaded (they are large).
  if (pdfMake.addVirtualFileSystem) pdfMake.addVirtualFileSystem(fonts); else pdfMake.vfs = { ...(pdfMake.vfs || {}), ...fonts };
  pdfMake.fonts = { Times: { normal: TIMES[0], bold: TIMES[1], italics: TIMES[2], bolditalics: TIMES[3] } };
  return pdfMake;
}

// A writing line from the answer indent (44) to the right margin: A4 is 595 wide, margins 45 each side.
const RULE = () => ({ canvas: [{ type: "line", x1: 0, y1: 0, x2: 595 - 45 - 45 - 44, y2: 0, lineWidth: 0.5, lineColor: "#888888" }], margin: [44, 18, 0, 0] });

// A label followed by a writing line that fills the rest of its column.
function blankField(label) {
  return {
    table: {
      widths: ["auto", "*"],
      body: [[{ text: label, bold: true, border: [false, false, false, false] }, { text: " ", border: [false, false, false, true] }]],
    },
    layout: { hLineWidth: () => 0.7, vLineWidth: () => 0, paddingLeft: (i) => (i === 0 ? 0 : 4), paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 1 },
  };
}

function headerBlock(h, paper) {
  const w = paperWords(h);
  const total = totalMarks(paper);
  const sections = numbered(paper);
  const exam = [h.examTitle, [h.term, h.year].filter(Boolean).join(" ")].filter(Boolean).join(" — ").toUpperCase();
  const content = [
    { text: (h.school || "SCHOOL NAME").toUpperCase(), style: "school" },
    exam ? { text: exam, style: "title" } : null,
    { text: `${(h.learningArea || "").toUpperCase()}${h.grade ? ` — ${w.grade(h.grade).toUpperCase()}` : ""}`, style: "subject" },
    {
      columns: [
        { text: [{ text: w.time, bold: true }, h.time || ""] },
        { text: [{ text: w.totalMarks, bold: true }, String(total)], alignment: "right" },
      ],
      margin: [0, 4, 0, 3],
    },
    { canvas: [{ type: "line", x1: 0, y1: 0, x2: 505, y2: 0, lineWidth: 1.5 }], margin: [0, 0, 0, 10] },
  ].filter(Boolean);

  // Candidate details: name on its own line, the rest side by side, as on Kenyan papers.
  const field = blankField;
  if (h.showName !== false) content.push({ ...field(w.name), margin: [0, 0, 0, 8] });
  const row = [];
  if (h.showAdm !== false) row.push(field(w.adm));
  if (h.showClass !== false) row.push(field(w.cls));
  if (h.showDate) row.push(field(w.date));
  if (row.length) content.push({ columns: row, columnGap: 18, margin: [0, 0, 0, 8] });

  // Kept small, so the questions start higher on the first page (Fredrick, Dec 2026: "we are wasting space").
  content.push({ text: w.instr, bold: true, fontSize: 11, margin: [0, 2, 0, 2] });
  content.push({ ol: defaultInstructions(h, paper), margin: [10, 0, 0, 6], fontSize: 10, lineHeight: 1.1 });

  // "For Examiner's Use Only": marks per section, and a column for the performance level (rubric).
  const lv = h.showRubric !== false;
  const hd = (t) => ({ text: t, bold: true, alignment: "center" });
  content.push({ text: w.examiner, bold: true, fontSize: 11, alignment: "center", margin: [0, 2, 0, 3] });
  content.push({
    fontSize: 10,
    lineHeight: 1,
    table: {
      widths: lv ? ["*", 80, 80, 90] : ["*", 90, 90],
      body: [
        [{ text: w.section, bold: true }, hd(w.max), hd(w.score), ...(lv ? [hd(w.level)] : [])],
        ...sections.map((s) => [s.name ? w.sectionName(s.name) : w.paper, { text: String(s.total), alignment: "center" }, "", ...(lv ? [""] : [])]),
        [{ text: w.total, bold: true }, { text: String(total), bold: true, alignment: "center" }, "", ...(lv ? [""] : [])],
      ],
    },
    margin: lv ? [40, 0, 40, 3] : [80, 0, 80, 10],
  });
  if (lv) content.push({ text: w.levels + w.key(levelKey(h.grade)), fontSize: 8.5, italics: true, alignment: "center", margin: [0, 0, 0, 6] });
  return content;
}

// National-style cover for a full junior school paper (see nationalCover in lib/paper.js).
// pages: the page count from a first run, so the cover can say "This paper consists of N printed pages."
function nationalBlock(h, paper, pages) {
  const c = nationalCover(h, paper);
  const out = [];
  if (c.box) {
    const lab = (t) => ({ text: t, bold: true, fontSize: 9.5, margin: [0, 4, 0, 4] });
    out.push({
      table: { widths: [95, "*", 95, "*"], body: c.boxRows.map(([a, b]) => [lab(a), { text: a === "School Name" || a === "Jina la Shule" ? c.school : "", fontSize: 9.5, margin: [0, 4, 0, 4] }, lab(b), ""]) },
      margin: [0, 0, 0, 14],
    });
  }
  if (c.school) out.push({ text: c.school, style: "school" });
  if (c.exam) out.push({ text: c.exam, style: "title", margin: [0, 0, 0, 10] });
  out.push({ text: [c.code, c.grade.toUpperCase()].filter(Boolean).join("  ·  "), bold: true, fontSize: 13 });
  out.push({ text: c.subject, bold: true, fontSize: 12 });
  if (c.paperLine) out.push({ text: c.paperLine, bold: true });
  out.push({ text: c.time, bold: true, margin: [0, 2, 0, 10] });
  out.push({ text: c.instrTitle, bold: true, margin: [0, 0, 0, 3] });
  out.push({ ol: c.instructions, margin: [10, 0, 0, 12], fontSize: 11 });
  if (c.tasks.length) {
    const hd = (t) => ({ text: t, bold: true, alignment: "center", fontSize: 9.5 });
    const total = c.tasks.reduce((t, x) => t + x.max, 0);
    const allNos = c.tasks.flatMap((t) => t.nos), first = Math.min(...allNos), last = Math.max(...allNos);
    out.push({ text: c.officialTitle, bold: true, alignment: "center", margin: [0, 0, 0, 4] });
    out.push({
      table: {
        widths: [110, "*", 70, 80],
        body: [
          [hd(c.head.task), hd(c.head.qs), hd(c.head.max), hd(c.head.score)],
          ...c.tasks.map((t, i) => [{ text: `${c.head.task} ${i + 1}${t.strand ? ` – ${t.strand}` : ""}`, fontSize: 9.5 }, { text: t.nos.join(", "), alignment: "center", fontSize: 9.5 }, { text: String(t.max), alignment: "center", fontSize: 10 }, ""]),
          [{ text: c.head.total, bold: true }, { text: first === last ? String(first) : `${first}–${last}`, alignment: "center", fontSize: 9.5 }, { text: String(total), bold: true, alignment: "center", fontSize: 10 }, ""],
        ],
      },
      margin: [0, 0, 0, 12],
    });
  }
  if (c.bands) {
    out.push({ text: c.bands.title, bold: true, alignment: "center", margin: [0, 0, 0, 4] });
    out.push({
      table: { widths: ["*", "*", "*", "*"], body: [c.bands.rows.map((r) => ({ text: `${r.name} (${r.short})`, bold: true, alignment: "center", fontSize: 9.5 })), c.bands.rows.map((r) => ({ text: r.range, alignment: "center" }))] },
      margin: [0, 0, 0, 12],
    });
  }
  out.push({ text: c.pages(pages || "…"), alignment: "center", fontSize: 11, margin: [0, 6, 0, 2] });
  out.push({ text: c.check, alignment: "center", fontSize: 9, italics: true });
  out.push({ text: "", pageBreak: "after" });
  return out;
}

// National-style answer sheet: candidate details, then how to mark with an HB pencil.
function nationalSheetHead(h, mcqs) {
  const sw = /Kiswahili/i.test(h.learningArea || "");
  const subject = `${h.paperCode ? `${h.paperCode} ` : ""}${(h.subject || h.learningArea || "").toUpperCase()}${h.paperName ? ` — ${h.paperName}` : ""}`;
  const lab = (t) => ({ text: t, bold: true, fontSize: 9.5, margin: [0, 5, 0, 5] });
  const val = (t) => ({ text: t || "", fontSize: 9.5, margin: [0, 5, 0, 5] });
  const L = sw
    ? { title: "KARATASI YA MAJIBU", name: "Jina la Mtahiniwa", no: "Nambari ya Tathmini", school: "Jina la Shule", subj: "Somo",
        steps: ["Tumia penseli ya kawaida ya HB.", "Chora kistari kizito ndani ya kisanduku chenye herufi ya jibu ulilochagua.", "Kistari chako ni lazima kiwe ndani ya kisanduku. Usiweke alama yoyote nje ya visanduku.", "Kwa kila swali, chora kistari katika kisanduku kimoja tu.", "Weka karatasi hii safi na kavu. Usiikunje."],
        eg: "Mfano: jibu sahihi ni C" }
    : { title: "ANSWER SHEET", name: "Candidate's Name", no: "Assessment Number", school: "School Name", subj: "Subject",
        steps: ["Use an ordinary HB pencil.", "Draw a DARK LINE inside the box with the letter you have chosen.", "Your dark line MUST be within the box. Do NOT make any marks outside the boxes.", "For each question, mark ONLY ONE box.", "Keep this answer sheet clean and dry. Do NOT fold it."],
        eg: "Example: the correct answer is C" };
  const ex = (l) => ({ text: l, alignment: "center", fontSize: 10, color: l === "C" ? "#fff" : "#888", fillColor: l === "C" ? "#222" : undefined, margin: [0, 2, 0, 2] });
  if ([4, 5, 6].includes(Number(h.grade))) {
    // Upper primary (KPSEA style): shade the circle.
    L.steps = sw
      ? ["Tumia penseli ya kawaida ya HB.", "Jaza kiduara chote chenye herufi ya jibu ulilochagua.", "Usiweke alama yoyote nje ya viduara.", "Kwa kila swali, jaza kiduara KIMOJA tu.", "Weka karatasi hii safi. Usiikunje."]
      : ["Use an ordinary HB pencil.", "Shade the WHOLE circle with the letter you have chosen.", "Do NOT make any marks outside the circles.", "For each question, shade ONLY ONE circle.", "Keep this answer sheet clean. Do NOT fold it."];
  }
  const egRow = [4, 5, 6].includes(Number(h.grade))
    ? circleRow("11", ["A", "B", "C", "D"], "C")
    : { width: "auto", table: { widths: [22, 22, 22, 22, 22], body: [[{ text: "40", bold: true, alignment: "right", border: [false, false, false, false], margin: [0, 2, 4, 2] }, ...["A", "B", "C", "D"].map(ex)]] }, layout: { hLineWidth: () => 1, vLineWidth: (i) => (i === 0 ? 0 : 1) } };
  return [
    { text: (h.school || "").toUpperCase(), style: "school" },
    { text: L.title, style: "title", margin: [0, 0, 0, 10] },
    {
      table: { widths: [110, "*"], body: [[lab(L.name), val("")], [lab(L.no), val("")], [lab(L.school), val((h.school || "").toUpperCase())], [lab(L.subj), val(subject)]] },
      margin: [0, 0, 0, 10],
    },
    { ol: L.steps, fontSize: 10, margin: [10, 0, 0, 6] },
    {
      columns: [
        { width: "auto", text: L.eg + ":", fontSize: 9.5, italics: true, margin: [10, 3, 8, 0] },
        egRow,
      ],
      margin: [0, 0, 0, 14],
    },
  ];
}

// One answer-sheet row of lettered circles: "11.  (A) (B) (C) (D)". shade: the letter shown shaded, for the example.
function circleRow(no, letters, shade) {
  const R = 7.5, GAP = 26;
  return {
    width: "auto",
    columns: [
      { width: 24, text: `${no}.`, bold: true, alignment: "right", fontSize: 10, margin: [0, 2, 6, 0] },
      {
        width: letters.length * GAP,
        stack: [
          { canvas: letters.map((l, i) => ({ type: "ellipse", x: i * GAP + R + 1, y: R + 1, r1: R, r2: R, lineWidth: 0.8, lineColor: "#555", ...(l === shade ? { color: "#222" } : {}) })) },
          { columns: letters.map((l) => ({ width: GAP, text: l === shade ? "" : l, fontSize: 8, color: "#555", margin: [R - 1.6, 0, 0, 0] })), relativePosition: { x: 0, y: -(2 * R) + 3.2 } },
        ],
      },
    ],
    columnGap: 0,
  };
}

// Figure sizing: drawn diagrams are ~420px wide; show them at a readable print size.
function figImg(img, max = 330, indent = 24) {
  if (!img) return null;
  const width = Math.min(max, img.width * 0.75);
  return { image: img.dataUrl, width, margin: [indent, 6, 0, 6] };
}

// Two columns per page with a line down the middle. pdfmake cannot flow text from one column into the next,
// so each question's height is estimated and the questions are packed page by page: down the left, then the right.
const COL_W = 240, LINE_H = 15.9, PAGE_H = 690; // points; PAGE_H leaves room for estimating errors
// "A." in its own narrow column, so a long answer that runs onto a second line starts under the first word, not under "A.".
// Powers (2^5) are printed raised.
const rich = (t) => { const r = powerRuns(t); return r.length === 1 && !r[0].sup ? r[0].text : r.map((x) => (x.sup ? { text: x.text, sup: true } : x.text)); };
const optNode = (o, i) => ({ columns: [{ width: 18, text: `${LETTERS[i]}.` }, { text: rich(o) || " " }], columnGap: 0 });
function mcqNode(q, images, short) {
  const opts = q.options.map(optNode);
  return {
    unbreakable: true,
    margin: [0, 0, 0, 9],
    stack: [
      { columns: [{ width: 20, text: `${q.no}.`, bold: true }, { text: rich(q.stem) }], columnGap: 2 },
      ...[figImg(images[`q${q.no}`], 200, 20)].filter(Boolean),
      short ? { columns: [{ stack: [opts[0], opts[2]] }, { stack: [opts[1], opts[3]] }], margin: [20, 3, 0, 0] } : { stack: opts, margin: [20, 3, 0, 0] },
    ],
  };
}
function estLines(text, perLine) {
  return String(text || "").split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / perLine)), 0);
}
function mcqHeight(q, images, short) {
  const img = images[`q${q.no}`];
  const fig = img ? (Math.min(200, img.width * 0.75) * img.height) / img.width + 12 : 0;
  const opts = short ? 2 : q.options.reduce((n, o) => n + estLines(`A.  ${o}`, 37), 0);
  return LINE_H * (estLines(q.stem, 38) + opts) + fig + 12;
}
function twoColumnPages(questions, images, firstTop) {
  return packColumns(questions.map((q) => {
    const short = q.options.every((o) => (o || "").length <= 14);
    return { node: mcqNode(q, images, short), hgt: mcqHeight(q, images, short) };
  }), firstTop);
}

// "Read the passage below and answer questions 1 to 6." with the numbers in bold.
const introRuns = (t) => String(t).split(/(\d+)/).map((x, i) => (i % 2 ? { text: x, bold: true } : x));
// Text with numbered blanks: each blank is a long line with its number in the middle.
const SP = "\u00a0".repeat(9);
const withBlanks = (t) => blankParts(t).map((x) => (x.blank ? { text: `${SP}${x.blank}${SP}`, decoration: "underline" } : x.text));
function leadNodes(lead) {
  const title = lead.title ? [{ text: lead.title, bold: true, alignment: "center", margin: [0, 0, 0, 4] }] : [];
  if (lead.kind === "dialogue") {
    return [...title, {
      table: { widths: [78, "*"], body: dialogueRows(lead.text).map((r) => [{ text: r.who ? `${r.who}:` : "", bold: true }, { text: withBlanks(r.says) }]) },
      layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 0, paddingRight: () => 4, paddingTop: () => 1, paddingBottom: () => 2 },
      margin: [0, 2, 0, 10],
    }];
  }
  if (lead.kind === "poem") return [...title, { text: lead.text, lineHeight: 1.25, margin: [24, 0, 0, 10] }];
  return [...title, ...paragraphs(lead.text).map((t, i, all) => ({
    text: withBlanks(t), alignment: "justify", leadingIndent: 24, lineHeight: 1.25, margin: [0, 0, 0, i === all.length - 1 ? 10 : 2],
  }))];
}
// The four answers for a cloze or conversation blank: on one line (A. have  B. will …) or one under another.
function blankChoices(q) {
  const num = { width: 26, text: `${q.no}.` };
  if (optionLayout(q) === "row") {
    return { unbreakable: true, margin: [0, 0, 0, 6], columns: [num, ...q.options.map((o, i) => ({ text: [{ text: `${LETTERS[i]}. `, bold: true }, o] }))] };
  }
  return { unbreakable: true, margin: [0, 0, 0, 8], columns: [num, { stack: q.options.map((o, i) => ({ columns: [{ width: 22, text: `${LETTERS[i]}.` }, { text: rich(o) || " " }], margin: [0, 0, 0, 1] })) }] };
}

// PP1 to Grade 3 (Fredrick, Dec 2026): one A4 sheet as these papers are set, split in two by a thin line, with
// short tasks down the left and then the right. Only the name and date at the top, the total at the end, small
// drawing boxes, a tick box for each answer given aloud, and a short line for each written answer.
const isOral = (q) => /\(oral\)/i.test(q.stem || "");
const BOX_W = 108, BOX_H = 80, YOUNG_PIC = 222, YOUNG_H = 722;
function youngHead(h) {
  const exam = [h.examTitle, [h.term, h.year].filter(Boolean).join(" ")].filter(Boolean).join(" — ").toUpperCase();
  return [
    { text: (h.school || "SCHOOL NAME").toUpperCase(), style: "school" },
    exam && !["SAMPLE PAPER", "KARATASI YA MFANO"].includes(exam) ? { text: exam, fontSize: 11, bold: true, alignment: "center", margin: [0, 0, 0, 2] } : null,
    { text: `${h.grade ? `${paperWords(h).grade(h.grade).toUpperCase()} ` : ""}${(h.learningArea || "").toUpperCase()}`, style: "subject" },
    { columns: [blankField(SWH(h) ? "Jina:" : "Name:"), { width: 150, ...blankField(SWH(h) ? "Tarehe:" : "Date:") }], columnGap: 24, margin: [0, 8, 0, 4] },
    { canvas: [{ type: "line", x1: 0, y1: 0, x2: 505, y2: 0, lineWidth: 1.5 }], margin: [0, 2, 0, 8] },
  ].filter(Boolean);
}
const tickBox = () => ({ canvas: [{ type: "rect", x: 0, y: 0, w: 16, h: 13, lineWidth: 0.8 }], width: 18, margin: [4, 1, 0, 0] });
const boxCell = (label, text) => ({ stack: [
  { text: [{ text: `${label} `, bold: true }, text], fontSize: 10.5, margin: [0, 0, 0, 2] },
  { canvas: [{ type: "rect", x: 0, y: 0, w: BOX_W, h: BOX_H, lineWidth: 0.8 }] },
], margin: [0, 0, 0, 6] });
// "V-V-V-V-", "o o o o", "m=m=m=", "\\ \\ \\": one short piece repeated.
const isPatternText = (t) => { const x = String(t || "").replace(/\s+/g, ""); return x.length >= 3 && x.length <= 24 && !x.includes("_") && /^(.{1,3}?)\1{2,}.{0,2}$/.test(x); };
const cleanPart = (t) => String(t || "").replace(/\s*\((?:\d+\s*marks?|oral)\)\s*$/i, "").trim();
// On a maths paper the numbers and signs stand out in bold (Fredrick, Dec 2026).
const boldNums = (t) => String(t).split(/(\d+(?:[.,]\d+)*|[+−×÷=](?=\s|\d|$))/).filter((x) => x !== "").map((x) => (/^(\d|[+−×÷=]$)/.test(x) ? { text: x, bold: true } : x));
function youngTask(q, images, maths = false) {
  const nums = (t) => (maths ? boldNums(t) : t);
  const oral = isOral(q);
  const stem = String(q.stem || "").replace(/\s*\(oral\)\s*/i, " ").trim();
  // The task line in bold, as on school papers for young children.
  const node = [{ columns: [{ width: 18, text: `${q.no}.`, bold: true }, { text: [{ text: stem, bold: true }, oral ? { text: "  (oral)", italics: true, fontSize: 10 } : ""] }], columnGap: 2 }];
  let hgt = LINE_H * estLines(stem, 34) + 10;
  const img = images[`q${q.no}`];
  if (img) {
    const w = Math.min(YOUNG_PIC, img.width * 0.75), ht = (w * img.height) / img.width;
    node.push({ image: img.dataUrl, width: w, margin: [10, 4, 0, 4] });
    hgt += ht + 8;
  }
  const parts = q.parts || [];
  // A writing pattern to copy (V-V-V-, o o o, m=m=m=) is printed big and bold, with a dotted line to copy it on
  // (Fredrick, Dec 2026: "the patterns to be drawn should be bold and big"), never in a drawing box.
  const patternText = (p) => cleanPart(p.text).replace(/^(copy|continue|complete)[^:]{0,30}:\s*/i, "");
  const isPattern = (p) => isPatternText(patternText(p));
  const isBox = (p) => ["box", "grid", "dots"].includes(p.answerSpace?.type) && !isPattern(p);
  const drawn = parts.map((p, i) => ({ p, i })).filter(({ p }) => isBox(p));
  const rest = parts.map((p, i) => ({ p, i })).filter(({ p }) => !isBox(p));
  const label = (i) => (parts.length > 1 ? `${partLabel(q, i)} ` : "");
  const said = (p) => oral || noSpace(p.answerSpace);
  const blank = (p) => /_{2,}|(^|\s)_(\s|$)/.test(p.text || "");
  // Answers given aloud (a tick box each) and short gaps (R → ___) go three to a row;
  // anything else has its own row with a dotted line to write on (a pattern to copy, a word to write).
  // "Picture A" … "Picture E" (Fredrick, Dec 2026: "spacing for answering"): just the letters on one row, each with a
  // tick box when said aloud, or a box big enough for a child to write a letter or a word in.
  const picLetter = (p) => (String(cleanPart(p.text)).match(/^(?:picture|picha|pic\.?|group|kundi)?\s*([A-J])\.?$/i) || [])[1];
  const pics = rest.filter(({ p }) => picLetter(p));
  const word = /\b(name|word|neno|jina|majina)\b/i.test(stem) && !/sound|letter|sauti|herufi/i.test(stem);
  // "Tick the child who …", "Circle the fruit": a tick box for each picture, as for an answer said aloud.
  const tick = /\b(tick|circle|ring|cross|put a)\b/i.test(stem);
  const box = (p) => said(p) || tick;
  if (pics.length) {
    const per = box(pics[0].p) ? 5 : word ? 2 : 4, rows = [];
    const cell = ({ p }) => {
      const L = { width: 14, text: picLetter(p).toUpperCase(), bold: true, fontSize: 12, margin: [0, box(p) ? 1 : 10, 0, 0] };
      if (box(p)) return { columns: [L, tickBox()], columnGap: 0 };
      const w = word ? 86 : 34;
      return { columns: [L, { width: w + 2, canvas: [{ type: "rect", x: 0, y: 0, w, h: 30, lineWidth: 0.8 }] }], columnGap: 2 };
    };
    for (let k = 0; k < pics.length; k += per) {
      const row = pics.slice(k, k + per).map(cell);
      while (row.length < per) row.push({ text: "" });
      rows.push({ columns: row, columnGap: 6, margin: [0, 2, 0, box(pics[0].p) ? 4 : 8] });
    }
    node.push({ stack: rows, margin: [14, 4, 0, 0] });
    hgt += rows.length * (box(pics[0].p) ? 20 : 40) + 4;
  }
  const others = rest.filter((x) => !pics.includes(x));
  // A gap to write in (R → ___, c _ t, 3 + 2 = ___) is printed large, with room above the line for a child's hand.
  const gap = (t) => String(t).replace(/_{2,}/g, "______").replace(/(^|\s)_(?=\s|$)/g, "$1___");
  const inRow = others.filter(({ p }) => !isPattern(p) && (said(p) || blank(p)) && cleanPart(p.text).length <= 22);
  const own = others.filter((x) => !inRow.includes(x));
  if (inRow.length) {
    const rows = [];
    const cell = ({ p, i }) => (said(p)
      ? { columns: [{ width: "auto", text: [{ text: label(i), bold: true }, ...[nums(cleanPart(p.text))].flat()] }, tickBox()], columnGap: 2 }
      : { text: [{ text: label(i), bold: true, fontSize: 11 }, ...[nums(gap(cleanPart(p.text)))].flat()], fontSize: 14, lineHeight: 1.3 });
    const written = inRow.some(({ p }) => !said(p));
    const per = !written ? 3 : inRow.some(({ p }) => gap(cleanPart(p.text)).length > 13) ? 1 : 2;
    for (let k = 0; k < inRow.length; k += per) {
      const row = inRow.slice(k, k + per).map(cell);
      while (row.length < per) row.push({ text: "" });
      rows.push({ columns: row, columnGap: 6, margin: [0, written ? 6 : 1, 0, written ? 6 : 5] });
    }
    node.push({ stack: rows, margin: [14, 4, 0, 0] });
    for (let k = 0; k < inRow.length; k += per) hgt += (written ? 12 : 6) + (written ? 22 : LINE_H) * Math.max(...inRow.slice(k, k + per).map(({ p }) => estLines(cleanPart(p.text), per === 1 ? 28 : per === 2 ? 14 : 9)));
    hgt += 4;
  }
  if (own.length) {
    node.push({ stack: own.map(({ p, i }) => {
      const t = cleanPart(p.text);
      if (isPattern(p)) return {
        table: { widths: ["auto", "*"], body: [[{ text: [{ text: label(i), bold: true }, { text: patternText(p), fontSize: 22, bold: true, characterSpacing: 2 }], border: [false, false, false, false] }, { text: " ", fontSize: 22, border: [false, false, false, true] }]] },
        layout: { hLineWidth: () => 0.9, vLineWidth: () => 0, hLineStyle: () => ({ dash: { length: 2, space: 2 } }), paddingLeft: (k) => (k === 0 ? 0 : 6), paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 2 },
        margin: [0, 2, 0, 8],
      };
      if (said(p)) return { columns: [{ text: [{ text: label(i), bold: true }, ...[nums(t)].flat()] }, tickBox()], margin: [0, 1, 0, 4] };
      if (blank(p)) return { text: [{ text: label(i), bold: true }, ...[nums(gap(t))].flat()], fontSize: 13, lineHeight: 1.4, margin: [0, 3, 0, 6] };
      const dots = { hLineWidth: () => 0.7, vLineWidth: () => 0, hLineStyle: () => ({ dash: { length: 1.5, space: 2 } }), paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 1 };
      // A long question: its words, then a whole dotted line under them (not squeezed in at the end).
      if (t.length > 26) return { stack: [
        { text: [{ text: label(i), bold: true }, ...[nums(t)].flat()] },
        { table: { widths: ["*"], body: [[{ text: " ", fontSize: 22, border: [false, false, false, true] }]] }, layout: dots },
      ], margin: [0, 2, 0, 9] };
      // The words, then a dotted line to the end of the column, with room above it to write.
      return {
        table: { widths: ["auto", "*"], body: [[{ text: [{ text: label(i), bold: true }, ...[nums(t)].flat()], border: [false, false, false, false] }, { text: " ", fontSize: 22, border: [false, false, false, true] }]] },
        layout: { hLineWidth: () => 0.7, vLineWidth: () => 0, hLineStyle: () => ({ dash: { length: 1.5, space: 2 } }), paddingLeft: (k) => (k === 0 ? 0 : 6), paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 1 },
        margin: [0, 2, 0, 9],
      };
    }), margin: [14, 4, 0, 0] });
    hgt += own.reduce((n, { p }) => n + (isPattern(p) ? 38 : said(p) ? LINE_H * estLines(cleanPart(p.text), 30) + 5 : blank(p) ? 20 * estLines(cleanPart(p.text), 24) + 9 : cleanPart(p.text).length > 26 ? LINE_H * estLines(cleanPart(p.text), 30) + 39 : 41), 0);
  }
  if (drawn.length) {
    const rows = [];
    for (let k = 0; k < drawn.length; k += 2) {
      const pair = drawn.slice(k, k + 2).map(({ p, i }) => boxCell(parts.length > 1 ? partLabel(q, i) : "", cleanPart(p.text)));
      rows.push({ columns: pair.length === 2 ? pair : [pair[0], { text: "" }], columnGap: 8 });
    }
    node.push({ stack: rows, margin: [14, 4, 0, 0] });
    hgt += Math.ceil(drawn.length / 2) * (BOX_H + 22 + LINE_H * (drawn.some(({ p }) => cleanPart(p.text).length > 22) ? 1 : 0));
  }
  return { node: { unbreakable: true, stack: node, margin: [0, 0, 0, 12] }, hgt: hgt + 12 };
}
// Real heights (Fredrick, Dec 2026: "we are wasting space"). Before a paper is made, each block that goes into
// two columns is laid out once on its own, one column wide, and its height read back (measureColumns); and where
// each set of columns starts is read from a trial run (a marker just before them). The estimates are only used
// if that fails. meas: { heights: {"set:block": h}, tops: {set: y}, collect: [] } while a paper is being made.
let meas = null;
const PAGE_ROOM = 842 - 40 - 45 - 4; // A4 less the top and bottom margins, less a little to be safe
const COL_TEXT_W = (595.28 - 90) / 2 - 10; // one column, less the gap by the middle line
const marker = (id) => ({ id, canvas: [{ type: "line", x1: 0, y1: 0, x2: 0.01, y2: 0, lineWidth: 0.01, lineColor: "#ffffff" }] });

// Packs blocks down the left column, then the right, page by page, with a line between.
function packColumns(items, firstTop, pageH = PAGE_H) {
  const set = meas ? meas.sets++ : 0;
  const real = meas?.heights;
  const blocks = items.map((it, i) => {
    if (meas?.collect) meas.collect.push({ key: `${set}:${i}`, node: it.node });
    return { node: it.node, hgt: real?.[`${set}:${i}`] ?? it.hgt };
  });
  let top = meas?.tops?.[set] ?? firstTop;
  const room = real ? PAGE_ROOM : pageH;
  // Too near the bottom of the page for even the first block: the columns start on the next page.
  const breakFirst = Boolean(real && blocks.length && top > 0 && top + blocks[0].hgt > room);
  if (breakFirst) top = 0;
  const pages = [];
  let page = [[], []], col = 0, used = top;
  for (const { node, hgt } of blocks) {
    if (used + hgt > room && page[col].length) {
      if (col === 0) { col = 1; used = !pages.length ? top : 0; }
      else { pages.push(page); page = [[], []]; col = 0; used = 0; }
    }
    page[col].push(node);
    used += hgt;
  }
  if (page[0].length) pages.push(page);
  return [marker(`cols${set}`), ...pages.map(([l, r], i) => ({
    table: { widths: ["*", "*"], body: [[{ stack: l, margin: [0, 0, 10, 0] }, { stack: r.length ? r : [{ text: "" }], margin: [10, 0, 0, 0] }]] },
    layout: { hLineWidth: () => 0, vLineWidth: (k) => (k === 1 ? 0.8 : 0), paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 },
    pageBreak: i > 0 || breakFirst ? "before" : undefined,
  }))];
}
function youngPaper(h, paper, images) {
  const out = youngHead(h);
  const items = [];
  for (const s of numbered(paper)) {
    for (const q of s.questions) {
      if (q.type === "mcq") {
        const short = q.options.every((o) => (o || "").length <= 14);
        items.push({ node: mcqNode(q, images, short), hgt: mcqHeight(q, images, short) });
      } else items.push(youngTask(q, images, /math/i.test(h.learningArea || "")));
    }
  }
  out.push(...packColumns(items, 80, YOUNG_H));
  const total = totalMarks(paper);
  out.push({ columns: [
    h.showRubric !== false ? { text: paperWords(h).levels + paperWords(h).key(levelKey(h.grade)), fontSize: 8.5, italics: true, margin: [0, 8, 0, 0] } : { text: "" },
    { width: 150, table: { body: [[{ text: [{ text: SWH(h) ? "Jumla: " : "Total: ", bold: true }, `______ / ${total}`], margin: [6, 4, 6, 4] }]] } },
  ], margin: [0, 10, 0, 0], unbreakable: true });
  return out;
}

function questionsBlock(paper, images = {}, h = {}) {
  // National-style Maths papers have a "Working Space" box beside each multiple-choice question.
  const work = mcqWorkingSpace(h);
  const out = [];
  let firstSection = true;
  for (const s of numbered(paper)) {
    const isFirst = firstSection;
    firstSection = false;
    const headAt = out.length;
    if (s.name) {
      out.push({ text: sectionHead(s, h), style: "section" });
    }
    if (s.instructions) out.push({ text: paperWords(h).sectionText(s.instructions), italics: true, margin: [0, 0, 0, 6] });
    // National-style papers print multiple-choice sections in two columns with a line down the middle,
    // as the national papers do. A reading passage and its questions go full width; the other questions
    // around it stay in two columns.
    const cols = twoColumnMcq(h) && !work && s.questions.length && s.questions.every((q) => q.type === "mcq");
    if (cols && s.questions.every((q) => !q.passageId)) {
      // On a school-style paper the first section starts under the name, instructions and marks table.
      const top = (s.name ? 60 : 0) + (!h.national && isFirst ? 280 : 0);
      out.push(...twoColumnPages(s.questions, images, top));
      continue;
    }
    let run = [];
    let colsFirst = false; // the section starts with columns: its heading is not joined to them
    const flush = () => {
      if (!run.length) return;
      if (!out.slice(headAt).some((n) => n.unbreakable)) colsFirst = true;
      out.push(...twoColumnPages(run, images, 0));
      run = [];
    };
    for (const q of s.questions) {
      if (cols && !q.passageId) { run.push(q); continue; }
      flush();
      if (q.or) out.push({ text: paperWords(h).or, bold: true, alignment: "center", margin: [0, 2, 0, 8] });
      if (q.lead) {
        // The shared passage, poem, conversation or cloze text, once, before its questions, without a frame,
        // as on the national papers: the line in italics, paragraphs justified with the first line indented.
        // The line and the start of the text stay on one page.
        const [first, ...rest] = leadNodes(q.lead);
        out.push({ unbreakable: true, stack: [{ text: introRuns(q.lead.intro), italics: true, margin: [0, 6, 0, 3] }, first] }, ...rest);
      }
      if (q.type === "mcq" && optionLayout(q) !== "normal" && !work) {
        out.push(blankChoices(q));
      } else if (q.type === "mcq") {
        const short = q.options.every((o) => (o || "").length <= 32);
        const opts = q.options.map(optNode);
        const stack = [
          { columns: [{ width: 22, text: `${q.no}.`, bold: true }, { text: rich(q.stem) }], columnGap: 2 },
          ...[figImg(images[`q${q.no}`], work ? 205 : 330)].filter(Boolean),
          short && !work
            ? { columns: [{ stack: [opts[0], opts[2]] }, { stack: [opts[1], opts[3]] }], margin: [24, 3, 0, 0] }
            : { stack: opts, margin: [24, 3, 0, 0] },
        ];
        // Maths: the page is split by a line down the middle, the question on the left and working space on the right.
        if (work) out.push({
          unbreakable: true,
          margin: [0, 0, 0, 0],
          table: { widths: ["50%", "50%"], body: [[
            { stack, margin: [0, 4, 10, 60] },
            { text: "Working Space", bold: true, fontSize: 9.5, margin: [10, 4, 0, 0] },
          ]] },
          layout: { hLineWidth: () => 0, vLineWidth: (i) => (i === 1 ? 0.8 : 0), paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 },
        });
        else out.push({ unbreakable: true, margin: [0, 0, 0, 8], stack });
      } else {
        // The stem, its figure and part (a) stay on one page, so a map or diagram never starts a page alone.
        const wb = wordBox(q.stem);
        const head = [{ columns: [{ width: 22, text: `${q.no}.`, bold: true }, { text: rich(wb.text) }], columnGap: 2, margin: [0, 4, 0, 4] }];
        if (wb.words) head.push({ table: { body: [[{ text: wb.words.join("      "), margin: [8, 3, 8, 3] }]] }, margin: [24, 2, 0, 6] });
        const f = figImg(images[`q${q.no}`]);
        if (f) head.push(f);
        if (!q.parts.length) out.push({ unbreakable: true, stack: head });
        q.parts.forEach((p, i) => {
          const line = {
            margin: [24, 2, 0, 2],
            columns: [{ width: 20, text: partLabel(q, i) }, { text: rich(p.text) }, { width: 58, text: marksLabel(p.marks, h), alignment: "right" }],
          };
          const space = images[`q${q.no}.${i}`];
          let room, tall = 0; // tall: rough height of the answer space in points
          if (space) { room = { image: space.dataUrl, width: 460, margin: [44, 4, 0, 8] }; tall = (460 * space.height) / space.width; }
          else if (noSpace(p.answerSpace)) room = { text: " ", margin: [0, 0, 0, 4] };
          else if (isTable(p.answerSpace)) { room = { table: { widths: p.answerSpace.columns.map(() => "*"), body: [p.answerSpace.columns.map((c) => ({ text: c, bold: true, fontSize: 10 })), ...p.answerSpace.rows.map((r) => [{ text: r, fontSize: 10, margin: [0, 8, 0, 8] }, ...p.answerSpace.columns.slice(1).map(() => "")])] }, margin: [44, 4, 0, 10] }; tall = 30 * (p.answerSpace.rows.length + 1); }
          else if (isWorking(p.answerSpace)) { tall = workingLines(p.marks) * 16; room = { text: " ", margin: [44, 0, 0, tall] }; } // blank space for working
          else { const n = answerLines(p.marks, p.answerSpace); tall = n * 20; room = { stack: Array.from({ length: n }, RULE), margin: [0, 0, 0, 6] }; }
          // The part's words and its space stay on one page (the first part also keeps the question with it),
          // unless the space is so big it could not fit on one page anyway.
          const block = i === 0 ? [...head, line, room] : [line, room];
          // Many writing lines (a composition): the question and its first lines stay together, the rest run on.
          const lines = room.stack?.length > 8 ? room.stack : null;
          if (lines) out.push({ unbreakable: true, stack: [...block.slice(0, -1), ...lines.slice(0, 4)] }, ...lines.slice(4, -3), { unbreakable: true, stack: lines.slice(-3), margin: [0, 0, 0, 6] });
          else if (tall < 420) out.push({ unbreakable: true, stack: block });
          else if (i === 0) out.push({ unbreakable: true, stack: [...head, line] }, room);
          else out.push(line, room);
        });
      }
    }
    flush();
    // The section heading and its instructions stay on one page with the first question, never alone at the bottom.
    const first = out.findIndex((n, k) => k >= headAt && n.unbreakable);
    if (!colsFirst && first > headAt) out.splice(headAt, first - headAt + 1, { unbreakable: true, stack: [...out.slice(headAt, first), { ...out[first], unbreakable: false }] });
  }
  return out;
}

function schemeBlock(h, paper, pageBreak, images = {}) {
  const w = paperWords(h);
  const out = [
    { text: (h.school || "").toUpperCase(), style: "school", pageBreak: pageBreak ? "before" : undefined },
    marker("scheme"),
    { text: `${w.scheme} — ${(h.learningArea || "").toUpperCase()}${h.grade ? ` ${w.grade(h.grade).toUpperCase()}` : ""}`, style: "title" },
    { text: [h.examTitle, h.term, h.year].filter(Boolean).join(" "), alignment: "center", margin: [0, 0, 0, 10] },
  ];
  for (const s of numbered(paper)) {
    if (s.name) out.push({ text: sectionHead(s, h, false), style: "section" });
    const mcqs = s.questions.filter((q) => q.type === "mcq");
    if (mcqs.length) {
      const rows = [];
      for (let i = 0; i < mcqs.length; i += 5) {
        const chunk = mcqs.slice(i, i + 5);
        rows.push(Array.from({ length: 5 }, (_, j) => (chunk[j] ? { text: [{ text: `${chunk[j].no}. `, bold: true }, chunk[j].answer] } : "")));
      }
      out.push({ table: { widths: ["*", "*", "*", "*", "*"], body: rows }, margin: [0, 0, 0, 8] });
      out.push({ text: w.explanations, bold: true, margin: [0, 2, 0, 2] });
      out.push({
        stack: mcqs.map((q) => ({ text: [{ text: `${q.no}. ${q.answer} — `, bold: true }, ...[rich(q.explanation || "")].flat(), pictureKey(q.figure) ? ` (${w.pictureKey}: ${pictureKey(q.figure)})` : "", { text: `  [${q.meta?.subStrand || ""}${q.meta?.bloom ? ` · ${q.meta.bloom}` : ""}]${q.meta?.outcome ? ` ${w.outcome}: ${q.meta.outcome}.` : ""}`, color: "#666", fontSize: 8 }], margin: [0, 1, 0, 1], fontSize: 9.5 })),
        margin: [0, 0, 0, 8],
      });
    }
    for (const q of s.questions.filter((x) => x.type !== "mcq")) {
      out.push({ text: w.question(q.no, q.marks, q.or), bold: true, margin: [0, 6, 0, 2] });
      if (pictureKey(q.figure)) out.push({ text: `${w.pictureKey}: ${pictureKey(q.figure)}`, margin: [10, 0, 0, 3], fontSize: 10 });
      if (q.meta?.outcome) out.push({ text: `${w.learningOutcome}: ${q.meta.outcome}${q.meta.subStrand ? ` (${q.meta.subStrand})` : ""}`, margin: [10, 0, 0, 3], fontSize: 8, color: "#666" });
      q.parts.forEach((p, i) => {
        out.push({ columns: [{ width: 22, text: partLabel(q, i) }, { text: rich(p.answer) }, { width: 50, text: marksLabel(p.marks, h), alignment: "right" }], margin: [10, 1, 0, 3], fontSize: 10 });
        const model = figImg(images[`q${q.no}.${i}s`], 240, 32);
        if (model) out.push(model);
      });
    }
  }
  return out;
}

// One-page answer sheet for the multiple-choice questions, for scan-and-mark: the learner shades or
// crosses one box per question. Big, well-spaced boxes so a phone photo can be read.
function answerSheet(h, paper, testId) {
  const mcqs = numbered(paper).flatMap((s) => s.questions.filter((q) => q.type === "mcq"));
  const out = h.national ? nationalSheetHead(h, mcqs) : [
    { text: (h.school || "SCHOOL NAME").toUpperCase(), style: "school" },
    { text: "ANSWER SHEET — MULTIPLE CHOICE", style: "title" },
    { text: `${(h.learningArea || "").toUpperCase()}${h.grade ? ` — ${gradeName(h.grade).toUpperCase()}` : ""}${h.examTitle ? ` · ${h.examTitle}` : ""}`, alignment: "center", margin: [0, 0, 0, 12] },
    { ...blankField("NAME:"), margin: [0, 0, 0, 12] },
    { columns: [blankField("ADM NO:"), blankField("CLASS:")], columnGap: 18, margin: [0, 0, 0, 12] },
    { text: "Shade or put a clear X in ONE box for each question. To change an answer, cross out the box with a big X and circle your new box. Write your answers to the other questions on the question paper.", fontSize: 10, margin: [0, 0, 0, 12] },
  ];
  if (!mcqs.length) return [...out, { text: "This paper has no multiple-choice questions.", italics: true }];
  const perCol = Math.max(10, Math.ceil(mcqs.length / 3));
  const cols = [];
  for (let i = 0; i < mcqs.length; i += perCol) cols.push(mcqs.slice(i, i + perCol));
  if (h.national && [4, 5, 6].includes(Number(h.grade))) {
    out.push({
      columns: cols.map((c) => ({ width: "auto", stack: c.map((q) => ({ columns: [circleRow(q.no, LETTERS.slice(0, q.options.length))], margin: [0, 0, 0, perCol > 15 ? 4 : 8] })) })),
      columnGap: 30,
    });
    out.push({ text: testId ? `Test code: ${testId}` : "", fontSize: 8, color: "#666", margin: [0, 14, 0, 0] });
    return out;
  }
  const box = (l) => ({ text: l, alignment: "center", color: "#888", fontSize: 10, margin: [0, 2, 0, 2] });
  out.push({
    columns: cols.map((c) => ({
      width: "auto",
      table: { widths: [26, 22, 22, 22, 22], body: c.map((q) => [{ text: `${q.no}.`, bold: true, alignment: "right", border: [false, false, false, false], margin: [0, 2, 4, 2] }, ...LETTERS.slice(0, q.options.length).map(box)]) },
      // Up to 15 rows per column get roomy boxes; longer papers (up to 60 questions) still fit one page.
      layout: { hLineWidth: () => 1, vLineWidth: (i) => (i === 0 ? 0 : 1), paddingTop: () => (perCol > 15 ? 1 : 3), paddingBottom: () => (perCol > 15 ? 1 : 3) },
    })),
    columnGap: 30,
  });
  out.push({ text: testId ? `Test code: ${testId}` : "", fontSize: 8, color: "#666", margin: [0, 14, 0, 0] });
  return out;
}

export async function buildPdf(doc, mode = "both", measured) {
  // Real heights for the two-column pages (see packColumns); if that fails, the estimates are used.
  if (measured === undefined) {
    try { measured = await measureColumns(doc, mode, {}); } catch { measured = null; }
  }
  // A national-style paper says on its cover how many pages the question paper has: count them in a first run.
  if (doc.header?.national && mode !== "scheme" && mode !== "sheet" && !doc.pages) {
    const counted = {};
    const first = await makeDefinition({ ...doc }, "paper", counted, measured);
    const pdfMake = await pdfmake();
    await new Promise((resolve) => pdfMake.createPdf(first).getBlob(resolve));
    return buildPdf({ ...doc, pages: counted.pages }, mode, measured);
  }
  let definition = await makeDefinition(doc, mode, {}, measured);
  // Paper and marking scheme in one file: find the page the scheme starts on, so each is numbered from 1.
  if (mode === "both" && !doc.schemeStart) {
    try {
      const at = (await layoutTops(definition)).scheme;
      if (at?.page > 1) definition = await makeDefinition({ ...doc, schemeStart: at.page }, mode, {}, measured);
    } catch { /* numbered straight through, as before */ }
  }
  const { header: h } = doc;
  const pdfMake = await pdfmake();
  const name = `${fileBase(h)}${mode === "scheme" ? " Marking Scheme" : mode === "sheet" ? " Answer Sheet" : ""}.pdf`;
  const blob = await new Promise((resolve) => pdfMake.createPdf(definition).getBlob(resolve));
  return { blob, name };
}

// Lays a document out without keeping it, and returns where each marked block starts: { id: y from the top of its page }.
async function layoutTops(definition) {
  const pdfMake = await pdfmake();
  const tops = {};
  const look = (node) => { if (node.id && node.startPosition) tops[node.id] = { y: node.startPosition.top, page: node.startPosition.pageNumber }; return false; };
  await new Promise((resolve) => pdfMake.createPdf({ ...definition, pageBreakBefore: look }).getBlob(resolve));
  return tops;
}
// The real height of each block that goes into two columns, and where each set of columns starts (see packColumns).
async function measureColumns(doc, mode, counted) {
  const collect = [];
  const def = await makeDefinition(doc, mode, counted, { collect });
  if (!collect.length) return null;
  const TALL = 60000;
  const content = collect.flatMap(({ node }, i) => [marker(`m${i}`), node]).concat(marker(`m${collect.length}`));
  const at = await layoutTops({ ...def, pageSize: { width: COL_TEXT_W, height: TALL }, pageMargins: [0, 0, 0, 0], header: undefined, footer: undefined, content: def.fixContent ? def.fixContent(content) : content });
  const y = (i) => (at[`m${i}`] ? (at[`m${i}`].page - 1) * TALL + at[`m${i}`].y : NaN);
  const heights = {};
  collect.forEach(({ key }, i) => { const d = y(i + 1) - y(i); if (d > 0) heights[key] = d; });
  // Where the columns start depends on what comes before them, which can itself be columns: two or three runs settle it.
  let tops = {};
  for (let run = 0; run < 3; run++) {
    const trial = await makeDefinition(doc, mode, counted, { heights, tops });
    const found = await layoutTops(trial);
    const next = {};
    for (const [id, v] of Object.entries(found)) if (id.startsWith("cols")) next[id.slice(4)] = Math.max(0, v.y - 40);
    const same = Object.keys(next).length === Object.keys(tops).length && Object.keys(next).every((k) => Math.abs(next[k] - (tops[k] ?? -99)) < 1);
    tops = next;
    if (same) break;
  }
  return { heights, tops };
}

async function makeDefinition(doc, mode, counted, measured = null) {
  const { header: h, paper, images = {} } = doc;
  const content = [];
  meas = measured ? { ...measured, sets: 0 } : null;
  try {
  if (mode === "sheet") content.push(...answerSheet(h, paper, doc.id));
  else if (mode !== "scheme") {
    if (h.national && !youngGrade(h.grade)) content.push(...nationalBlock(h, paper, doc.pages), ...questionsBlock(paper, images, h), { text: nationalCover(h, paper).last, alignment: "center", bold: true, fontSize: 10, margin: [0, 18, 0, 0] });
    else if (youngGrade(h.grade)) content.push(...youngPaper(h, paper, images));
    else content.push(...headerBlock(h, paper), ...questionsBlock(paper, images, h));
  }
  if (mode !== "paper" && mode !== "sheet") content.push(...schemeBlock(h, paper, mode === "both", images));
  } finally { meas = null; }
  const definition = {
    pageSize: "A4",
    // A paper not paid for yet is shown on a phone as a draft (the hub: paid when it is first printed).
    ...(doc.draft ? { watermark: { text: "DRAFT  ·  NOT PAID", color: "#9aa5a0", opacity: 0.22, bold: true, fontSize: 54, angle: -40 } } : {}),
    pageMargins: [45, 40, 45, 45],
    defaultStyle: { font: "Times", fontSize: 12, lineHeight: 1.15 },
    // The marking scheme is numbered on its own, from 1 (Fredrick, Dec 2026); doc.schemeStart is the page it starts on.
    footer: (page, pages) => (h.national && mode !== "scheme" && mode !== "sheet" && !(doc.schemeStart && page >= doc.schemeStart) ? ((counted.pages = pages), {
      columns: [
        { text: String(page), alignment: "center", fontSize: 9, color: "#444" },
        { text: page < (doc.pages || pages) ? nationalCover(h, paper).turnOver : "", alignment: "right", fontSize: 9, bold: true, width: 90 },
      ],
      margin: [45, 10, 45, 0],
    }) : {
      columns: [
        { text: `${h.learningArea || ""} ${h.grade ? paperWords(h).grade(h.grade) : ""}`, fontSize: 8, color: "#666" },
        { text: doc.schemeStart ? (page >= doc.schemeStart ? paperWords(h).page(page - doc.schemeStart + 1, pages - doc.schemeStart + 1) : paperWords(h).page(page, doc.schemeStart - 1)) : paperWords(h).page(page, pages), alignment: "right", fontSize: 8, color: "#666" },
      ],
      margin: [45, 10, 45, 0],
    }),
    styles: {
      school: { fontSize: 17, bold: true, alignment: "center", margin: [0, 0, 0, 3] },
      title: { fontSize: 12.5, bold: true, alignment: "center", margin: [0, 0, 0, 2] },
      subject: { fontSize: 12.5, bold: true, alignment: "center", decoration: "underline", margin: [0, 0, 0, 2] },
      section: { fontSize: 12, bold: true, margin: [0, 10, 0, 4], decoration: "underline" },
    },
    content,
  };
  const all = JSON.stringify([h, paper]);
  if (hasArabic(all) || hasChinese(all)) {
    const { loadArabicFont, fixArabic } = await import("./arabicText");
    if (hasArabic(all)) await loadArabicFont();
    definition.content = fixArabic(content);
    definition.fixContent = fixArabic;
  }
  return definition;
}
