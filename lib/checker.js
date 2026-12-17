// The checker: reads every paper the AI writes, before the teacher sees it.
//   1. Checks done in code (always right): four different options, no empty option, no repeated question.
//   2. A "solver" call answers each multiple-choice question WITHOUT seeing the marking scheme.
//   3. A "reviewer" call, with the scheme, checks spelling and grammar, the marking scheme of written
//      questions, the explanations, the curriculum and level, facts, and that pictures fit the question.
//   4. Where the solver and the scheme disagree, or two options may be right, a "resolver" call decides.
// Clear fixes (spelling, a wrong answer letter, a wrong marking scheme) are made; anything doubtful is
// flagged for the teacher. Results go on q.check and paper.check; they are shown only to the teacher.

import Anthropic from "@anthropic-ai/sdk";
import { figureBlocks } from "./figurePng";

// Haiku 5.5 checks papers at low cost. CHECK_MODEL in Vercel can change it.
const MODEL = process.env.CHECK_MODEL || "claude-haiku-5-5";
// Server-side fallback is only for the larger models; Haiku 5.5 rejects it.
const fallback = (model) => (/haiku/.test(model) ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
// The few questions where the scheme and the second checker disagree are decided by the stronger model
// (Fredrick, Dec 2026: "reaching almost zero error paper"). JUDGE_MODEL in Vercel can change it.
const JUDGE_MODEL = process.env.JUDGE_MODEL || "claude-sonnet-5-5";
// Language papers are the hardest to check (grammar, tense, a word that fits two blanks), so their review thinks
// harder. LANG_REVIEW_MODEL in Vercel can move it to a stronger model; it is left on the cheap one because a
// language paper has many questions and a stronger reviewer would cost about as much as the paper itself.
const LANG = /English|Kiswahili|French|German|Arabic|Mandarin|Indigenous|Sign Language|Literature|Fasihi/i;
const REVIEW_EFFORT = (ctx) => (LANG.test(ctx?.area || "") ? "high" : "medium");
const reviewModel = (ctx) => (LANG.test(ctx?.area || "") && process.env.LANG_REVIEW_MODEL) || MODEL;
// A cloze is where language papers go wrong most (a word that fits two blanks, a tense that breaks the story),
// so a chunk with a cloze passage is read by the stronger model: about KES 3 a paper. Set CLOZE_REVIEW_MODEL
// to an empty value in Vercel to switch this off.
const CLOZE_MODEL = process.env.CLOZE_REVIEW_MODEL ?? "claude-sonnet-5-5";
const hasCloze = (items, passages) => items.some((it) => it.q.passageId && passages?.[it.q.passageId]?.kind === "cloze");
const LETTERS = ["A", "B", "C", "D"];
const PART = "abcdefghijklmnop";
const CHUNK = 10; // questions per checker call; chunks run side by side, so smaller ones finish sooner
const DEADLINE = 150_000; // ms: after this the paper is returned with the checks that finished

let client;
const api = () => (client ||= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 140_000, maxRetries: 1 }));

