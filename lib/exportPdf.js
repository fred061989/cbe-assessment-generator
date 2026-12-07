// Builds the question paper and/or marking scheme as a PDF in the browser (pdfmake).
import { LETTERS, PART_LABELS, answerLines, defaultInstructions, isWorking, workingLines, fileBase, marksLabel, numbered, totalMarks } from "./paper";
import { gradeName } from "./grades.js";
import { levelsFor, rangeText } from "./rubric.js";

// Quick check, so the Arabic/Chinese helper only loads for papers that need it.
const hasArabic = (s) => /[\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(s);
const hasChinese = (s) => /[\u3400-\u4DBF\u4E00-\u9FFF]/.test(s);

async function pdfmake() {
  const pdfMake = (await import("pdfmake/build/pdfmake")).default;
  const vfs = (await import("pdfmake/build/vfs_fonts")).default;
  if (pdfMake.addVirtualFileSystem) pdfMake.addVirtualFileSystem(vfs);
  else pdfMake.vfs = vfs;
  return pdfMake;
}

const LINE = "_".repeat(95);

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

// Teacher's box on the cover page: the score, and the performance level to circle.
function rubricBlock(grade, total) {
  const levels = levelsFor(grade);
  const c = (text, opts = {}) => ({ text, alignment: "center", fontSize: 9, ...opts });
  return [
    {
      columns: [
        { text: "FOR THE TEACHER", bold: true, width: "auto" },
        { text: [{ text: "Score: ", bold: true }, "________ / " + total], alignment: "center" },
        { text: [{ text: "Percentage: ", bold: true }, "________ %"], alignment: "right" },
      ],
      columnGap: 10, margin: [0, 2, 0, 4],
    },
    {
      table: {
        widths: [52, ...levels.map(() => "*")],
        body: [
          [c("Level", { bold: true, alignment: "left" }), ...levels.map((l) => c(l.code, { bold: true }))],
          [c("Score %", { bold: true, alignment: "left" }), ...levels.map((l) => c(rangeText(l)))],
          [c("Points", { bold: true, alignment: "left" }), ...levels.map((l) => c(String(l.points)))],
        ],
      },
      margin: [0, 0, 0, 3],
    },
    { text: "Circle the learner's level. EE: Exceeding, ME: Meeting, AE: Approaching, BE: Below Expectations.", fontSize: 8.5, italics: true, margin: [0, 0, 0, 10] },
  ];
}

function headerBlock(h, paper) {
  const total = totalMarks(paper);
  const sections = numbered(paper);
  const exam = [h.examTitle, [h.term, h.year].filter(Boolean).join(" ")].filter(Boolean).join(" — ").toUpperCase();
  const content = [
    { text: (h.school || "SCHOOL NAME").toUpperCase(), style: "school" },
    exam ? { text: exam, style: "title" } : null,
    { text: `${(h.learningArea || "").toUpperCase()}${h.grade ? ` — ${gradeName(h.grade).toUpperCase()}` : ""}`, style: "subject" },
    {
      columns: [
        { text: [{ text: "TIME: ", bold: true }, h.time || ""] },
        { text: [{ text: "TOTAL MARKS: ", bold: true }, String(total)], alignment: "right" },
      ],
      margin: [0, 4, 0, 3],
    },
    { canvas: [{ type: "line", x1: 0, y1: 0, x2: 505, y2: 0, lineWidth: 1.5 }], margin: [0, 0, 0, 10] },
  ].filter(Boolean);

  // Candidate details: name on its own line, the rest side by side, as on Kenyan papers.
  const field = blankField;
  if (h.showName !== false) content.push({ ...field("NAME:"), margin: [0, 0, 0, 10] });
  const row = [];
  if (h.showAdm !== false) row.push(field("ADM NO:"));
  if (h.showClass !== false) row.push(field("CLASS:"));
  if (h.showDate) row.push(field("DATE:"));
  if (row.length) content.push({ columns: row, columnGap: 18, margin: [0, 0, 0, 12] });

  content.push({ text: "INSTRUCTIONS TO LEARNERS", bold: true, margin: [0, 2, 0, 3] });
  content.push({ ol: defaultInstructions(h, paper), margin: [10, 0, 0, 10], fontSize: 10 });
  if (h.showRubric !== false) content.push(...rubricBlock(h.grade, total));

  if (sections.length > 1) {
    content.push({ text: "For Examiner's Use Only", bold: true, alignment: "center", margin: [0, 4, 0, 4] });
    content.push({
      table: {
        widths: ["*", 90, 90],
        body: [
          [{ text: "Section", bold: true }, { text: "Maximum score", bold: true, alignment: "center" }, { text: "Learner's score", bold: true, alignment: "center" }],
          ...sections.map((s) => [s.name || "Paper", { text: String(s.total), alignment: "center" }, ""]),
          [{ text: "TOTAL", bold: true }, { text: String(total), bold: true, alignment: "center" }, ""],
        ],
      },
      margin: [80, 0, 80, 10],
    });
  }
  return content;
}

// Figure sizing: drawn diagrams are ~420px wide; show them at a readable print size.
function figImg(img, max = 330, indent = 24) {
  if (!img) return null;
  const width = Math.min(max, img.width * 0.75);
  return { image: img.dataUrl, width, margin: [indent, 6, 0, 6] };
}

function questionsBlock(paper, images = {}) {
  const out = [];
  for (const s of numbered(paper)) {
    if (s.name) {
      out.push({ text: `${s.name}${s.title ? ` — ${s.title.toUpperCase()}` : ""} (${s.total} marks)`, style: "section" });
    }
    if (s.instructions) out.push({ text: s.instructions, italics: true, margin: [0, 0, 0, 6] });
    for (const q of s.questions) {
      if (q.type === "mcq") {
        const short = q.options.every((o) => (o || "").length <= 32);
        const opts = q.options.map((o, i) => ({ text: `${LETTERS[i]}.  ${o}` }));
        out.push({
          unbreakable: true,
          margin: [0, 0, 0, 8],
          stack: [
            { columns: [{ width: 22, text: `${q.no}.`, bold: true }, { text: q.stem }], columnGap: 2 },
            figImg(images[`q${q.no}`]) || { text: "" },
            short
              ? { columns: [{ stack: [opts[0], opts[2]] }, { stack: [opts[1], opts[3]] }], margin: [24, 3, 0, 0] }
              : { stack: opts, margin: [24, 3, 0, 0] },
          ],
        });
      } else {
        out.push({ columns: [{ width: 22, text: `${q.no}.`, bold: true }, { text: q.stem || "" }], columnGap: 2, margin: [0, 4, 0, 4] });
        const f = figImg(images[`q${q.no}`]);
        if (f) out.push(f);
        q.parts.forEach((p, i) => {
          out.push({
            margin: [24, 2, 0, 2],
            columns: [{ width: 20, text: `(${PART_LABELS[i]})` }, { text: p.text }, { width: 58, text: marksLabel(p.marks), alignment: "right" }],
          });
          const space = images[`q${q.no}.${i}`];
          if (space) out.push({ image: space.dataUrl, width: 460, margin: [44, 4, 0, 8] });
          else if (isWorking(p.answerSpace)) out.push({ text: " ", margin: [44, 0, 0, workingLines(p.marks) * 16] }); // blank space for working
          else out.push({ stack: Array.from({ length: answerLines(p.marks) }, () => ({ text: LINE, color: "#888", margin: [44, 3, 0, 0], fontSize: 9 })), margin: [0, 0, 0, 6] });
        });
      }
    }
  }
  return out;
}

function schemeBlock(h, paper, pageBreak, images = {}) {
  const out = [
    { text: (h.school || "").toUpperCase(), style: "school", pageBreak: pageBreak ? "before" : undefined },
    { text: `MARKING SCHEME — ${(h.learningArea || "").toUpperCase()}${h.grade ? ` ${gradeName(h.grade).toUpperCase()}` : ""}`, style: "title" },
    { text: [h.examTitle, h.term, h.year].filter(Boolean).join(" "), alignment: "center", margin: [0, 0, 0, 10] },
  ];
  for (const s of numbered(paper)) {
    if (s.name) out.push({ text: `${s.name}${s.title ? ` — ${s.title}` : ""} (${s.total} marks)`, style: "section" });
    const mcqs = s.questions.filter((q) => q.type === "mcq");
    if (mcqs.length) {
      const rows = [];
      for (let i = 0; i < mcqs.length; i += 5) {
        const chunk = mcqs.slice(i, i + 5);
        rows.push(Array.from({ length: 5 }, (_, j) => (chunk[j] ? { text: [{ text: `${chunk[j].no}. `, bold: true }, chunk[j].answer] } : "")));
      }
      out.push({ table: { widths: ["*", "*", "*", "*", "*"], body: rows }, margin: [0, 0, 0, 8] });
      out.push({ text: "Explanations", bold: true, margin: [0, 2, 0, 2] });
      out.push({
        stack: mcqs.map((q) => ({ text: [{ text: `${q.no}. ${q.answer} — `, bold: true }, q.explanation || "", { text: `  [${q.meta?.subStrand || ""}${q.meta?.bloom ? ` · ${q.meta.bloom}` : ""}]`, color: "#666", fontSize: 8 }], margin: [0, 1, 0, 1], fontSize: 9.5 })),
        margin: [0, 0, 0, 8],
      });
    }
    for (const q of s.questions.filter((x) => x.type !== "mcq")) {
      out.push({ text: `Question ${q.no} (${q.marks} marks)`, bold: true, margin: [0, 6, 0, 2] });
      q.parts.forEach((p, i) => {
        out.push({ columns: [{ width: 22, text: `(${PART_LABELS[i]})` }, { text: p.answer }, { width: 50, text: marksLabel(p.marks), alignment: "right" }], margin: [10, 1, 0, 3], fontSize: 10 });
        const model = figImg(images[`q${q.no}.${i}s`], 240, 32);
        if (model) out.push(model);
      });
    }
  }
  return out;
}

export async function buildPdf(doc, mode = "both") {
  const { header: h, paper, images = {} } = doc;
  const content = [];
  if (mode !== "scheme") content.push(...headerBlock(h, paper), ...questionsBlock(paper, images));
  if (mode !== "paper") content.push(...schemeBlock(h, paper, mode === "both", images));
  const definition = {
    pageSize: "A4",
    pageMargins: [45, 40, 45, 45],
    defaultStyle: { fontSize: 11, lineHeight: 1.15 },
    footer: (page, pages) => ({
      columns: [
        { text: `${h.learningArea || ""} ${h.grade ? gradeName(h.grade) : ""}`, fontSize: 8, color: "#666" },
        { text: `Page ${page} of ${pages}`, alignment: "right", fontSize: 8, color: "#666" },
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
  }
  const pdfMake = await pdfmake();
  const name = `${fileBase(h)}${mode === "scheme" ? " Marking Scheme" : ""}.pdf`;
  const blob = await new Promise((resolve) => pdfMake.createPdf(definition).getBlob(resolve));
  return { blob, name };
}
