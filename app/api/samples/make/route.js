import { generatePaper } from "@/lib/generate";
import { keepSample, listSamples, oneSample } from "@/lib/library";
import { aiBusy, getUser, isOwner, json, teacherError } from "@/lib/server";
import { LEARNING_AREAS, STAGES, gradeName, isIndigenous, strandsFor } from "@/lib/curriculum";
import { isLowerGrade, isPreGrade, kjseaPapers } from "@/lib/kjsea";

export const maxDuration = 300;

// Owner only: make the free sample paper of each class, one class at a time (app/samples).
// A class is a grade and learning area with a full design. Indigenous languages are left out:
// each language needs its own sample, made by hand from the main page.
// Order: Junior School first, then Upper Primary, Lower Primary and Pre-Primary (most teachers first).
const ORDER = ["jss", "upper", "lower", "pp"];
function classes() {
  const out = [];
  for (const id of ORDER) {
    const stage = STAGES.find((s) => s.id === id);
    for (const grade of stage.grades) for (const area of LEARNING_AREAS[id]) {
      if (isIndigenous(area) || !strandsFor(area, grade).length) continue;
      out.push({ area, grade: String(grade), label: `${gradeName(grade)} · ${area}` });
    }
  }
  return out;
}
const gradeOf = (g) => (/^\d+$/.test(String(g)) ? Number(g) : String(g));

// The same paper a teacher gets with the main page's usual settings and "Tick all".
function sampleConfig(area, grade) {
  const g = gradeOf(grade);
  const topics = strandsFor(area, g).flatMap((s) => s.subStrands.map((sub) => ({ grade: g, strand: s.strand, subStrand: sub })));
  return {
    grade: g, learningArea: area, includeGrades: [g], topics, customTopics: "",
    difficulty: "balanced", competencies: [], values: [], useBlooms: false, blooms: [],
    kicdAligned: true, britishEnglish: true, diagrams: true, format: "mixed", source: "curriculum", kind: "strands", paper: null,
    sources: { curriculum: true, notes: false, paper: false },
    mcq: { count: 20, marks: 1 }, structured: { count: 3, marks: 10 },
    ...youngLayout(area, g),
  };
}
// PP1 to Grade 3: the short task paper these classes really sit (lib/kjsea.js: PP 6 tasks of 5 marks,
// Grades 1-3 10 tasks of 5 marks), not 20 multiple-choice and 3 long questions (Fredrick, Dec 2026:
// the PP1 Language Activities sample was "not their level").
function youngLayout(area, g) {
  if (!isPreGrade(g) && !isLowerGrade(g)) return {};
  const p = kjseaPapers(g, area)?.["1"];
  return p ? { kind: "full", paper: "1", format: p.format, mcq: { ...p.mcq }, structured: { ...p.structured } } : {};
}

async function owner(req) {
  const user = await getUser(req);
  return isOwner(user) ? user : null;
}

// ?check=1: only "is this the owner?" (for the menu link). ?open=area|grade: one sample to look at.
// Otherwise: every class and whether it has a sample.
export async function GET(req) {
  try {
    if (!(await owner(req))) return json({ error: "Only the owner can open this page." }, 403);
    const u = new URL(req.url);
    if (u.searchParams.get("check")) return json({ owner: true });
    const open = u.searchParams.get("open");
    if (open) {
      const [area, grade] = open.split("|");
      const s = await oneSample(area, grade);
      return s ? json(s) : json({ error: "This class has no sample paper yet." }, 404);
    }
    const have = new Set((await listSamples()).filter((r) => r.paper_key === "own" && !r.lang).map((r) => `${r.area}|${r.grade}`));
    return json({ classes: classes().map((c) => ({ ...c, done: have.has(`${c.area}|${c.grade}`) })) });
  } catch (e) {
    console.error(e);
    return json({ error: teacherError(e, "Could not load the sample papers. Please try again.") }, 500);
  }
}

// { area, grade, redo }: make that class's sample paper and save it (redo replaces the one saved before).
export async function POST(req) {
  try {
    if (!(await owner(req))) return json({ error: "Only the owner can make sample papers." }, 403);
    const { area, grade, redo } = await req.json();
    const known = classes().find((c) => c.area === area && c.grade === String(grade));
    if (!known) return json({ error: "That class is not on the list." }, 400);
    const config = sampleConfig(known.area, known.grade);
    const paper = await generatePaper(config, { sample: true, recent: [] });
    if (paper.demo) return json({ error: "The AI key is not set, so no real paper was made." }, 500);
    if (!paper.check?.complete) return json({ error: "The paper was made but not fully checked. Try again." }, 500);
    if (!(await keepSample(config, paper, { replace: !!redo, key: "own" }))) return json({ error: "The paper was made but could not be saved. Try again." }, 500);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    if (aiBusy(e)) return json({ error: "The AI is busy. Waiting a minute.", busy: true }, 503);
    return json({ error: teacherError(e, "Making this paper failed. Try again.") }, 500);
  }
}