// ---------- tools ----------
const solveTool = {
  name: "report_answers",
  description: "Report your own answer to each multiple-choice question.",
  input_schema: {
    type: "object",
    properties: {
      answers: {
        type: "array",
        items: {
          type: "object",
          properties: {
            no: { type: "integer", description: "Question number" },
            letter: { type: "string", enum: ["A", "B", "C", "D", "none"], description: "The one correct option, or none if no option is correct" },
            also_correct: { type: "string", description: "Letters of any OTHER option that is also correct or equally good, e.g. \"C\"; empty if none" },
            note: { type: "string", description: "Short reason, only if letter is none or also_correct is not empty" },
          },
          required: ["no", "letter", "also_correct"],
        },
      },
    },
    required: ["answers"],
  },
};
const ISSUE_KINDS = ["spelling", "scheme", "explanation", "curriculum", "level", "unclear", "fact", "figure"];
const reviewTool = {
  name: "report_review",
  description: "Report the real problems found in the questions. Leave out questions with no problem.",
  input_schema: {
    type: "object",
    properties: {
      issues: {
        type: "array",
        items: {
          type: "object",
          properties: {
            no: { type: "integer", description: "Question number" },
            kind: { type: "string", enum: ISSUE_KINDS },
            field: { type: "string", description: "Where: \"stem\", \"option A\" to \"option D\", \"explanation\", \"part (a)\", \"part (a) answer\" or \"passage\"" },
            wrong: { type: "string", description: "spelling: the exact wrong text as it appears in the field" },
            right: { type: "string", description: "spelling: the corrected text. scheme: the full corrected answer for that part. explanation: the full corrected explanation" },
            note: { type: "string", description: "One short sentence for the teacher, in simple English" },
          },
          required: ["no", "kind", "field", "note"],
        },
      },
    },
    required: ["issues"],
  },
};
// Written sums (Maths, Science …): a second checker works each part out without the marking scheme, as for
// multiple choice. Where its number is not in the scheme, a judge decides which is right.
const SUMS = /Mathemat|Science|Pre-Technical|Agricult/i;
const partSolveTool = {
  name: "report_part_answers",
  description: "Report your own final answer to each part that has one worked answer.",
  input_schema: {
    type: "object",
    properties: {
      answers: {
        type: "array",
        items: {
          type: "object",
          properties: {
            no: { type: "integer", description: "Question number" },
            part: { type: "string", description: "Part letter, e.g. \"b\"" },
            answer: { type: "string", description: "The final answer only, with its unit (e.g. \"Ksh 1 600\", \"6 days\", \"12.5 cm\")" },
          },
          required: ["no", "part", "answer"],
        },
      },
    },
    required: ["answers"],
  },
};
const partResolveTool = {
  name: "report_part_decisions",
  description: "Decide whether the marking scheme of each part you were given is right.",
  input_schema: {
    type: "object",
    properties: {
      decisions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            no: { type: "integer" },
            part: { type: "string" },
            verdict: { type: "string", enum: ["scheme_right", "scheme_wrong", "unclear"], description: "unclear: the part cannot be answered as written, or has more than one fair answer" },
            right: { type: "string", description: "For scheme_wrong: the full corrected marking scheme for that part, with the working and the same mark allocation" },
            note: { type: "string", description: "One short sentence for the teacher, in simple English" },
          },
          required: ["no", "part", "verdict", "note"],
        },
      },
    },
    required: ["decisions"],
  },
};
// The numbers in a piece of text: "Ksh 4,800" and "12 000" are one number each, "3/4" is 0.75.
export function numbersIn(t) {
  const s = String(t || "").replace(/(\d)[,\s](?=\d{3}(?!\d))/g, "$1").replace(/−/g, "-");
  return (s.match(/-?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?/g) || []).map((x) => {
    const [a, b] = x.split("/");
    return b ? Number(a) / Number(b) : Number(a);
  }).filter((n) => Number.isFinite(n));
}
// The solver's answer is in the scheme when its first number is there (to within half a percent).
export function sameNumber(solver, scheme) {
  const want = numbersIn(solver)[0];
  if (want === undefined) return true;
  return numbersIn(scheme).some((n) => Math.abs(n - want) <= Math.max(1e-9, Math.abs(want) * 0.005));
}

const resolveTool = {
  name: "report_decisions",
  description: "Decide the correct answer to each question you were given.",
  input_schema: {
    type: "object",
    properties: {
      decisions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            no: { type: "integer" },
            verdict: { type: "string", enum: ["scheme_right", "scheme_wrong", "unclear"], description: "scheme_wrong: the scheme's letter is wrong and exactly one other option is right. unclear: no option, or more than one option, is right" },
            letter: { type: "string", enum: ["A", "B", "C", "D"], description: "The correct letter (for scheme_wrong) or the scheme's letter" },
            explanation: { type: "string", description: "For scheme_wrong: a short corrected explanation for the marking scheme" },
            note: { type: "string", description: "One short sentence for the teacher, in simple English" },
          },
          required: ["no", "verdict", "letter", "note"],
        },
      },
    },
    required: ["decisions"],
  },
};

// ---------- prompts ----------
const RULES = `You are checking a school assessment paper for Kenyan learners before the teacher sees it. Be careful and exact: a wrong answer in the marking scheme is the worst mistake, so work each question out yourself.
- Each figure is drawn by the app exactly from the data shown in [Figure: ...]. Use that data as the picture (for a map, "points" are real latitude and longitude; for a reading, "value" or "reading" is what the picture shows). Where the drawn picture is attached after the questions ("Picture for Q…"), look at it too: it is exactly what the learner sees.
- Shared passages are shown once, before the first question that uses them.
- A cloze passage has blanks [1], [2], …: put each marked answer into its blank and read the whole passage. If a sentence is then still wrong or incomplete (a word missing around the blank, a tense that does not fit the story), report it as "unclear" for that question.`;

