// Builds an editable Word (.docx) version of the paper and/or marking scheme in the browser.
import { LETTERS, PART_LABELS, answerLines, defaultInstructions, isWorking, workingLines, fileBase, marksLabel, numbered, totalMarks } from "./paper";
import { gradeName } from "./grades.js";
import { levelsFor, rangeText } from "./rubric.js";

// True when a line's first letter is Arabic (it reads right to left).
const isRtl = (l) => /[\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test((String(l).match(/[A-Za-z\u00C0-\u024F\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/) || [""])[0]);

export async function buildDocx(doc, mode = "both") {
  const d = await import("docx");
  const { Document, Packer, Paragraph, TextRun, AlignmentType, Table, TableRow, TableCell, WidthType, TabStopType, PageBreak, ImageRun } = d;
  const { header: h, paper, images = {} } = doc;
  const bytes = (dataUrl) => Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
  // Picture paragraph; width in pixels at 96 dpi (page text width is about 640px).
  const pic = (img, maxW = 330, indent = 360) => {
    if (!img) return null;
    const w = Math.min(maxW, img.width * 0.75 * 1.33);
    return new Paragraph({
      indent: { left: indent },
      spacing: { before: 80, after: 80 },
      children: [new ImageRun({ type: "png", data: bytes(img.dataUrl), transformation: { width: Math.round(w), height: Math.round((w * img.height) / img.width) } })],
    });
  };
  const push = (x) => x && children.push(x);
  const total = totalMarks(paper);
  const sections = numbered(paper);

  const p = (text, opts = {}) =>
    new Paragraph({
      alignment: opts.align,
      spacing: { after: opts.after ?? 80, before: opts.before ?? 0 },
      indent: opts.indent ? { left: opts.indent } : undefined,
      tabStops: opts.tabs,
      children: (Array.isArray(text) ? text : [text]).map((t) =>
        typeof t === "string" ? new TextRun({ text: t, bold: opts.bold, italics: opts.italics, size: opts.size }) : t
      ),
    });
  const bold = (t) => new TextRun({ text: t, bold: true });
  // A question stem: the number and first line, then one paragraph per line (keeps passages and poems). Lines that start in
  // Arabic are right-to-left paragraphs, so Word puts them on the right with punctuation in place.
  const stem = (no, t, opts) => {
    const [first, ...rest] = String(t || "").split("\n");
    return [
      p([bold(`${no}. `), new TextRun({ text: first, rightToLeft: isRtl(first) })], { ...opts, after: rest.length ? 0 : opts.after }),
      ...rest.map((l, i) =>
        isRtl(l)
          ? new Paragraph({ bidirectional: true, spacing: { after: i === rest.length - 1 ? opts.after ?? 80 : 0 }, children: [new TextRun({ text: l, rightToLeft: true, size: 26 })] })
          : p(l, { after: i === rest.length - 1 ? opts.after ?? 80 : 0 })
      ),
    ];
  };
  const RIGHT = [{ type: TabStopType.RIGHT, position: 9000 }];
  const cell = (text, b) => new TableCell({ children: [p(b ? [bold(text)] : text, { after: 40 })], width: { size: 3000, type: WidthType.DXA } });

  const children = [];

  if (mode !== "scheme") {
    children.push(p([bold((h.school || "SCHOOL NAME").toUpperCase())], { align: AlignmentType.CENTER, size: 30 }));
    children.push(p([bold([h.examTitle, [h.term, h.year].filter(Boolean).join(" ")].filter(Boolean).join(" — ").toUpperCase())], { align: AlignmentType.CENTER }));
    children.push(p([bold(`${(h.learningArea || "").toUpperCase()}${h.grade ? ` — ${gradeName(h.grade).toUpperCase()}` : ""}`)], { align: AlignmentType.CENTER }));
    children.push(p([bold("Time: "), new TextRun(h.time || ""), new TextRun({ text: "\t" }), bold("Total marks: "), new TextRun(String(total))], { tabs: RIGHT, before: 120, after: 160 }));
    if (h.showName !== false) children.push(p([bold("Name: "), new TextRun("_".repeat(60))], { after: 140 }));
    const row = [];
    if (h.showAdm !== false) row.push(bold("Admission No: "), new TextRun("_".repeat(18) + "   "));
    if (h.showClass !== false) row.push(bold("Class/Stream: "), new TextRun("_".repeat(18) + "   "));
    if (h.showDate) row.push(bold("Date: "), new TextRun("_".repeat(14)));
    if (row.length) children.push(p(row, { after: 200 }));
    children.push(p([bold("INSTRUCTIONS TO LEARNERS")]));
    defaultInstructions(h, paper).forEach((t, i) => children.push(p(`${i + 1}. ${t}`, { indent: 360, after: 40 })));
    if (h.showRubric !== false) {
      // Teacher's box: the score, and the performance level to circle.
      const levels = levelsFor(h.grade);
      const w = Math.floor(7600 / levels.length);
      const rc = (text, b) => new TableCell({ children: [p(b ? [bold(text)] : text, { align: AlignmentType.CENTER, after: 20 })], width: { size: w, type: WidthType.DXA } });
      const lc = (text) => new TableCell({ children: [p([bold(text)], { after: 20 })], width: { size: 1400, type: WidthType.DXA } });
      children.push(p([bold("FOR THE TEACHER      "), bold("Score: "), new TextRun("________ / " + total + "      "), bold("Percentage: "), new TextRun("________ %")], { before: 200, after: 80 }));
      children.push(new Table({
        width: { size: 9000, type: WidthType.DXA },
        rows: [
          new TableRow({ children: [lc("Level"), ...levels.map((l) => rc(l.code, true))] }),
          new TableRow({ children: [lc("Score %"), ...levels.map((l) => rc(rangeText(l)))] }),
          new TableRow({ children: [lc("Points"), ...levels.map((l) => rc(String(l.points)))] }),
        ],
      }));
      children.push(p([new TextRun({ text: "Circle the learner's level. EE: Exceeding, ME: Meeting, AE: Approaching, BE: Below Expectations.", italics: true, size: 18 })], { before: 60, after: 120 }));
    }

    if (sections.length > 1) {
      children.push(p([bold("For Examiner's Use Only")], { align: AlignmentType.CENTER, before: 200 }));
      children.push(new Table({
        width: { size: 9000, type: WidthType.DXA },
        rows: [
          new TableRow({ children: [cell("Section", true), cell("Maximum score", true), cell("Learner's score", true)] }),
          ...sections.map((s) => new TableRow({ children: [cell(s.name || "Paper"), cell(String(s.total)), cell("")] })),
          new TableRow({ children: [cell("TOTAL", true), cell(String(total), true), cell("")] }),
        ],
      }));
    }

    for (const s of sections) {
      if (s.name) children.push(p([new TextRun({ text: `${s.name}${s.title ? ` — ${s.title.toUpperCase()}` : ""} (${s.total} marks)`, bold: true, underline: {} })], { before: 280 }));
      if (s.instructions) children.push(p(s.instructions, { italics: true }));
      for (const q of s.questions) {
        if (q.type === "mcq") {
          children.push(...stem(q.no, q.stem, { before: 120, after: 40 }));
          push(pic(images[`q${q.no}`], 440));
          q.options.forEach((o, i) => children.push(p(`${LETTERS[i]}.  ${o}`, { indent: 480, after: 20 })));
        } else {
          children.push(...stem(q.no, q.stem, { before: 160 }));
          push(pic(images[`q${q.no}`], 440));
          q.parts.forEach((pt, i) => {
            children.push(p([new TextRun(`(${PART_LABELS[i]})  ${pt.text}`), new TextRun("\t" + marksLabel(pt.marks))], { indent: 360, tabs: RIGHT, after: 40 }));
            const space = images[`q${q.no}.${i}`];
            if (space) push(pic(space, 560, 720));
            else if (isWorking(pt.answerSpace)) children.push(p("", { indent: 720, after: workingLines(pt.marks) * 300 })); // blank space for working
            else for (let k = 0; k < answerLines(pt.marks); k++) children.push(p("_".repeat(80), { indent: 720, after: 60 }));
          });
        }
      }
    }
  }

  if (mode !== "paper") {
    if (mode === "both") children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(p([bold((h.school || "").toUpperCase())], { align: AlignmentType.CENTER }));
    children.push(p([bold(`MARKING SCHEME — ${(h.learningArea || "").toUpperCase()}${h.grade ? ` ${gradeName(h.grade).toUpperCase()}` : ""}`)], { align: AlignmentType.CENTER }));
    children.push(p([h.examTitle, h.term, h.year].filter(Boolean).join(" "), { align: AlignmentType.CENTER, after: 200 }));
    for (const s of sections) {
      if (s.name) children.push(p([bold(`${s.name}${s.title ? ` — ${s.title}` : ""} (${s.total} marks)`)], { before: 200 }));
      for (const q of s.questions) {
        if (q.type === "mcq") {
          children.push(p([bold(`${q.no}. ${q.answer}`), new TextRun(q.explanation ? ` — ${q.explanation}` : "")], { after: 40 }));
        } else {
          children.push(p([bold(`Question ${q.no} (${q.marks} marks)`)], { before: 120 }));
          q.parts.forEach((pt, i) => {
            children.push(p([new TextRun(`(${PART_LABELS[i]})  ${pt.answer}`), new TextRun("\t" + marksLabel(pt.marks))], { indent: 360, tabs: RIGHT, after: 60 }));
            push(pic(images[`q${q.no}.${i}s`], 300, 720));
          });
        }
      }
    }
  }

  const file = new Document({
    styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
    sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } }, children }],
  });
  const blob = await Packer.toBlob(file);
  return { blob, name: `${fileBase(h)}${mode === "scheme" ? " Marking Scheme" : ""}.docx` };
}
