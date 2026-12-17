// Builds an editable Word (.docx) version of the paper and/or marking scheme in the browser.
import { LETTERS, PART_LABELS, partLabel, noSpace, isTable, wordBox, answerLines, blankParts, dialogueRows, optionLayout, paragraphs, defaultInstructions, mcqWorkingSpace, twoColumnMcq, nationalCover, isWorking, workingLines, fileBase, marksLabel, numbered, totalMarks, paperWords, sectionHead, powerRuns } from "./paper";
import { gradeName } from "./grades.js";
import { levelKey } from "./rubric.js";
import { pictureKey } from "./pictures.js";

// True when a line's first letter is Arabic (it reads right to left).
const isRtl = (l) => /[\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test((String(l).match(/[A-Za-z\u00C0-\u024F\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/) || [""])[0]);

export async function buildDocx(doc, mode = "both") {
  const d = await import("docx");
  const { Document, Packer, Paragraph, TextRun, AlignmentType, Table, TableRow, TableCell, WidthType, TabStopType, PageBreak, ImageRun, PageNumber, SectionType, Footer } = d;
  const { header: h, paper, images = {} } = doc;
  const bytes = (dataUrl) => Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
  // Picture paragraph; width in pixels at 96 dpi (page text width is about 640px).
  const pic = (img, maxW = 330, indent = 360, keepNext = false) => {
    if (!img) return null;
    const w = Math.min(maxW, img.width * 0.75 * 1.33);
    return new Paragraph({
      indent: { left: indent },
      keepNext,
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
      indent: opts.indent || opts.hanging ? { left: opts.indent, hanging: opts.hanging } : undefined,
      keepNext: opts.keepNext,
      tabStops: opts.tabs,
      children: (Array.isArray(text) ? text : [text]).flatMap((t) =>
        typeof t === "string" ? powerRuns(t).map((r) => new TextRun({ text: r.text, superScript: r.sup, bold: opts.bold, italics: opts.italics, size: opts.size })) : [t]
      ),
    });
  const bold = (t) => new TextRun({ text: t, bold: true });
  // Words that may hold maths: powers (x^2 → x²) and minus signs (−5), as on the PDF and the screen.
  const mt = (t, o = {}) => powerRuns(String(t ?? "")).map((r, i) => new TextRun({ ...o, text: r.text, superScript: r.sup, ...(i > 0 ? { break: undefined } : {}) }));
  // Writing lines: a table of ruled rows that runs from the indent to the right margin, so no line spills over.
  const ruled = (n, w = 9186, ind = 720) => {
    const line = { style: d.BorderStyle.SINGLE, size: 4, color: "888888" };
    return new Table({
      indent: { size: ind, type: WidthType.DXA }, width: { size: w, type: WidthType.DXA }, columnWidths: [w],
      borders: { top: none, bottom: line, left: none, right: none, insideHorizontal: line, insideVertical: none },
      rows: Array.from({ length: n }, () => new TableRow({ height: { value: 400, rule: d.HeightRule.EXACT }, children: [new TableCell({ width: { size: w, type: WidthType.DXA }, children: [p("", { after: 0 })] })] })),
    });
  };
  const SP = "\u00a0".repeat(9);
  const none = { style: d.BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const NOB = { top: none, bottom: none, left: none, right: none };
  // A question stem: the number and first line, then one paragraph per line (keeps passages and poems). Lines that start in
  // Arabic are right-to-left paragraphs, so Word puts them on the right with punctuation in place.
  const stem = (no, t, opts) => {
    const [first, ...rest] = String(t || "").split("\n");
    return [
      p([bold(`${no}.`), ...(isRtl(first) ? [new TextRun({ text: `\t${first}`, rightToLeft: true })] : [`\t${first}`])], { ...opts, indent: 480, hanging: 480, keepNext: opts.keepNext ?? true, after: rest.length ? 0 : opts.after }),
      ...rest.map((l, i) =>
        isRtl(l)
          ? new Paragraph({ bidirectional: true, spacing: { after: i === rest.length - 1 ? opts.after ?? 80 : 0 }, children: [new TextRun({ text: l, rightToLeft: true, size: 26 })] })
          : p(l, { indent: 480, keepNext: opts.keepNext ?? true, after: i === rest.length - 1 ? opts.after ?? 80 : 0 })
      ),
    ];
  };
  const RIGHT = [{ type: TabStopType.RIGHT, position: 9900 }];
  const cell = (text, b) => new TableCell({ children: [p(b ? [bold(text)] : text, { after: 40 })], width: { size: 3000, type: WidthType.DXA } });

  // Word sections: national-style multiple-choice sections flow in two columns with a line between them.
  let children = [];
  const segs = [{ cols: 1, children }];
  const newSeg = (cols, type) => { children = []; segs.push({ cols, type, children }); };

  if (mode !== "scheme" && h.national) {
    // National-style cover for a full junior school paper (see nationalCover in lib/paper.js).
    const c = nationalCover(h, paper);
    const bc = (text, b, w) => new TableCell({ children: [p(b ? [bold(text)] : text, { after: 40 })], width: { size: w, type: WidthType.DXA } });
    if (c.box) children.push(new Table({
      width: { size: 9900, type: WidthType.DXA }, columnWidths: [2750, 2200, 2750, 2200],
      rows: c.boxRows.map(([a, b]) => new TableRow({ children: [bc(a, true, 2750), bc(a === "School Name" || a === "Jina la Shule" ? c.school : "", false, 2200), bc(b, true, 2750), bc("", false, 2200)] })),
    }));
    if (c.school) children.push(p([bold(c.school)], { align: AlignmentType.CENTER, size: 30, before: 240 }));
    if (c.exam) children.push(p([bold(c.exam)], { align: AlignmentType.CENTER, before: c.school ? 0 : 300, after: 200 }));
    children.push(p([new TextRun({ text: [c.code, c.grade.toUpperCase()].filter(Boolean).join("  ·  "), bold: true, size: 28 })], { after: 20 }));
    children.push(p([bold(c.subject)], { after: 20 }));
    if (c.paperLine) children.push(p([bold(c.paperLine)], { after: 20 }));
    children.push(p([bold(c.time)], { after: 200 }));
    children.push(p([bold(c.instrTitle)]));
    c.instructions.forEach((t, i) => children.push(p(`${i + 1}. ${t}`, { indent: 360, after: 40 })));
    if (c.tasks.length) {
      const total = c.tasks.reduce((t, x) => t + x.max, 0);
      children.push(p([bold(c.officialTitle)], { align: AlignmentType.CENTER, before: 200 }));
      children.push(new Table({
        width: { size: 9000, type: WidthType.DXA },
        rows: [
          new TableRow({ children: [bc(c.head.task, true, 3000), bc(c.head.qs, true, 2600), bc(c.head.max, true, 1600), bc(c.head.score, true, 1800)] }),
          ...c.tasks.map((t, i) => new TableRow({ children: [bc(`${c.head.task} ${i + 1}${t.strand ? ` – ${t.strand}` : ""}`, false, 3000), bc(t.nos.join(", "), false, 2600), bc(String(t.max), false, 1600), bc("", false, 1800)] })),
          new TableRow({ children: [bc(c.head.total, true, 3000), bc("", false, 2600), bc(String(total), true, 1600), bc("", false, 1800)] }),
        ],
      }));
    }
    if (c.bands) {
      children.push(p([bold(c.bands.title)], { align: AlignmentType.CENTER, before: 200 }));
      children.push(new Table({
        width: { size: 9000, type: WidthType.DXA },
        rows: [
          new TableRow({ children: c.bands.rows.map((r) => bc(`${r.name} (${r.short})`, true, 2250)) }),
          new TableRow({ children: c.bands.rows.map((r) => bc(r.range, false, 2250)) }),
        ],
      }));
    }
    // Word counts the pages itself; with the marking scheme added the count would include it, so only a paper-only file says the number.
    if (mode === "paper") children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240 }, children: [new TextRun({ children: [c.sw ? "Kijitabu hiki kina kurasa " : "This paper consists of ", PageNumber.TOTAL_PAGES, c.sw ? " zilizopigwa chapa." : " printed pages."] })] }));
    children.push(p([new TextRun({ text: c.check, italics: true, size: 18 })], { align: AlignmentType.CENTER, before: mode === "paper" ? 40 : 240 }));
    children.push(new Paragraph({ children: [new PageBreak()] }));
  }

  const w = paperWords(h);
  if (mode !== "scheme") {
    if (!h.national) {
    children.push(p([bold((h.school || "SCHOOL NAME").toUpperCase())], { align: AlignmentType.CENTER, size: 30 }));
    children.push(p([bold([h.examTitle, [h.term, h.year].filter(Boolean).join(" ")].filter(Boolean).join(" — ").toUpperCase())], { align: AlignmentType.CENTER }));
    children.push(p([bold(`${(h.learningArea || "").toUpperCase()}${h.grade ? ` — ${w.grade(h.grade).toUpperCase()}` : ""}`)], { align: AlignmentType.CENTER }));
    children.push(p([bold(w.time), new TextRun(h.time || ""), new TextRun({ text: "\t" }), bold(w.totalMarks), new TextRun(String(total))], { tabs: RIGHT, before: 120, after: 160 }));
    if (h.showName !== false) children.push(p([bold(w.name + " "), new TextRun("_".repeat(60))], { after: 140 }));
    const row = [];
    if (h.showAdm !== false) row.push(bold(w.adm + " "), new TextRun("_".repeat(18) + "   "));
    if (h.showClass !== false) row.push(bold(w.cls + " "), new TextRun("_".repeat(18) + "   "));
    if (h.showDate) row.push(bold(w.date + " "), new TextRun("_".repeat(14)));
    if (row.length) children.push(p(row, { after: 200 }));
    children.push(p([bold(w.instr)]));
    defaultInstructions(h, paper).forEach((t, i) => children.push(p(`${i + 1}. ${t}`, { indent: 360, after: 40 })));
    // "For Examiner's Use Only": marks per section, and a column for the performance level (rubric).
    const lv = h.showRubric !== false;
    const ec = (text, b) => new TableCell({ children: [p(b ? [bold(text)] : text, { after: 40 })], width: { size: lv ? 2250 : 3000, type: WidthType.DXA } });
    children.push(p([bold(w.examiner)], { align: AlignmentType.CENTER, before: 200 }));
    children.push(new Table({
      width: { size: 9000, type: WidthType.DXA },
      rows: [
        new TableRow({ children: [ec(w.section, true), ec(w.max, true), ec(w.score, true), ...(lv ? [ec(w.level, true)] : [])] }),
        ...sections.map((s) => new TableRow({ children: [ec(s.name ? w.sectionName(s.name) : w.paper), ec(String(s.total)), ec(""), ...(lv ? [ec("")] : [])] })),
        new TableRow({ children: [ec(w.total, true), ec(String(total), true), ec(""), ...(lv ? [ec("")] : [])] }),
      ],
    }));
    if (lv) children.push(p([new TextRun({ text: w.levels + w.key(levelKey(h.grade)), italics: true, size: 18 })], { align: AlignmentType.CENTER, before: 60, after: 120 }));
    }

    let inColumns = false;
    for (const s of sections) {
      if (inColumns) { newSeg(1, SectionType.NEXT_PAGE); inColumns = false; }
      if (s.name) children.push(p([new TextRun({ text: sectionHead(s, h), bold: true, underline: {} })], { before: 280 }));
      if (s.instructions) children.push(p(w.sectionText(s.instructions), { italics: true }));
      // Two columns with a line down the middle; a reading passage and its questions go full width.
      const cols = twoColumnMcq(h) && !mcqWorkingSpace(h) && s.questions.length && s.questions.every((q) => q.type === "mcq");
      for (const q of s.questions) {
        if (cols && !q.passageId && !inColumns) { newSeg(2, SectionType.CONTINUOUS); inColumns = true; }
        if (cols && q.passageId && inColumns) { newSeg(1, SectionType.CONTINUOUS); inColumns = false; }
        if (q.or) children.push(p(w.or, { bold: true, align: AlignmentType.CENTER, before: 80, after: 120 }));
        if (q.lead) {
          // The shared passage, poem, conversation or cloze text, once, before its questions, without a frame, as on the
          // national papers: the line in italics with the numbers in bold, paragraphs justified with the first line indented.
          children.push(p(String(q.lead.intro).split(/(\d+)/).map((x, i) => new TextRun({ text: x, italics: true, bold: i % 2 === 1 })), { before: 200, after: 60 }));
          if (q.lead.title) children.push(p([bold(q.lead.title)], { align: AlignmentType.CENTER, after: 80 }));
          const runs = (t) => blankParts(t).map((x) => (x.blank ? new TextRun({ text: `${SP}${x.blank}${SP}`, underline: {} }) : new TextRun(x.text)));
          if (q.lead.kind === "dialogue") {
            children.push(new Table({
              width: { size: 9000, type: WidthType.DXA },
              borders: d.TableBorders?.NONE,
              rows: dialogueRows(q.lead.text).map((r) => new TableRow({ children: [
                new TableCell({ width: { size: 1500, type: WidthType.DXA }, borders: NOB, children: [p(r.who ? [bold(`${r.who}:`)] : "", { after: 20 })] }),
                new TableCell({ width: { size: 7500, type: WidthType.DXA }, borders: NOB, children: [p(runs(r.says), { after: 20 })] }),
              ] })),
            }));
            children.push(p("", { after: 60 }));
          } else if (q.lead.kind === "poem") {
            String(q.lead.text).split("\n").forEach((l) => children.push(p(l, { after: 0, indent: 480 })));
            children.push(p("", { after: 60 }));
          } else {
            paragraphs(q.lead.text).forEach((t, i, all) => children.push(isRtl(t)
              ? new Paragraph({ bidirectional: true, spacing: { after: 40 }, children: [new TextRun({ text: t, rightToLeft: true, size: 26 })] })
              : new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { firstLine: 480 }, spacing: { after: i === all.length - 1 ? 140 : 40, line: 300 }, children: runs(t) })));
          }
        }
        if (q.type === "mcq" && mcqWorkingSpace(h)) {
          // National-style Maths: a line down the middle, the question on the left and working space on the right.
          const left = [...stem(q.no, q.stem, { before: 60, after: 40, keepNext: false }), pic(images[`q${q.no}`], 270), ...q.options.map((o, i) => p(`${LETTERS[i]}.  ${o}`, { indent: 480, after: 20 }))].filter(Boolean);
          const none = { style: d.BorderStyle.NONE, size: 0, color: "FFFFFF" };
          children.push(new Table({
            width: { size: 9000, type: WidthType.DXA },
            columnWidths: [4500, 4500],
            rows: [new TableRow({ cantSplit: true, children: [
              new TableCell({ width: { size: 4500, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: { style: d.BorderStyle.SINGLE, size: 6, color: "000000" } }, children: [...left, p("", { after: 1100 })] }),
              new TableCell({ width: { size: 4500, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, margins: { left: 200 }, children: [p([bold("Working Space")], { before: 60 })] }),
            ] })],
          }));
        } else if (q.type === "mcq" && optionLayout(q) === "row") {
          // A cloze blank: the four answers on one line, the letters in bold.
          children.push(p([bold(`${q.no}.`), ...q.options.flatMap((o, i) => [new TextRun("\t"), bold(`${LETTERS[i]}. `), ...mt(o)])],
            { before: 60, after: 40, tabs: [480, 2600, 4720, 6840].map((position) => ({ type: TabStopType.LEFT, position })) }));
        } else if (q.type === "mcq" && optionLayout(q) === "list") {
          // A blank in a conversation: the answers one under another, the first on the number's line.
          q.options.forEach((o, i) => children.push(p([i ? new TextRun("") : bold(`${q.no}.`), new TextRun(`\t${LETTERS[i]}.\t`), ...mt(o)],
            { before: i ? 0 : 120, after: i === q.options.length - 1 ? 80 : 10, tabs: [480, 960].map((position) => ({ type: TabStopType.LEFT, position })) })));
        } else if (q.type === "mcq") {
          children.push(...stem(q.no, q.stem, { before: 120, after: 40 }));
          push(pic(images[`q${q.no}`], inColumns ? 280 : 440, 360, true)); // two columns: the picture fits its column
          q.options.forEach((o, i) => children.push(p(`${LETTERS[i]}.  ${o}`, { indent: 480, after: 20, keepNext: i < q.options.length - 1 })));
        } else {
          const wb = wordBox(q.stem);
          children.push(...stem(q.no, wb.text, { before: 160 }));
          if (wb.words) children.push(new Table({ indent: { size: 360, type: WidthType.DXA }, rows: [new TableRow({ children: [new TableCell({ children: [p(wb.words.join("      "), { after: 40 })] })] })] }));
          push(pic(images[`q${q.no}`], 440, 360, true));
          q.parts.forEach((pt, i) => {
            // One table row per part: label, words and marks across the top, the answer space under the words.
            // The row cannot split, so a part is never on one page and its space on the next.
            const ptLines = String(pt.text || "").split("\n");
            const nob = (w, kids) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: NOB, children: kids });
            const room = [];
            let tall = 0; // rough height of the space in twips
            const space = images[`q${q.no}.${i}`];
            if (space) { room.push(pic(space, 500, 0)); tall = (500 * 15 * space.height) / space.width; }
            else if (noSpace(pt.answerSpace)) room.push(p("", { after: 60 }));
            else if (isTable(pt.answerSpace)) {
              const cell = (t, b) => new TableCell({ children: [p(b ? [new TextRun({ text: t, bold: true })] : t, { after: 120 })] });
              room.push(new Table({ width: { size: 7500, type: WidthType.DXA }, rows: [new TableRow({ children: pt.answerSpace.columns.map((c) => cell(c, true)) }), ...pt.answerSpace.rows.map((r) => new TableRow({ children: [cell(r), ...pt.answerSpace.columns.slice(1).map(() => cell(""))] }))] }));
              room.push(p("", { after: 60 }));
            }
            else if (isWorking(pt.answerSpace)) { tall = workingLines(pt.marks) * 300; room.push(p("", { after: tall })); } // blank space for working
            else { const n = answerLines(pt.marks, pt.answerSpace); tall = n * 400; room.push(ruled(n, 7500, 0)); room.push(p("", { after: 160 })); }
            // A space taller than about half a page (a composition) may run on to the next page; otherwise
            // the whole part would jump to the next page and leave a big gap.
            children.push(new Table({
              indent: { size: 480, type: WidthType.DXA }, width: { size: 9420, type: WidthType.DXA }, columnWidths: [520, 7600, 1300],
              borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
              rows: [new TableRow({ cantSplit: tall < 7000, children: [
                nob(520, [p(partLabel(q, i), { after: 40 })]),
                nob(7600, [p([...mt(ptLines[0]), ...ptLines.slice(1).flatMap((l) => mt(l, { break: 1 }))], { after: 40 }), ...room.filter(Boolean)]),
                nob(1300, [p(marksLabel(pt.marks, h), { align: AlignmentType.RIGHT, after: 40 })]),
              ] })],
            }));
          });
        }
      }
    }
    if (inColumns) newSeg(1, SectionType.CONTINUOUS);
    if (h.national) children.push(p([bold(nationalCover(h, paper).last)], { align: AlignmentType.CENTER, before: 300 }));
  }

  if (mode !== "paper") {
    // The marking scheme starts on a new page numbered 1: it is its own document (Fredrick, Dec 2026).
    if (mode === "both") { newSeg(1, SectionType.NEXT_PAGE); segs[segs.length - 1].restart = true; }
    children.push(p([bold((h.school || "").toUpperCase())], { align: AlignmentType.CENTER }));
    children.push(p([bold(`${w.scheme} — ${(h.learningArea || "").toUpperCase()}${h.grade ? ` ${w.grade(h.grade).toUpperCase()}` : ""}`)], { align: AlignmentType.CENTER }));
    children.push(p([h.examTitle, h.term, h.year].filter(Boolean).join(" "), { align: AlignmentType.CENTER, after: 200 }));
    for (const s of sections) {
      if (s.name) children.push(p([bold(sectionHead(s, h, false))], { before: 200 }));
      for (const q of s.questions) {
        if (q.type === "mcq") {
          children.push(p([bold(`${q.no}. ${q.answer}`), ...mt(q.explanation ? ` — ${q.explanation}` : ""), new TextRun(pictureKey(q.figure) ? ` (${w.pictureKey}: ${pictureKey(q.figure)})` : ""), new TextRun(q.meta?.outcome ? { text: `  ${w.outcome}: ${q.meta.outcome}.`, size: 16, color: "666666" } : "")], { after: 40 }));
        } else {
          children.push(p([bold(w.question(q.no, q.marks, q.or))], { before: 120 }));
          if (pictureKey(q.figure)) children.push(p(`${w.pictureKey}: ${pictureKey(q.figure)}`, { indent: 360, after: 60 }));
          if (q.meta?.outcome) children.push(p([new TextRun({ text: `${w.learningOutcome}: ${q.meta.outcome}${q.meta.subStrand ? ` (${q.meta.subStrand})` : ""}`, size: 16, color: "666666" })], { indent: 360, after: 60 }));
          q.parts.forEach((pt, i) => {
            children.push(p([...mt(`${partLabel(q, i)}  ${pt.answer}`.trim()), new TextRun("\t" + marksLabel(pt.marks, h))], { indent: 360, tabs: RIGHT, after: 60 }));
            push(pic(images[`q${q.no}.${i}s`], 300, 720));
          });
        }
      }
    }
  }

  const file = new Document({
    // Times New Roman, 12 points, as the national papers are (Fredrick, Dec 2026).
    styles: { default: { document: { run: { font: "Times New Roman", size: 24 } } } },
    sections: segs.filter((g) => g.children.length).map((g) => ({
      properties: {
        type: g.type,
        page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 }, ...(g.restart ? { pageNumbers: { start: 1 } } : {}) },
        column: g.cols === 2 ? { count: 2, space: 500, separate: true } : undefined,
      },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }) },
      children: g.children,
    })),
  });
  const blob = await Packer.toBlob(file);
  return { blob, name: `${fileBase(h)}${mode === "scheme" ? " Marking Scheme" : ""}.docx` };
}