const REVIEW_RULES = `What to report (only real problems, never style preferences or small wording choices):
- spelling: misspelt words and clear grammar or punctuation errors. Give the exact wrong text and the correction. English uses British spelling as used in Kenyan schools (colour, centre, metre, programme). In a paper in another language (Kiswahili, French, Arabic, a Kenyan language), check that language's standard spelling. Never "correct" words in a question that tests spelling, such as "Which word is spelt correctly?".
- scheme: a written-question marking scheme that is wrong, misses a main point, does not fit the marks, or talks about things the question does not have ("turn off the gas" for a charcoal stove, "switch off the machine" when no machine is named). Give the full corrected answer for that part in "right", keeping the mark allocation.
- explanation: a multiple-choice explanation that is wrong. Give the full corrected explanation.
- curriculum: the question does not test the learning outcome named for it (or, when none is named, the chosen sub-strands and their outcomes), or it tests content beyond that outcome or from a higher grade. A question that fits a different outcome of the same sub-strand is fine. Say in the note what is wrong. (Skip this when the paper was set from the teacher's notes.)
- level: far too hard or too easy for the grade, or beyond the depth the outcome sets.
- unclear: the question can be read two ways, or misses information needed to answer it, or its parts do not agree with the stem or with each other (the stem says three workers each worked 8 days, a part says they worked days in the ratio 3 : 4 : 5), or two parts of one question ask the same thing or the same kind of sum (two parts that both ask how long more workers take). Name the parts in the note.
- fact: a statement in the question or options is not true.
- figure: the figure does not fit the question, or its data disagrees with the question or the answer (e.g. a map point not at the place the answer names), or the attached picture does not show what the question says (a right angle the question names is not drawn, a label or number is missing, on the wrong part or different from the question, the shape is not the one named).
Answer by calling report_review once. If there are no problems, call it with an empty list.`;

const clip = (s, n = 1500) => (String(s ?? "").length > n ? String(s).slice(0, n) + "…" : String(s ?? ""));
const figLine = (f) => (f && f.kind !== "upload" ? `[Figure: ${clip(JSON.stringify(f), 1200)}]\n` : "");

// What a question is meant to test, shown to the reviewer so it can check the question against it.
const tests = (q) => (q.meta?.subStrand ? `\nMeant to test: ${q.meta.subStrand}${q.meta.outcome ? `; learning outcome: "${q.meta.outcome}"` : ""}` : "");

function writeItems(items, passages, withKey) {
  const seen = new Set();
  return items.map(({ q, no }) => {
    let head = "";
    const p = q.passageId && passages?.[q.passageId];
    if (p && !seen.has(q.passageId)) {
      seen.add(q.passageId);
      head = `[Passage ${q.passageId}${p.title ? ` "${p.title}"` : ""} (${p.kind || "passage"}):\n${clip(p.text, 6000)}]\n`;
    }
    if (q.type === "mcq") {
      const opts = q.options.map((o, i) => `${LETTERS[i]}. ${o}`).join("\n");
      const key = withKey ? `\nMarking scheme: ${q.answer}. Explanation: ${q.explanation || "(none)"}` : "";
      return `${head}Q${no}. ${q.stem}\n${figLine(q.figure)}${opts}${key}${withKey ? tests(q) : ""}`;
    }
    const parts = q.parts.map((p, i) => `(${PART[i]}) ${p.text} [${p.marks} mark${p.marks === 1 ? "" : "s"}]${withKey ? `\n    Marking scheme: ${p.answer || "(none)"}` : ""}`).join("\n");
    return `${head}Q${no}. ${q.stem || ""}\n${figLine(q.figure)}${parts}${withKey ? tests(q) : ""}`;
  }).join("\n\n");
}

async function call(tool, prompt, effort, model = MODEL) {
  const t0 = Date.now();
  const msg = await api().beta.messages.create({
    model,
    max_tokens: 16000,
    ...fallback(model),
    thinking: { type: "adaptive" },
    output_config: { effort },
    // Same for every paper: cached, so it does not count again against the AI limits.
    system: [{ type: "text", text: `${RULES}\nAlways answer by calling the ${tool.name} tool once. Do not write any other text.`, cache_control: { type: "ephemeral" } }],
    tools: [tool],
    tool_choice: { type: "auto" },
    // prompt: text, or text followed by the drawn pictures (lib/figurePng.js).
    messages: [{ role: "user", content: prompt }],
  });
  console.log(JSON.stringify({ event: "ai_usage", step: tool.name, model, input: msg.usage?.input_tokens, cached: msg.usage?.cache_read_input_tokens, cacheWrite: msg.usage?.cache_creation_input_tokens, output: msg.usage?.output_tokens, ms: Date.now() - t0 }));
  if (msg.stop_reason === "refusal") throw new Error("checker declined");
  const block = msg.content.find((b) => b.type === "tool_use" && b.name === tool.name);
  if (!block) throw new Error("checker gave no result");
  return block.input || {};
}

