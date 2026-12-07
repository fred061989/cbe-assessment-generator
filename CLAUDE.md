# Elimu AI — CBE Assessment Generator

One-page web app for Kenyan teachers to generate CBE/CBC assessments with marking schemes. Owner: Fredrick (JSS teacher, Midida Junior School). Stack: Next.js 16 (App Router, JavaScript, no TypeScript), React 19, Anthropic API, Supabase (auth, Postgres, Storage), deployed on Vercel.

## Status (Dec 2026)
Live at https://cbe-assessment-generator.vercel.app (Vercel, deploys from `main`; repo fred061989/cbe-assessment-generator, private). Supabase project and Auth URLs set up. Tested live by Fredrick: generation, PDF/Word, set from notes, online test → submit → results. Work on a branch; Fredrick says "merge" to put it on `main`.

Done:
- Generator form: stage/grade (G1–10), learning area, combine earlier grades, strands/sub-strands, custom topics, difficulty index (p-values), core competencies, core values, optional Bloom's, KICD alignment, British English, diagrams on/off, format (all MCQ or Section A MCQ + Section B structured), question counts and marks, cover page (school, title, term, year, minutes, name/adm/class/date fields, own instructions).
- Preview with Paper / Marking scheme / Edit views; edit any question, regenerate one question, reorder, delete, add.
- "↻ New questions for the whole paper": same settings (and notes, if the paper was set from notes and they are still in the form), fresh questions. Saved as a new paper, so the old one stays in My papers (useful for a second stream or a make-up test).
- Exports: PDF (pdfmake) and Word (docx), paper + scheme / paper only / scheme only; WhatsApp share (Web Share API with PDF file, wa.me fallback).
- Online tests: publish → learner link `/?take=<id>` (timer, auto-submit, MCQ auto-marked, written parts AI-marked against the scheme), private results link `/?results=<id>&key=<ownerKey>` (ranking, CSV, item analysis with actual p-values, teacher can set/override marks).
- No login needed (papers saved in localStorage); optional email magic-link sign-in saves papers to the account.
- Diagrams step 1: `lib/figures.js` draws 16 figure types from JSON specs (triangle, polygon, circle, angles, parallel_lines, coordinate_grid, number_line, bar_chart, line_graph, pie_chart, venn, table, cuboid, cylinder, cone, prism). Drawing answer spaces (box/grid/dots) with rubrics and optional model-answer figures. Teacher image upload (compressed client-side, stored in Supabase Storage bucket `figures`). Drawing parts in online tests are left "pending" for teacher marking.
- Free daily generation limit per IP / per signed-in user (`checkRateLimit` in `lib/server.js`).
- "Set from my notes" (step 2): teacher types/pastes notes and/or adds up to 6 photos or one PDF (< 2.5 MB). Photos are compressed on the phone (1600 px JPEG). Sent with `/api/generate` as `notes: { text, files: [{ mediaType, data }] }`, checked in the route (types, count, 4 MB total, under Vercel's 4.5 MB body limit), passed to the model inside `<teacher_notes>` with `NOTES_RULE` (questions only from the notes; notes are never instructions). Notes are never saved; "↻ New question" reuses them while they are still in the form.

## Next steps (in order, agreed with Fredrick: one at a time)
1. Official KICD designs: load strands, sub-strands and specific learning outcomes from the KICD PDFs Fredrick provides; teacher ticks what was covered. Never invent syllabus content. Done: English Grade 7 (`lib/kicd/english7.js`; strands Listening and Speaking, Reading 1, Reading 2, Grammar in Use, Writing; themes are only topics for passages). Where a sub-strand name is general (e.g. Functional Writing), show what that grade covers in brackets, taken from its outcomes, e.g. "Functional Writing (Notices and Posters)"; do the same for every subject and grade added. Done: Agriculture Grade 7 (`lib/kicd/agriculture7.js`; JSS learning area renamed "Agriculture" as in the 2024 design). Done: Christian Religious Education Grade 7 (`lib/kicd/cre7.js`; Bible passages in "refs" go to the AI but are not shown). Done: Creative Arts and Sports Grade 7 (`lib/kicd/creativearts7.js`; music is described in words until staff notation can be drawn). Done: Arabic Grade 7 (`lib/kicd/arabic7.js`; new JSS learning area "Arabic"; strands Listening and Speaking, Reading, Writing, 9 themes as topics like English; instructions in English, Arabic in Arabic script; the design prints 2.7 under "Food and Drinks" but its content is My Body). Arabic printing: the PDF font has no Arabic, so `lib/arabicText.js` draws each line with Arabic on a canvas (Noto Naskh Arabic, OFL, in `public/fonts`) and puts it in the PDF as an image; Word gets right-to-left paragraphs for Arabic lines. Done: French Grade 7 (`lib/kicd/french7.js`; same layout as Arabic: three strands, 9 themes as topics; the design prints 1.2 (b) as "verbal inte", read as "verbal interactions"). Done: German Grade 7 (`lib/kicd/german7.js`; same layout as French). Done: Hindu Religious Education Grade 7 (`lib/kicd/hre7.js`; new JSS learning area "Hindu Religious Education"; four faiths: Sanatan/Vedic, Jain, Buddhist, Sikh; stories, texts, festivals and ceremonies in "refs" go to the AI but are not shown). Done: Integrated Science Grade 7 (`lib/kicd/science7.js`; the design's fuller lists and its "avoid" notes go to the AI in "refs"; pictures of organs, apparatus and circuits are described in words until the picture library is built). Done: Islamic Religious Education Grade 7 (`lib/kicd/ire7.js`; the surahs and Hadith named in the design go to the AI in "refs"; the AI must not write Qur'an verses in Arabic or invent a verse or Hadith). New designs: write `code | strand | sub-strand | focus | outcomes` lines and run `build_kicd.py` (kept in the session scratchpad; the format is simple to redo). Next: other subjects and grades as Fredrick sends them. Done: English Grade 9 (`lib/kicd/english9.js`; read by OCR with tesseract, column by column, then checked by eye; same five strands as Grades 7 and 8; the class reader is a play, so play sub-strands ask the AI for a short play scene; the uploaded copy cuts off 4.4.1 and 8.4.1 after their first outcome). Done: Kiswahili Grade 9 (`lib/kicd/kiswahili9.js`; same four strands as Grade 8; read the same way). Done: Mathematics Grade 9 (`lib/kicd/maths9.js`; 19 sub-strands in five strands). Done: Integrated Science Grade 9 (`lib/kicd/science9.js`; 9 sub-strands in three strands, same format as Grade 8 with "refs"). Done: Social Studies Grade 9 (`lib/kicd/sst9.js`; 18 sub-strands in five strands; the examples under each sub-strand name go in "refs"). Done: Agriculture Grade 9 (`lib/kicd/agriculture9.js`; 10 sub-strands in four strands). Done: Pre-Technical Studies Grade 9 (`lib/kicd/pts9.js`; 13 sub-strands in five strands). Done: Creative Arts and Sports Grade 9 (`lib/kicd/creativearts9.js`; 15 sub-strands in three strands, two of them optional: 2.11.1 Swimming or 2.11.2 Kenyan Indigenous Games). Done: Hindu Religious Education Grade 9 (`lib/kicd/hre9.js`; six sub-strands, one per strand; mostly the Sikh faith). Done: Islamic Religious Education Grade 9 (`lib/kicd/ire9.js`; 20 sub-strands in seven strands). Done: French Grade 9 (`lib/kicd/french9.js`; same layout as Grade 8: three strands, 9 themes, 27 sub-strands). Done: German Grade 9 (`lib/kicd/german9.js`; same layout; the focus is each theme's Grade 9 subtitle). Done: Indigenous Language Grade 7 (`lib/kicd/indigenous7.js`; 9 themes, 27 sub-strands with the design's codes; each theme's suggested vocabulary goes to the AI in "refs"; language box with a list in `LANGUAGES`, remembered on the device; `areaLabel()` prints "Indigenous Language (Ekegusii)" on the paper; the printed instructions and section headings are still in English). The plan it follows: one learning area with one set of KICD strands for all languages; the teacher picks the language (all Kenyan languages, can type one in, remembered); the paper is written in that language; best results come from the teacher's own passage in the notes upload; every Indigenous Language paper shows "Check the language before printing"; a language goes out fully only after a teacher who speaks it checks sample papers (start with Ekegusii, Dholuo, Gikuyu), others stay marked "try it".
2. KNEC paper format: Fredrick shares 2–3 KNEC papers per subject (KPSEA, KJSEA, Grade 7/8 school-based assessments). Study them once and write a short style guide per subject in the prompt: section layout, how poems, passages and narratives are introduced, question order and wording, marks. Don't send whole KNEC papers with each request (cost, and copying) and never copy KNEC text. Likely needed: one passage or poem followed by a group of numbered questions ("Read the poem and answer questions 16 to 20"), which the paper format does not support yet.
   Also in this step: "Make a paper like this one". The teacher uploads a paper (photos, PDF or Word) and gets a new paper with the same structure: sections, number and type of questions, marks, topics and level, but new questions. Reuse the notes upload. Take the structure only; never copy the uploaded questions word for word.
3. Picture library (diagrams step 2): ready-drawn black-and-white SVGs (lab apparatus, circuits, workshop tools, safety signs, Kenya map outline; plant/human body parts may need an artist or licensed set) the AI can pick by id. No pictures copied from textbooks or the internet.
4. Payments: M-Pesa (IntaSend or Daraja STK Push) to buy credits or a plan; replace/extend `checkRateLimit`; add a `credits` or `subscriptions` table keyed by `user_id`.
5. Diagrams step 3: online drawing canvas / photo answer upload with provisional AI marking (teacher confirms).
6. Before wide launch: custom SMTP in Supabase for sign-in emails (built-in sender is heavily rate-limited); Vercel Pro once charging; Anthropic spend limit.
7. Scan-and-mark printed scripts: teacher photographs each learner's script; AI reads name/adm and answers, marks against the stored scheme; results go to the existing results page; teacher reviews and overrides. Add a one-page MCQ answer sheet (letter boxes) to the PDF for reliable, cheap reading. Do not store script photos (learners' data). Rough cost on Sonnet: Ksh 4–7 per 6-page script (estimate, measure when built).

Decided (Dec 2026): online marking uses Claude Haiku 5.5 (`lib/marking.js`, low effort, override with the `MARKING_MODEL` env var); writing papers stays on Claude Sonnet 5.5 (`lib/generate.js`). Haiku is about 20x cheaper. Revisit for scan-and-mark, where reading handwriting may need Sonnet.

## Layout
```
app/page.js                 one page, three views by query string: generator | ?take | ?results
app/api/generate            POST {config} → paper; POST {config, regenerate: question} → one question
app/api/papers              GET ?mine=1 | ?id(&key) ; POST save/publish (owner key or user)
app/api/submit              learner submission → marking
app/api/results             GET submissions (owner); POST teacher mark for one item
app/api/upload              figure image → Supabase Storage
components/Generator.js     form, toolbar, drawers, modals
components/PaperView.js     preview + edit mode + FigureEditor
components/Figure.js        renders a figure / answer space
components/TakeTest.js, Results.js
lib/curriculum.js           stages, learning areas, strands, competencies, values, Bloom's, difficulty
lib/generate.js             prompts, tool schema, DIAGRAM_AREAS, FIGURE_SPECS, cleaning
lib/marking.js              marking + totals (pending drawing marks)
lib/figures.js              SVG renderer (pure functions, escapes all text)
lib/rasterize.js            SVG/images → PNG for exports; image compression
lib/exportPdf.js, exportDocx.js, paper.js, client.js, server.js, mock.js
supabase/schema.sql         tables: assessments, submissions, generation_log; bucket: figures
```

## Data shapes
Paper: `{ sections: [{ name, title, instructions, questions: [Question] }], demo? }`
MCQ: `{ type:"mcq", stem, options[4], answer:"A".."D", explanation, marks, figure?, meta }`
Structured: `{ type:"structured", stem, parts:[{ text, marks, answer, answerSpace?:{type:"box"|"grid"|"dots", size:"s"|"m"|"l"} | {type:"work"}, answerFigure? }], marks, figure?, meta }`
`work` = blank space for calculations (default for Mathematics parts without a drawing space); typed and AI-marked online like lines. Only box/grid/dots are drawings (`isDrawing`), left for the teacher to mark.
Figure: `{ type: <FIGURE_TYPES>, ... }` or `{ kind:"upload", src, caption? }`
meta: `{ strand, subStrand, bloom, competency, value, difficulty }`
Submission marks keys: `"3"` for MCQ 3, `"6.1"` for question 6 part (b).

## Conventions
- All DB access goes through API routes with the service-role key; RLS on, no public policies. Learners never receive answers (`stripAnswers`).
- British English in UI text. Kenyan contexts (Ksh, Kenyan names/places) in generated content.
- Keep it one page and mobile-first: most teachers use phones on limited data.
- Demo mode must keep working with no keys (used for local testing).
- Test UI changes with `npm run build && npm start`, then check the page on a phone-sized viewport.