// ---------- applying the results ----------
// status: "fixed" (the checker corrected something) or "flag" (the teacher should look). A flag wins.
const note = (q, status, text) => {
  q.check ||= { status: "fixed", notes: [] };
  if (status === "flag") q.check.status = "flag";
  if (text && !q.check.notes.includes(text)) q.check.notes.push(text);
};
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function replaceWord(text, wrong, right) {
  if (typeof text !== "string" || !wrong || wrong === right || !text.includes(wrong)) return null;
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(wrong)}(?![\\p{L}\\p{N}])`, "gu");
  const out = text.replace(re, right);
  return out === text ? null : out;
}
// Returns [object, key] for a field name such as "option B" or "part (a) answer".
function fieldRef(q, field, passages) {
  const f = String(field || "").toLowerCase().trim();
  if (f === "stem") return [q, "stem"];
  if (f === "explanation") return [q, "explanation"];
  if (f === "passage" && q.passageId && passages?.[q.passageId]) return [passages[q.passageId], "text"];
  let m = /^option\s+([a-d])$/.exec(f);
  if (m && q.options) return [q.options, LETTERS.indexOf(m[1].toUpperCase())];
  m = /^part\s*\(?([a-p])\)?(\s+answer)?$/.exec(f);
  if (m && q.parts) { const p = q.parts[PART.indexOf(m[1])]; if (p) return [p, m[2] ? "answer" : "text"]; }
  return null;
}

function applyReview(items, passages, issues, tally) {
  const byNo = new Map(items.map((it) => [it.no, it.q]));
  for (const i of Array.isArray(issues) ? issues : []) {
    const q = byNo.get(Number(i.no));
    if (!q || !ISSUE_KINDS.includes(i.kind)) continue;
    const ref = fieldRef(q, i.field, passages);
    if (i.kind === "spelling") {
      const out = ref && replaceWord(ref[0][ref[1]], String(i.wrong || ""), String(i.right || ""));
      if (out) { ref[0][ref[1]] = out; note(q, "fixed", `Spelling corrected: "${i.wrong}" to "${i.right}".`); tally.spelling++; }
      continue;
    }
    if (i.kind === "scheme" && ref && ref[1] === "answer" && String(i.right || "").trim()) {
      ref[0].answer = String(i.right).trim();
      note(q, "fixed", `Marking scheme for ${i.field.replace(/\s*answer$/i, "")} corrected. ${i.note || ""}`.trim());
      tally.scheme++;
      continue;
    }
    if (i.kind === "explanation" && q.type === "mcq" && String(i.right || "").trim()) {
      q.explanation = String(i.right).trim();
      note(q, "fixed", "Explanation in the marking scheme corrected.");
      tally.scheme++;
      continue;
    }
    note(q, "flag", i.note || "Please check this question.");
    // Off the learning outcome or the grade: the paper writer may write it again (lib/generate.js redoOffOutcome).
    if (i.kind === "curriculum" || i.kind === "level") q.check.offOutcome = true;
    tally.flagged++;
  }
}

// The longer words of a question's stem, to spot two questions on the same situation.
const keyWords = (q) => new Set(String(q.stem || q.parts?.[0]?.text || "").toLowerCase().match(/\p{L}{5,}/gu) || []);
function closeTo(a, b) {
  if (a.size < 5 || b.size < 5) return false;
  let same = 0;
  for (const w of a) if (b.has(w)) same++;
  return same / Math.min(a.size, b.size) >= 0.6;
}

export function sameValueOptions(options) {
  const keys = options.map((o) => {
    const n = numbersIn(o);
    if (!n.length) return null;
    const words = String(o).toLowerCase().replace(/[\d.,/\s]+/g, " ").replace(/\s+/g, " ").trim();
    return `${words}|${n.map((x) => Math.round(x * 1e6) / 1e6).join(",")}`;
  }).filter(Boolean);
  return new Set(keys).size < keys.length;
}

function codeChecks(all, tally) {
  // A structured question on the same situation as a
  // multiple-choice one gets a note, so the teacher can remake it.
  const mcqWords = all.filter((x) => x.q.type === "mcq" && !x.q.passageId).map((x) => ({ no: x.no, w: keyWords(x.q) }));
  for (const { q } of all) {
    if (q.type !== "structured" || !mcqWords.length) continue;
    const w = keyWords(q);
    const twin = mcqWords.find((m) => closeTo(w, m.w));
    if (twin) { note(q, "flag", `This question is about the same situation as question ${twin.no}. You may want to remake it.`); tally.flagged++; }
  }
  const stems = new Map();
  for (const { q, no } of all) {
    if (q.type === "mcq") {
      const o = q.options.map((x) => String(x || "").trim().toLowerCase());
      if (o.some((x) => !x)) { note(q, "flag", "An answer choice is empty."); tally.flagged++; }
      else if (new Set(o).size < o.length) { note(q, "flag", "Two answer choices are the same."); tally.flagged++; }
      // The same number written two ways ("0.5" and "1/2", "Ksh 1,600" and "Ksh 1600"): two right answers.
      else if (sameValueOptions(q.options)) { note(q, "flag", "Two answer choices are the same number written in different ways."); tally.flagged++; }
    }
    const s = String(q.stem || q.parts?.[0]?.text || "").trim().toLowerCase();
    if (s.length > 25 && !q.passageId) {
      if (stems.has(s)) { note(q, "flag", `This question repeats question ${stems.get(s)}.`); tally.flagged++; }
      else stems.set(s, no);
    }
  }
}

// The prompt text with the drawn pictures of these items after it, when there are any.
async function withPictures(text, items) {
  const pics = await figureBlocks(items).catch(() => []);
  return pics.length ? [{ type: "text", text }, ...pics] : text;
}

async function checkChunk(ctx, items, passages, tally) {
  const mcqs = items.filter((it) => it.q.type === "mcq");
  const sums = SUMS.test(ctx?.area || "") ? items.filter((it) => it.q.type === "structured" && !it.q.passageId && (it.q.parts || []).some((p) => /\d/.test(`${it.q.stem || ""} ${p.text}`))) : [];
  const intro = `${ctx.text}\n\n${ctx.fromNotes ? "This paper was set from the teacher's own notes, so do not judge which topics it covers.\n\n" : ""}`;
  const [solved, reviewed, partsSolved] = await Promise.allSettled([
    mcqs.length ? withPictures(`${intro}Answer each multiple-choice question yourself. For each, give the one correct letter, and any other option that is also correct.\n\n${writeItems(mcqs, passages, false)}`, mcqs).then((p) => call(solveTool, p, "high")) : Promise.resolve({ answers: [] }),
    withPictures(`${intro}${REVIEW_RULES}\n\nTHE QUESTIONS, WITH THE MARKING SCHEME:\n\n${writeItems(items, passages, true)}`, items).then((p) => (CLOZE_MODEL && hasCloze(items, passages) ? call(reviewTool, p, "medium", CLOZE_MODEL) : call(reviewTool, p, REVIEW_EFFORT(ctx), reviewModel(ctx)))),
    sums.length ? withPictures(`${intro}Work out each part of these written questions yourself. For every part that has one worked answer (a number, an amount or a short result), give only that final answer with its unit. Leave out parts that ask for reasons, descriptions or drawings.\n\n${writeItems(sums, passages, false)}`, sums).then((p) => call(partSolveTool, p, "high")) : Promise.resolve({ answers: [] }),
  ]);
  const done = { solver: solved.status === "fulfilled", reviewer: reviewed.status === "fulfilled" };
  if (done.reviewer) applyReview(items, passages, reviewed.value.issues, tally);
  if (partsSolved.status === "fulfilled") await checkSums(ctx, intro, sums, passages, partsSolved.value.answers, tally);

  // Questions where the solver disagrees with the scheme, or found another right option.
  const doubt = [];
  if (done.solver) {
    const byNo = new Map(mcqs.map((it) => [it.no, it]));
    for (const a of Array.isArray(solved.value.answers) ? solved.value.answers : []) {
      const it = byNo.get(Number(a.no));
      if (!it) continue;
      const also = String(a.also_correct || "").toUpperCase().replace(/[^A-D]/g, "");
      if (a.letter !== it.q.answer || also) doubt.push({ ...it, solver: a.letter, also });
    }
  }
  if (doubt.length) {
    const list = doubt.map((d) => `${writeItems([d], passages, true)}\nA second checker, working without the scheme, chose: ${d.solver}${d.also ? ` (and said ${d.also} may also be right)` : ""}.`).join("\n\n");
    try {
      const r = await call(resolveTool, await withPictures(`${intro}For each question below, the marking scheme and a second checker may disagree. Work the question out carefully and decide which answer is right.\n\n${list}`, doubt), "medium", JUDGE_MODEL);
      const byNo = new Map(doubt.map((d) => [d.no, d.q]));
      for (const d of Array.isArray(r.decisions) ? r.decisions : []) {
        const q = byNo.get(Number(d.no));
        if (!q) continue;
        if (d.verdict === "scheme_wrong" && LETTERS.includes(d.letter) && d.letter !== q.answer) {
          note(q, "fixed", `Answer changed from ${q.answer} to ${d.letter}. ${d.note || ""}`.trim());
          q.answer = d.letter;
          if (String(d.explanation || "").trim()) q.explanation = String(d.explanation).trim();
          tally.answers++;
        } else if (d.verdict === "unclear") {
          note(q, "flag", d.note || "More than one answer may be right, or none is. Please check.");
          tally.flagged++;
        }
      }
    } catch {
      for (const d of doubt) { note(d.q, "flag", `The checker's answer (${d.solver}) differs from the marking scheme (${d.q.answer}). Please check.`); tally.flagged++; }
    }
  }
  return done;
}

// Parts whose scheme does not have the number the second checker got go to the judge.
async function checkSums(ctx, intro, sums, passages, answers, tally) {
  const byNo = new Map(sums.map((it) => [it.no, it]));
  const doubt = [];
  for (const a of Array.isArray(answers) ? answers : []) {
    const it = byNo.get(Number(a.no));
    const k = PART.indexOf(String(a.part || "").trim().toLowerCase().replace(/[^a-p]/g, "").slice(0, 1));
    const p = it?.q.parts?.[k];
    if (!p || !String(p.answer || "").trim() || sameNumber(a.answer, p.answer)) continue;
    doubt.push({ it, k, p, solver: String(a.answer).slice(0, 120) });
  }
  if (!doubt.length) return;
  const list = doubt.map((d) => `${writeItems([d.it], passages, true)}\nPart (${PART[d.k]}): a second checker, working without the scheme, got: ${d.solver}.`).join("\n\n");
  try {
    const r = await call(partResolveTool, await withPictures(`${intro}For each part named below, the marking scheme and a second checker may disagree. Work the part out carefully and decide whether the scheme is right.\n\n${list}`, doubt.map((d) => d.it)), "medium", JUDGE_MODEL);
    for (const x of Array.isArray(r.decisions) ? r.decisions : []) {
      const k = PART.indexOf(String(x.part || "").trim().toLowerCase().replace(/[^a-p]/g, "").slice(0, 1));
      const d = doubt.find((y) => y.it.no === Number(x.no) && y.k === k);
      if (!d) continue;
      if (x.verdict === "scheme_wrong" && String(x.right || "").trim()) {
        d.p.answer = String(x.right).trim();
        note(d.it.q, "fixed", `Marking scheme for (${PART[k]}) corrected. ${x.note || ""}`.trim());
        tally.scheme++;
      } else if (x.verdict === "unclear") {
        note(d.it.q, "flag", x.note || `Part (${PART[k]}) may not have one clear answer. Please check.`);
        tally.flagged++;
      }
    }
  } catch {
    for (const d of doubt) { note(d.it.q, "flag", `For (${PART[d.k]}) the checker got ${d.solver}, which is not in the marking scheme. Please check.`); tally.flagged++; }
  }
}

// ---------- the whole paper at once ----------
// The checker reads ten questions at a time, so it never sees two questions far apart. This short pass reads
// every question (without the passages) and looks only for problems between questions: one that gives away
// another's answer, two that ask the same thing, or two that disagree. The later question gets the note.
const crossTool = {
  name: "report_between",
  description: "Report problems between two questions of the paper. Leave the list empty if there are none.",
  input_schema: {
    type: "object",
    properties: {
      issues: {
        type: "array",
        items: {
          type: "object",
          properties: {
            no: { type: "integer", description: "The question to change (the later one)" },
            other: { type: "integer", description: "The other question" },
            kind: { type: "string", enum: ["gives_away", "same", "disagree"] },
            note: { type: "string", description: "One short sentence for the teacher, in simple English" },
          },
          required: ["no", "other", "kind", "note"],
        },
      },
    },
    required: ["issues"],
  },
};
const CROSS_RULES = `Look only at problems BETWEEN questions of this paper:
- gives_away: the words of one question (its stem, options or a picture's labels) tell the learner the answer to another question.
- same: two questions ask the same thing, so a learner gets two marks for one piece of knowledge.
- disagree: two questions, or their marking schemes, say opposite things about the same fact.
Questions on one reading passage often share words with the passage and with each other: that is fine. Different questions on one topic are fine. Report only clear cases.`;
const short = (t, n) => clip(String(t || "").replace(/\s+/g, " "), n);
async function crossCheck(all, ctx, tally) {
  if (all.length < 6) return true;
  const lines = all.map(({ q, no }) => {
    if (q.type === "mcq") {
      const k = LETTERS.indexOf(String(q.answer || "").toUpperCase());
      return `Q${no}. ${short(q.stem, 400)}${q.passageId ? " [on a reading passage]" : ""}\n   Options: ${q.options.map((o, i) => `${LETTERS[i]}. ${short(o, 80)}`).join("  ")}\n   Right answer: ${short(q.options[k], 100)}`;
    }
    return `Q${no}. ${short(q.stem, 400)}\n${(q.parts || []).map((p, i) => `   (${PART[i]}) ${short(p.text, 200)} — scheme: ${short(p.answer, 160)}`).join("\n")}`;
  }).join("\n");
  try {
    const r = await call(crossTool, `${ctx.text}\n\n${CROSS_RULES}\n\nTHE WHOLE PAPER:\n${lines}`, "low");
    const byNo = new Map(all.map((x) => [x.no, x.q]));
    for (const i of Array.isArray(r.issues) ? r.issues : []) {
      const q = byNo.get(Number(i.no)), o = byNo.get(Number(i.other));
      if (!q || !o || q === o || q.passageId && o.passageId === q.passageId) continue;
      note(q, "flag", `${i.note || "This question clashes with another one."} (See question ${Number(i.other)}.)`);
      tally.flagged++;
    }
    return true;
  } catch {
    return false;
  }
}

// Splits the questions into chunks, keeping each passage's questions together.
function chunks(all) {
  const out = [[]];
  for (const it of all) {
    const cur = out.at(-1);
    const prev = cur.at(-1);
    if (cur.length >= CHUNK && !(prev && it.q.passageId && prev.q.passageId === it.q.passageId)) out.push([it]);
    else cur.push(it);
  }
  return out.filter((c) => c.length);
}

// Checks a whole paper in place. ctx: { text: what the paper was set on, fromNotes }.
const blankTally = () => ({ spelling: 0, scheme: 0, answers: 0, flagged: 0 });

// The AI part of the check for some questions; resolves to true when every call finished.
// Questions whose check finished (both the answering and the reading), so the page can tell the teacher which
// ones were not checked when the checker was too busy.
const CHECKED = new WeakSet();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
function aiCheck(items, ctx, tally) {
  const one = (c) => checkChunk(ctx, c, c[0].passages, tally).catch(() => ({ solver: false, reviewer: false }));
  const work = chunks(items).map(async (c) => {
    let r = await one(c);
    // Both calls failed (the AI was busy): one more go after a short wait.
    if (!r.solver && !r.reviewer) { await pause(4000); r = await one(c); }
    if (r.solver && r.reviewer) for (const it of c) CHECKED.add(it.q);
    return r;
  });
  return Promise.all(work).then((rs) => rs.every((r) => r.solver && r.reviewer));
}

// Starts checking the first section while the next one is still being written, so the paper is ready sooner.
// The questions are numbered as they will be in the whole paper. checkPaper waits for it and adds what it found.
export function checkEarly(section, ctx) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  let no = 0;
  const items = [];
  for (const q of section.questions) { delete q.check; items.push({ q, no: ++no, passages: section.passages }); }
  const fresh = items.filter((x) => !x.q.meta?.curated);
  const tally = blankTally();
  const t0 = Date.now();
  const done = fresh.length ? aiCheck(fresh, ctx, tally) : Promise.resolve(true);
  return { questions: new Set(section.questions), tally, done: done.then((ok) => { console.log(JSON.stringify({ event: "early_check", ms: Date.now() - t0 })); return ok; }) };
}

export async function checkPaper(paper, ctx, early = null, deadline = DEADLINE) {
  const tally = blankTally();
  const all = [];
  let no = 0;
  for (const s of paper.sections) for (const q of s.questions) {
    if (!early?.questions.has(q)) delete q.check;
    all.push({ q, no: ++no, passages: s.passages });
  }
  codeChecks(all, tally);
  // Library questions (meta.bankId) are checked again too: the rules have grown since they were first set.
  // Questions already being checked early are not sent again.
  // Bank questions Fredrick sent and we checked by hand (meta.curated) are not sent to the AI checker again.
  const fresh = all.filter((x) => !early?.questions.has(x.q) && !x.q.meta?.curated);
  const join = () => { if (early) for (const k of Object.keys(tally)) tally[k] += early.tally[k]; };
  if (all.length && !fresh.length && !early) {
    paper.check = { complete: true, ...tally, at: new Date().toISOString() };
    return paper;
  }
  if (!process.env.ANTHROPIC_API_KEY || !all.length) {
    paper.check = { complete: false, ...tally, note: "The AI checker is not available right now." };
    return paper;
  }
  const work = [fresh.length ? aiCheck(fresh, ctx, tally) : Promise.resolve(true), early ? early.done : Promise.resolve(true), crossCheck(all, ctx, tally)];
  let timer;
  const results = await Promise.race([Promise.all(work), new Promise((r) => { timer = setTimeout(() => r(null), deadline); })]);
  clearTimeout(timer);
  join();
  const complete = Array.isArray(results) && results.every(Boolean);
  // Questions the checker did not finish are marked, so the teacher knows which ones to read closely.
  let unchecked = 0;
  if (!complete) for (const { q } of all) {
    if (q.meta?.bankId || CHECKED.has(q)) continue;
    q.check ||= { status: "fixed", notes: [] };
    q.check.unchecked = true;
    unchecked++;
  }
  paper.check = { complete, ...tally, ...(unchecked ? { unchecked } : {}), at: new Date().toISOString() };
  // One line in the server log per paper, to measure what the checker catches.
  console.log(JSON.stringify({ event: "paper_check", area: ctx.area, grade: ctx.grade, questions: all.length, ...paper.check }));
  return paper;
}

// Checks one remade question (the page shows its notes the same way).
export async function checkOne(question, ctx, passages) {
  const paper = { sections: [{ questions: [question], ...(passages ? { passages } : {}) }] };
  await checkPaper(paper, ctx);
  return question;
}

// ---------- "Past paper": is a new question too close to the teacher's model paper? ----------
// Same topic, same kind of question and common phrases ("Study the diagram below") are expected.
// Too close means the same question or passage, or the same with only a few words or numbers changed.

export const addNote = note;

const words = (s) => String(s || "").toLowerCase().normalize("NFKC").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const N = 5;
function grams(w) {
  const out = [];
  for (let i = 0; i + N <= w.length; i++) out.push(w.slice(i, i + N).join(" "));
  return out;
}
// share: part of the text's 5-word runs that are also in the model; run: longest run of words in a row shared with it.
function overlap(text, modelGrams) {
  const g = grams(words(text));
  let hit = 0, run = 0, best = 0;
  for (const x of g) {
    if (modelGrams.has(x)) { hit++; run++; best = Math.max(best, run); } else run = 0;
  }
  return { share: g.length ? hit / g.length : 0, run: best ? best + N - 1 : 0, size: g.length + N - 1 };
}
const questionText = (q) => [q.stem, ...(q.options || []), ...(q.parts || []).map((p) => p.text)].filter(Boolean).join(" ");

// Compares in code with the model paper's text (a Word file or pasted text). Free and exact.
function closeByText(items, passages, modelText) {
  const mg = new Set(grams(words(modelText)));
  const out = { questions: new Set(), passages: new Set() };
  if (!mg.size) return out;
  for (const { q, no } of items) {
    const o = overlap(questionText(q), mg);
    if (o.run >= 12 || (o.size >= 8 && o.share >= 0.5)) out.questions.add(no);
  }
  for (const [id, p] of Object.entries(passages || {})) {
    const o = overlap(p.text, mg);
    if (o.run >= 15 || (o.size >= 20 && o.share >= 0.3)) out.passages.add(id);
  }
  return out;
}

const copyTool = {
  name: "report_copies",
  description: "Report new questions or passages that copy the model paper.",
  input_schema: {
    type: "object",
    properties: {
      copies: {
        type: "array",
        items: {
          type: "object",
          properties: {
            no: { type: "integer", description: "Question number; 0 when reporting a passage" },
            passage: { type: "string", description: "Passage id when reporting a passage, else empty" },
            note: { type: "string", description: "Which model question or passage it copies, in a few words" },
          },
          required: ["no", "passage"],
        },
      },
    },
    required: ["copies"],
  },
};

// Photos or a PDF of the model paper: the AI compares them with the new questions.
async function closeByAI(items, passages, modelBlocks) {
  const prompt = [
    ...modelBlocks,
    { type: "text", text: `The teacher shared the model paper above. A NEW paper was written to be like it: same layout and kinds of questions, but new questions. Report each new question or passage that copies the model: the same question or text, or the same with only a few words, names or numbers changed.
Do NOT report a question only because it tests the same topic or skill, is the same kind of question, or uses common exam phrases ("Study the diagram below", "Read the passage and answer the questions"). That is expected.
Call report_copies once; use an empty list if nothing is copied.

THE NEW QUESTIONS:\n\n${writeItems(items, passages, false)}` },
  ];
  const r = await call(copyTool, prompt, "low");
  const out = { questions: new Set(), passages: new Set() };
  for (const c of Array.isArray(r.copies) ? r.copies : []) {
    if (c.passage && passages?.[c.passage]) out.passages.add(String(c.passage));
    else if (Number(c.no) > 0) out.questions.add(Number(c.no));
  }
  return out;
}

// items: [{ q, no }]. model: { text, blocks } where blocks are the photos/PDF as message content (or null).
// Returns the numbers of questions and the ids of passages that are too close. Never throws.
export async function findCopies(items, passages, model) {
  const found = closeByText(items, passages, model.text);
  if (model.blocks?.length && process.env.ANTHROPIC_API_KEY && items.length) {
    try {
      const ai = await closeByAI(items, passages, model.blocks);
      ai.questions.forEach((n) => found.questions.add(n));
      ai.passages.forEach((id) => found.passages.add(id));
    } catch {
      found.failed = true;
    }
  }
  return found;
}
