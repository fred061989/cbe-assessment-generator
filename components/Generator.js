"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { levelsFor } from "@/lib/rubric";
import { BLOOMS, CORE_COMPETENCIES, CORE_VALUES, DIFFICULTY, isIndigenous, LEARNING_AREAS, STAGES, areaLabel, gradeChip, gradeName, cleanLanguage, stageOfGrade } from "@/lib/curriculumBasics";
import { INDIGENOUS_LANGUAGES, hasDesign, strandsFor } from "@/lib/strands";
import { api, downloadBlob, formatMinutes, loadLocal, prefs, recentFor, removeLocal, saveLocal, supabase, uid, whatsappLink } from "@/lib/client";
import { FREE_CHANGES, paidInfo, placeQuestions, qidsOf, tidyBuilt, totalMarks, withIds } from "@/lib/paper";
import { poemsOf } from "@/lib/poem";
import dynamic from "next/dynamic";
import Icon from "./Icon";
import PrintPages from "./PrintPages";
import { BASE } from "@/lib/base";
import { LIT_REST, paperSlots, projectMarks, projectOf, firstPaper, hasFullPapers, isKpseaGrade, isLiterature, isLowerGrade, isPreGrade, kjseaPapers, paperFacts, paperParts } from "@/lib/kjsea";

// The paper view, the sample pages and the camera load only when they are needed, so the first page opens fast.
const PaperView = dynamic(() => import("./PaperView"), { ssr: false, loading: () => <p className="muted"><span className="spin" /> Opening the paper…</p> });
const AddQuestion = dynamic(() => import("./AddQuestion"), { ssr: false });
const CheckSummary = dynamic(() => import("./PaperView").then((m) => m.CheckSummary), { ssr: false });
const Camera = dynamic(() => import("./Camera"), { ssr: false });

const thisYear = new Date().getFullYear();

// "New question" and "Change it" together, per paper.
const MAX_CHANGES = 10;

const DEFAULT_CFG = {
  grade: 7, learningArea: "English", includeGrades: [7], topics: [], customTopics: "",
  difficulty: "balanced", competencies: [], values: [], useBlooms: false, blooms: [],
  kicdAligned: true, britishEnglish: true, diagrams: true, format: "mixed", source: "curriculum", kind: "strands", paper: null,
  sources: { curriculum: true, notes: false, paper: false },
  picked: {}, // what the teacher has chosen so far: { grade, area, kind }. Next shows only after a choice.
  mcq: { count: 20, marks: 1 }, structured: { count: 3, marks: 10 },
};
const DEFAULT_HEAD = {
  school: "", examTitle: "End of Term Assessment", term: "Term 1", year: String(thisYear), minutes: 90,
  showName: true, showAdm: true, showClass: true, showDate: false, showRubric: true, colorPictures: true, instructions: "",
};

// Sample papers fetched in this visit, by address (with "v", an address always means the same paper).
const sampleCache = new Map();
function getSample(url) {
  if (!sampleCache.has(url)) {
    const p = fetch(BASE + url).then((r) => (r.ok ? r.json() : Promise.reject(new Error("Could not open the sample."))));
    p.catch(() => sampleCache.delete(url));
    sampleCache.set(url, p);
  }
  return sampleCache.get(url);
}

// A random code for one paper being made (lib/ready.js): 32 letters and digits.
function newTicket() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 32);
}
const LOST = "The paper did not reach your phone or computer. Please try again.";
// No answer from the server at all, or not a proper one: the paper may still be coming.
const lostAnswer = (e) => !e?.data || e.data.error === "The server did not answer properly. Please try again." || e.message === LOST;

export default function Generator() {
  const [cfg, setCfg] = useState(DEFAULT_CFG);
  const [notes, setNotes] = useState({ text: "", files: [] }); // teacher's own notes: used to set the paper, never saved
  const [model, setModel] = useState({ text: "", files: [] }); // a past paper to follow: used once, never saved
  const [head, setHead] = useState(DEFAULT_HEAD);
  const [doc, setDoc] = useState(null); // { localId, id, ownerKey, isOnline, config, paper }
  const [payOpen, setPayOpen] = useState(false); // the payment box, when a paper is first printed
  const [addOpen, setAddOpen] = useState(""); // the "Add a question" sheet: "" closed, or the tab it opens on
  const [shareAt, setShareAt] = useState(null); // { si, qi }: the teacher's own question being shared
  const [freeLeft, setFreeLeft] = useState(null); // free papers left this year (from the server; none for the owner)
  const [loading, setLoading] = useState(false);
  // A paper takes minutes. If the internet drops while it waits, the page asks for it again with its ticket
  // (lib/ready.js keeps the finished paper for a day).
  const [finding, setFinding] = useState(false);
  useEffect(() => {
    const t = prefs("ticket");
    if (t?.id && Date.now() - t.at < 8 * 60_000) findPaper(t);
    else if (t) prefs("ticket", null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Busy minute: seconds left before the page tries again by itself (0 = not waiting).
  const [busyWait, setBusyWait] = useState(0);
  const busyTries = useRef(0);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [showScheme, setShowScheme] = useState(false);
  const [exportMode, setExportMode] = useState("both");
  // On a phone the paper shows as its printed pages (PrintPages); the normal view if that fails.
  const [phone, setPhone] = useState(false);
  const [printFailed, setPrintFailed] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  const [busyKey, setBusyKey] = useState("");
  const [undo, setUndo] = useState(null); // the question before the last "Change it", for Undo
  const [busy, setBusy] = useState("");
  // After a paper is made (or opened) it gets the whole screen; "Back to settings" or the phone's back button
  // shows the steps again, and "View paper" returns to it (Fredrick, Dec 2026: the page was too busy).
  const [paperOnly, setPaperOnly] = useState(false);
  const [dlOpen, setDlOpen] = useState(false);
  const showPaper = () => { setPaperOnly(true); setDlOpen(false); setTimeout(() => window.scrollTo({ top: 0 }), 50); };
  const leavePaper = () => { setDlOpen(false); if (window.history.state?.elimuPaper) window.history.back(); else setPaperOnly(false); };
  useEffect(() => {
    if (!paperOnly) return;
    if (!window.history.state?.elimuPaper) window.history.pushState({ ...(window.history.state || {}), elimuPaper: true }, "");
    const onPop = () => { setPaperOnly(false); setDlOpen(false); setTimeout(() => window.scrollTo({ top: 0 }), 50); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [paperOnly]);
  const [toast, setToast] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [publish, setPublish] = useState(null);
  const [user, setUser] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginWhy, setLoginWhy] = useState(""); // why sign-in is asked for, shown in the box
  // Only one strand list is open at a time. undefined = the teacher has not opened or closed one yet.
  const [openStrand, setOpenStrand] = useState(undefined);
  // When a strand opens, the one above it may close. Keep the tapped strand where the finger was: no jump.
  const strandAnchor = useRef(null);
  useLayoutEffect(() => {
    const a = strandAnchor.current;
    strandAnchor.current = null;
    if (!a || !a.el.isConnected) return;
    const moved = a.el.getBoundingClientRect().top - a.top;
    if (Math.abs(moved) < 1) return;
    const box = a.el.closest(".flip");
    const boxScrolls = box && /(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight;
    if (boxScrolls) box.scrollTop += moved; else window.scrollBy(0, moved);
  }, [openStrand]);
  const [step, setStep] = useState(1); // the form shows one step at a time
  const formRef = useRef(null);
  const previewRef = useRef(null);
  const online = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

  // Restore school details and sign-in state.
  useEffect(() => {
    const saved = prefs("head");
    if (saved) setHead((h) => ({ ...h, ...saved, year: String(thisYear) }));
    const s = supabase();
    if (!s) return;
    s.auth.getSession().then(({ data }) => setUser(data?.session?.user || null));
    const { data: sub } = s.auth.onAuthStateChange((_e, session) => setUser(session?.user || null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    prefs("head", { school: head.school, showName: head.showName, showAdm: head.showAdm, showClass: head.showClass, showDate: head.showDate, showRubric: head.showRubric, colorPictures: head.colorPictures });
  }, [head.school, head.showName, head.showAdm, head.showClass, head.showDate, head.showRubric, head.colorPictures]);

  const stage = stageOfGrade(cfg.grade);
  const areas = LEARNING_AREAS[stage.id];
  const earlierGrades = stage.grades.slice(0, Math.max(0, stage.grades.indexOf(cfg.grade)));

  const set = (patch) => setCfg((c) => ({ ...c, ...patch }));
  // Step 2: the curriculum, the teacher's notes and a past paper can be combined.
  const src = { on: sourcesOf(cfg), summary: sourceSummary(sourcesOf(cfg)) };
  function toggleSource(id) {
    const on = { ...sourcesOf(cfg), [id]: !sourcesOf(cfg)[id] };
    if (!on.curriculum && !on.notes && !on.paper) return flash("Choose at least one.");
    set({ sources: on });
  }
  // Step 2: a full junior school paper (Paper 1 or 2), a test on chosen strands, or a paper like a past paper.
  const kind = kindOf(cfg);
  const papers = kjseaPapers(cfg.grade, cfg.learningArea);
  // A whole 604 or 605 paper covers the whole year in each of its learning areas, so step 3 has nothing to tick.
  const wholeParts = paperParts(cfg);
  function applyPaper(key, base = cfg) {
    const p = kjseaPapers(base.grade, base.learningArea)?.[key];
    if (!p || p.soon) return;
    const on = sourcesOf(base);
    setCfg({ ...base, kind: "full", paper: key, format: p.format, mcq: { ...p.mcq }, structured: { ...p.structured }, project: p.project || undefined,
      sources: { curriculum: on.curriculum || !on.notes, notes: on.notes, paper: false } });
    const [name, sub] = p.title.includes(":") ? p.title.split(":").map((x) => x.trim()) : ["", ""];
    setHead((h) => ({ ...h, minutes: p.minutes, national: true, paperCode: p.code, paperName: name, paperSub: sub, subject: p.subject || "", timeText: p.project?.time || "" }));
  }
  function chooseKind(k) {
    const on = sourcesOf(cfg);
    const picked = { ...cfg.picked, kind: true };
    if (k === "full") return applyPaper(cfg.paper && papers?.[cfg.paper] && !papers[cfg.paper].soon ? cfg.paper : firstPaper(papers), { ...cfg, picked });
    setHead((h) => ({ ...h, national: false, timeText: "" }));
    if (k === "like") return set({ kind: "like", picked, sources: { ...on, paper: true } });
    set({ kind: "strands", picked, sources: { curriculum: on.curriculum || !on.notes, notes: on.notes, paper: false } });
  }
  // After the class or subject changes, a full paper takes that subject's layout, or falls back to a strand test.
  function reclass(patch) {
    const n = { ...cfg, ...patch };
    if (kindOf(n) !== "full") return set(patch);
    const ps = kjseaPapers(n.grade, n.learningArea);
    const key = ps && (ps[n.paper] && !ps[n.paper].soon ? n.paper : firstPaper(ps));
    if (key) return applyPaper(key, n);
    set({ ...patch, kind: "strands" });
    setHead((h) => ({ ...h, national: false, timeText: "" }));
  }
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  // A whole 604/605 paper ticks sub-strands in several learning areas: those topics carry their "area".
  const topicKey = (t) => `${t.area || ""}|${t.grade}|${t.strand}|${t.subStrand}`;
  const hasTopic = (t) => cfg.topics.some((x) => topicKey(x) === topicKey(t));
  const toggleTopic = (t) => set({ topics: hasTopic(t) ? cfg.topics.filter((x) => topicKey(x) !== topicKey(t)) : [...cfg.topics, t] });
  const toggleStrand = (grade, s, area) => {
    const all = s.subStrands.map((sub) => ({ ...(area ? { area } : {}), grade, strand: s.strand, subStrand: sub }));
    const allOn = all.every(hasTopic);
    const rest = cfg.topics.filter((x) => !((x.area || "") === (area || "") && x.grade === grade && x.strand === s.strand));
    set({ topics: allOn ? rest : [...rest, ...all] });
  };
  // Full papers: the parts that need a certain kind of content (composition, poem, ...), checked in step 3.
  const slots = paperSlots({ ...cfg, kind });
  const questionCount = (cfg.format !== "structured" ? Number(cfg.mcq.count) || 0 : 0) + (cfg.format !== "mcq" ? Number(cfg.structured.count) || 0 : 0);
  // Everything "Tick all" ticks: every sub-strand of the grades shown (each area of a whole paper).
  const allTopics = (wholeParts ? wholeParts.map((p) => [p.area, true]) : [[cfg.learningArea, false]]).flatMap(([area, tag]) =>
    (cfg.includeGrades?.length ? cfg.includeGrades : [cfg.grade]).flatMap((g) => strandsFor(area, g).flatMap((s) => s.subStrands.map((sub) => ({ ...(tag ? { area } : {}), grade: g, strand: s.strand, subStrand: sub })))));
  const allTicked = allTopics.length > 0 && allTopics.every(hasTopic);

  const chooseGrade = (g) => {
    const st = stageOfGrade(g);
    const area = LEARNING_AREAS[st.id].includes(cfg.learningArea) ? cfg.learningArea : LEARNING_AREAS[st.id][0];
    reclass({ grade: g, includeGrades: [g], topics: [], learningArea: area, picked: { ...cfg.picked, grade: true } });
  };

  const choice = cfg.format !== "mcq" && cfg.structured.choice && cfg.structured.count > 1;
  const plannedTotal = projectOf(cfg) ? projectMarks(cfg.project) : isLiterature(cfg) ? (Number(cfg.structured.compMarks) || 15) + LIT_REST : (cfg.format === "structured" ? 0 : cfg.mcq.count * cfg.mcq.marks) + (cfg.format !== "mcq" ? (cfg.structured.count - (choice ? 1 : 0)) * cfg.structured.marks : 0);
  const header = useMemo(
    () => ({ ...head, time: formatMinutes(head.minutes), learningArea: areaLabel(doc?.config || cfg), grade: (doc?.config || cfg).grade }),
    [head, doc, cfg]
  );

  const keepLocal = (d) => saveLocal(d, user ? 30 : 5);
  // The teacher's last paper on this device, offered in "Welcome back" (one tap to open it again).
  const [lastPaper, setLastPaper] = useState(null);
  useEffect(() => { setLastPaper(loadLocal()[0] || null); }, []);
  // "Welcome back" can be closed. It stays closed until there is a newer paper.
  const welcomeKey = (p) => String(p?.savedAt || p?.createdAt || "none");
  const [welcomeHidden, setWelcomeHidden] = useState(false);
  useEffect(() => { setWelcomeHidden(prefs("welcomeHidden") === welcomeKey(loadLocal()[0])); }, []);
  const hideWelcome = () => { prefs("welcomeHidden", welcomeKey(lastPaper)); setWelcomeHidden(true); };
  const [downloaded, setDownloaded] = useState(false); // after a download: offer to sign in to keep papers
  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 3500); };

  // One step is open at a time; the others show their choice on one line (tap to open).
  const moved = useRef(false);
  const goStep = (n) => {
    const next = Math.min(STEPS.length, Math.max(1, n));
    if (next === step) return;
    moved.current = true;
    setStep(next);
    setError("");
  };
  // Bring the open step into view (not on the first load).
  useEffect(() => {
    if (!moved.current) return;
    const el = document.getElementById(`step-${step}`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 70 || r.top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);
  // What each step is set to, in a few words, for its closed row.
  // Next shows only once the teacher has made the choice on that step; later steps open after it.
  const chosen = (n) => n === 1 ? Boolean(cfg.picked.grade && cfg.picked.area)
    : n === 2 ? Boolean(cfg.picked.kind)
    : n === 3 ? kind === "like" || (src.on.curriculum && (cfg.topics.length > 0 || cfg.customTopics.trim() !== "")) || (src.on.notes && notesFilled(notes))
    : true;
  const canOpen = (n) => Array.from({ length: n - 1 }, (_, i) => i + 1).every(chosen);
  const stepSummary = (n) => {
    if (n === 1 && !chosen(1)) return "Not chosen yet";
    if (n === 2 && !chosen(2)) return "Not chosen yet";
    if (n === 1) return `${gradeName(cfg.grade)} · ${cfg.learningArea}${isIndigenous(cfg.learningArea) && cleanLanguage(cfg.language) ? ` (${cleanLanguage(cfg.language)})` : ""}`;
    if (n === 2) {
      if (kind === "full" && papers?.[cfg.paper]) return `Full paper${papers[cfg.paper].title === "Paper" ? "" : `: ${papers[cfg.paper].title}`}${papers[cfg.paper].code ? ` (${papers[cfg.paper].code})` : ""}`;
      if (kind === "like") return notesFilled(model) ? "A paper like my past paper" : "A paper like my past paper (not added yet)";
      return "My own test";
    }
    if (n === 3) {
      const parts = [];
      if (src.on.curriculum) {
        const k = cfg.topics.length;
        parts.push(k ? `Curriculum: ${k} sub-strand${k === 1 ? "" : "s"}` : cfg.customTopics.trim() ? "Curriculum: your topics" : "Curriculum: none ticked yet");
      }
      if (src.on.notes) parts.push(notesFilled(notes) ? "My notes" : "My notes (not added yet)");
      return parts.join(" + ") || "The past paper's topics";
    }
    return "";
  };
  const partSummary = (id) => {
    if (id === "hard") {
      const extra = cfg.competencies.length + cfg.values.length + (cfg.useBlooms ? cfg.blooms.length : 0);
      return `${DIFFICULTY.find((d) => d.id === cfg.difficulty)?.label || "Balanced mix"}${extra ? ` · ${extra} extra${extra === 1 ? "" : "s"}` : ""}`;
    }
    if (id === "format") {
      const what = projectOf(cfg) ? `${cfg.project.tasks.length} ${cfg.project.tasks.length === 1 ? "task" : "tasks"}` : isLiterature(cfg) ? "Composition + 4 literature questions" : cfg.format === "mcq" ? `${cfg.mcq.count} multiple choice` : cfg.format === "structured" ? `${cfg.structured.count} written questions` : `Section A ${cfg.mcq.count} + Section B ${cfg.structured.count}`;
      return `${what} · ${plannedTotal} marks`;
    }
    return [head.examTitle, head.term].filter(Boolean).join(", ") || "Cover page";
  };
  // The last step ends with the button that makes the paper; the steps before it end with Next.
  const makeButton = (
    <button className="btn primary big make" onClick={generate} disabled={loading || finding || busyWait > 0}>
      {finding ? <><span className="spin" /> Getting your paper…</> : busyWait > 0 ? <><span className="spin" /> Waiting for your turn…</> : loading ? <><span className="spin" /> Setting your paper…</> : <><Icon name="sparkle" size={18} /> Make my paper</>}
    </button>
  );
  // Step 2: once the class and paper are chosen, the teacher can see a sample of that paper before going on.
  const sampleLink = (
    <button className="linkbtn see-sample" onClick={async () => { if (!(await openClassSamples(cfg))) flash("A sample of this paper is coming soon."); }}>
      <Icon name="file" size={16} /> Sample paper ›
    </button>
  );
  const [part, setPart] = useState(null); // which tab of the Paper settings panel is open (null: closed)
  const [showEarlier, setShowEarlier] = useState(false);
  useEffect(() => {
    if (!part) return;
    const close = (e) => { if (e.key === "Escape") setPart(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [part]);
  const notYet = (n) => (n === 3 && /not added yet|none ticked/.test(stepSummary(3))) || (n === 2 && /not added yet/.test(stepSummary(2)));
  // The three tabs of the Paper settings panel (what the old step 4 held).
  const settingsBody = (id) => (
    <>
                    {id === "hard" && <>
            <div className="field slide">
              {/* How hard: one line the teacher slides left (easier) or right (harder). */}
              <input type="range" min={0} max={2} step={1} aria-label="Level"
                value={Math.max(0, SLIDE.indexOf(cfg.difficulty === "moderate" ? "balanced" : cfg.difficulty))}
                onChange={(e) => set({ difficulty: SLIDE[Number(e.target.value)] })} />
              <div className="slide-ends">{SLIDE.map((id) => <button key={id} className={cfg.difficulty === id ? "on" : ""} onClick={() => set({ difficulty: id })}>{DIFFICULTY.find((d) => d.id === id).label}</button>)}</div>
              <p className="slide-say"><b>{DIFFICULTY.find((d) => d.id === cfg.difficulty)?.label}:</b> {DIFF_UI[cfg.difficulty]?.say.toLowerCase()}.</p>
            </div>
            <div className="extras">
              <span className="extras-label">Optional</span>
              <Extra label="Core competencies" hint="Tag each question with the skill it measures"
                open={showComp || cfg.competencies.length > 0} count={cfg.competencies.length}
                onToggle={(on) => { setShowComp(on); if (!on) set({ competencies: [] }); }}>
                <div className="chips">{CORE_COMPETENCIES.map((c) => <button key={c} className={`chip ${cfg.competencies.includes(c) ? "on" : ""}`} onClick={() => set({ competencies: toggle(cfg.competencies, c) })}>{c}</button>)}</div>
              </Extra>
              <Extra label="Core values" hint="Bring values into the questions through everyday Kenyan settings"
                open={showVals || cfg.values.length > 0} count={cfg.values.length}
                onToggle={(on) => { setShowVals(on); if (!on) set({ values: [] }); }}>
                <div className="chips">{CORE_VALUES.map((c) => <button key={c} className={`chip ${cfg.values.includes(c) ? "on" : ""}`} onClick={() => set({ values: toggle(cfg.values, c) })}>{c}</button>)}</div>
              </Extra>
              <Extra label="Bloom's taxonomy levels" hint="Aim the questions at chosen thinking levels"
                open={cfg.useBlooms} count={cfg.blooms.length}
                onToggle={(on) => set({ useBlooms: on, blooms: on ? cfg.blooms : [] })}>
                <div className="chips">{BLOOMS.map((b) => <button key={b.id} title={b.hint} className={`chip ${cfg.blooms.includes(b.id) ? "on" : ""}`} onClick={() => set({ blooms: toggle(cfg.blooms, b.id) })}>{b.id}</button>)}</div>
              </Extra>
            </div>
                              </>}
                    {id === "format" && <>
            {kind === "full" && papers?.[cfg.paper] && (
              <p className="src-summary"><Icon name="info" size={18} /><span>Set like the national {papers[cfg.paper].code} paper. You can change anything below. <button className="linkbtn" onClick={() => applyPaper(cfg.paper)}>Reset to the full-paper layout</button></span></p>
            )}
            <div className="formats three">
              <button className={`fmt ${cfg.format === "mcq" ? "on" : ""}`} onClick={() => set({ format: "mcq" })}><b>Multiple choice</b><small>Quick to mark</small></button>
              <button className={`fmt ${cfg.format === "mixed" ? "on" : ""}`} onClick={() => set({ format: "mixed" })}><b>Section A + B</b><small>Multiple choice + written</small></button>
              <button className={`fmt ${cfg.format === "structured" ? "on" : ""}`} onClick={() => set({ format: "structured" })}><b>Written only</b><small>Structured answers</small></button>
            </div>
            {cfg.format !== "structured" && (
              <div className="row2">
                <Num label={cfg.format === "mixed" ? "Section A questions" : "Number of questions"} value={cfg.mcq.count} min={1} max={60} onChange={(v) => set({ mcq: { ...cfg.mcq, count: v } })} />
                <Num label="Marks each" value={cfg.mcq.marks} min={1} max={5} onChange={(v) => set({ mcq: { ...cfg.mcq, marks: v } })} />
              </div>
            )}
            {isLiterature(cfg) && (
              <>
                <div className="row2"><Num label="Composition marks" value={Number(cfg.structured.compMarks) || 15} min={5} max={30} onChange={(v) => set({ structured: { ...cfg.structured, compMarks: v } })} /></div>
                <p className="hint">{/Kiswahili/.test(cfg.learningArea) ? "Then fasihi simulizi 10, novela 10, tamthilia 10 and ushairi 5 marks." : "Then oral narrative 10, poem 5, play 10 and novella 10 marks."}</p>
              </>
            )}
            {projectOf(cfg) && <p className="hint">{cfg.project.tasks.map((t, i) => `Task ${i + 1}${t.area ? ` (${t.area})` : ""}: ${t.marks} marks`).join(" · ")}. The tasks follow the usual layout of this paper.</p>}
            {cfg.format !== "mcq" && !isLiterature(cfg) && !projectOf(cfg) && (
              <div className="row2">
                <Num label={cfg.format === "mixed" ? "Section B questions" : "Number of questions"} value={cfg.structured.count} min={1} max={20} onChange={(v) => set({ structured: { ...cfg.structured, count: v } })} />
                <Num label="Marks each" value={cfg.structured.marks} min={2} max={30} onChange={(v) => set({ structured: { ...cfg.structured, marks: v } })} />
              </div>
            )}
            {cfg.format !== "mcq" && cfg.structured.count > 1 && !isLiterature(cfg) && !projectOf(cfg) && (
              <label className="check"><input type="checkbox" checked={Boolean(cfg.structured.choice)} onChange={(e) => set({ structured: { ...cfg.structured, choice: e.target.checked } })} /> Give learners a choice: &quot;Answer EITHER … OR …&quot; (they answer one)</label>
            )}
            <div className="total"><span>Total</span><b>{plannedTotal} marks</b></div>
            <details className="more">
              <summary>More settings <small>style, spelling, diagrams, colour</small></summary>
              <label className="check"><input type="checkbox" checked={cfg.kicdAligned} onChange={(e) => set({ kicdAligned: e.target.checked })} /> Align to the curriculum and standard exam style</label>
              <label className="check"><input type="checkbox" checked={cfg.britishEnglish} onChange={(e) => set({ britishEnglish: e.target.checked })} /> British English spelling (colour, organise, centre)</label>
              <label className="check"><input type="checkbox" checked={cfg.diagrams !== false} onChange={(e) => set({ diagrams: e.target.checked })} /> Include diagrams, graphs, tables and drawing questions where useful</label>
              {cfg.diagrams !== false && <label className="check"><input type="checkbox" checked={head.colorPictures !== false} onChange={(e) => setHead({ ...head, colorPictures: e.target.checked })} /> Pictures in colour (untick for black and white, best for photocopying)</label>}
            </details>
                              </>}
                    {id === "cover" && <>
            {kind === "full" && head.paperCode && (
              <Field label="Cover style">
                <div className="formats">
                  <button className={`fmt ${head.national ? "on" : ""}`} onClick={() => setHead({ ...head, national: true })}><b>National style</b><small>Candidate box, {head.paperCode}, instructions and the marks table by task</small></button>
                  <button className={`fmt ${!head.national ? "on" : ""}`} onClick={() => setHead({ ...head, national: false })}><b>School style</b><small>Name, admission number and class</small></button>
                </div>
              </Field>
            )}
            <Field label="School name"><input value={head.school} placeholder="e.g. Midida Junior School" onChange={(e) => setHead({ ...head, school: e.target.value })} /></Field>
            <Field label="Assessment title"><input value={head.examTitle} onChange={(e) => setHead({ ...head, examTitle: e.target.value })} /></Field>
            <div className="row3">
              <Field label="Term"><select value={head.term} onChange={(e) => setHead({ ...head, term: e.target.value })}>{["Term 1", "Term 2", "Term 3", ""].map((t) => <option key={t} value={t}>{t || "—"}</option>)}</select></Field>
              <Field label="Year"><input value={head.year} onChange={(e) => setHead({ ...head, year: e.target.value })} /></Field>
              <Num label="Time (minutes)" value={head.minutes} min={5} max={300} step={5} onChange={(v) => setHead({ ...head, minutes: v })} />
            </div>
            {!head.national && <>
            <div className="checks-row">
              {[["showName", "Learner's name"], ["showAdm", "Admission no."], ["showClass", "Class/stream"], ["showDate", "Date"]].map(([k, l]) => (
                <label key={k} className="check"><input type="checkbox" checked={head[k] !== false && !!head[k]} onChange={(e) => setHead({ ...head, [k]: e.target.checked })} /> {l}</label>
              ))}
            </div>
            <label className="check"><input type="checkbox" checked={head.showRubric !== false} onChange={(e) => setHead({ ...head, showRubric: e.target.checked })} /> Performance level column ({levelsFor(cfg.grade).length === 8 ? "EE1 to BE2" : "EE, ME, AE, BE"})</label>
            </>}
            {showOwn || head.instructions ? (
              <Field label="Own instructions (optional, one per line)"><textarea rows={2} autoFocus={showOwn && !head.instructions} value={head.instructions} onChange={(e) => setHead({ ...head, instructions: e.target.value })} /></Field>
            ) : <button className="linkbtn add-more" onClick={() => setShowOwn(true)}>+ Add your own instructions</button>}
                              </>}
    </>
  );
  // Step 3 ends with the settings on one line and Make my paper; on phones and laptops they stay in view.
  const ticked = cfg.topics.length;
  const makeFoot = (
    <div className="make-dock">
      {src.on.curriculum && !ticked && !cfg.customTopics.trim() ? <p className="make-count">Tick what you have taught first.</p>
        : <button className="set-line-mini" onClick={() => setPart("cover")}><span aria-hidden="true">⚙</span> Cover page · Marks · <u>Settings</u> ›</button>}
      {makeButton}
      {finding ? <p className="make-wait">Your internet dropped, but your paper is still being made. Keep this page open: it will appear here.</p>
        : busyWait > 0 ? <p className="make-wait">Many teachers are setting papers right now. Yours starts in about {busyWait} seconds. Keep this page open.</p>
        : loading ? <p className="make-wait">This takes a few minutes. Keep this page open.</p> : null}
    </div>
  );
  const stepRow = (n) => {
    const done = n < step;
    return (
      <button className={`acc-row${done ? " done" : ""}${notYet(n) ? " todo" : ""}${canOpen(n) ? "" : " locked"}`} disabled={!canOpen(n)} onClick={() => goStep(n)} aria-label={`${STEPS[n - 1]}: ${stepSummary(n)}. Open`}>
        <span className="acc-n">{done ? <Icon name="check" size={15} /> : n}</span>
        <span className="acc-t">
          {done ? <><b>{stepSummary(n)}</b><small>{STEPS[n - 1]}</small></> : <><b>{STEPS[n - 1]}</b><small>{stepSummary(n)}</small></>}
        </span>
        {canOpen(n) && (done ? <span className="acc-change">Change</span> : <span className="acc-chev"><Icon name="down" size={18} /></span>)}
      </button>
    );
  };


  // Remember the form on this device: a teacher who leaves halfway comes back to the same step,
  // and one who made a paper before finds the same class and settings ready.
  // Notes, photos and past papers are never kept.
  const [back, setBack] = useState(""); // "", "unfinished" or "again"
  const [ready, setReady] = useState(false);
  // A ready-made sample paper for first-time visitors. Shown on its own: it never changes the form or saves anything.
  const [sample, setSample] = useState(null);
  const [sampleBusy, setSampleBusy] = useState(false);
  async function openSample() {
    setSampleBusy(true);
    try {
      const r = await fetch(`${BASE}/sample/english-grade9-paper1.json`);
      if (!r.ok) throw new Error();
      setSample({ ...(await r.json()), whole: true, library: true, example: true });
      setShowScheme(false);
      setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch {
      flash("Could not open the sample paper. Check your internet and try again.");
    } finally {
      setSampleBusy(false);
    }
  }
  // Laptop: the empty paper space shows a sample paper, read only, as its PDF pages. Before a class is chosen it is
  // the Grade 9 English example; once the teacher picks a class and paper, it is that class's own sample, or an
  // empty space when the class has none yet (never another class's paper).
  // Phones skip it (the paper space is hidden there until a paper is made, and it saves data).
  const [example, setExample] = useState(null);
  const [classPeek, setClassPeek] = useState(null); // { key, sample } for the chosen class
  const wide = () => typeof window !== "undefined" && window.matchMedia("(min-width: 901px)").matches;
  useEffect(() => {
    if (!wide()) return;
    fetch(`${BASE}/sample/english-grade9-paper1.json`).then((r) => (r.ok ? r.json() : null)).then((d) => d && setExample(d)).catch(() => {});
  }, []);
  // Which classes have a sample paper, loaded once (a small list), so the page knows at once and fetches only
  // samples that exist. Samples already fetched are kept for the visit, and the site's cache keeps them too.
  const [sampleIdx, setSampleIdx] = useState(null);
  useEffect(() => {
    fetch(`${BASE}/api/samples?index=1`).then((r) => (r.ok ? r.json() : null)).then((d) => d?.samples && setSampleIdx(d.samples)).catch(() => {});
  }, []);
  // The address of a class's sample: null when the list says the class has no sample paper.
  const sampleUrl = (c, idx = sampleIdx) => {
    const lang = isIndigenous(c.learningArea) ? cleanLanguage(c.language) || "" : "";
    const key = c.kind === "full" && c.paper ? c.paper : "own";
    const q = { area: c.learningArea, grade: String(c.grade), lang, paper: key };
    if (idx) {
      const rows = idx.filter((x) => x.area === c.learningArea && x.grade === String(c.grade) && x.lang === lang).sort((a, b) => (a.v < b.v ? -1 : 1));
      const row = rows.find((x) => x.key === key) || rows[0];
      if (!row) return null;
      q.v = row.v;
    }
    return `/api/samples?${new URLSearchParams(q)}`;
  };
  const peekKey = cfg.picked.grade && cfg.picked.area ? [cfg.learningArea, cfg.grade, cfg.language || "", cfg.kind === "full" && cfg.paper ? cfg.paper : "own"].join("|") : "";
  useEffect(() => {
    if (!peekKey || !wide()) return;
    let stop = false;
    const url = sampleUrl(cfg);
    if (!url) { setClassPeek({ key: peekKey, sample: null }); return; }
    getSample(url).then((r) => {
      if (!stop) setClassPeek({ key: peekKey, sample: r.paper ? { config: { ...r.config, grade: cfg.grade, learningArea: cfg.learningArea, language: cfg.language }, header: head, paper: r.paper } : null });
    }).catch(() => { if (!stop) setClassPeek({ key: peekKey, sample: null }); });
    return () => { stop = true; };
  }, [peekKey, sampleIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  // As soon as a grade is picked, fetch that grade's samples quietly (laptops), so the learning area
  // shows its sample at once. On phones only the chosen class's sample is fetched, ready for "Sample paper ›".
  useEffect(() => {
    if (!sampleIdx || !cfg.picked.grade) return;
    if (wide()) for (const x of sampleIdx.filter((r) => r.grade === String(cfg.grade) && !r.lang).slice(0, 16))
      getSample(`/api/samples?${new URLSearchParams({ area: x.area, grade: x.grade, lang: "", paper: x.key, v: x.v })}`).catch(() => {});
    else if (cfg.picked.area) { const url = sampleUrl(cfg); if (url) getSample(url).catch(() => {}); }
  }, [sampleIdx, cfg.grade, cfg.picked.grade, cfg.picked.area, cfg.learningArea]); // eslint-disable-line react-hooks/exhaustive-deps
  const peekLoading = !!peekKey && classPeek?.key !== peekKey;
  const peek = peekKey ? (classPeek?.key === peekKey ? classPeek.sample : null) : example;
  const [peekScheme, setPeekScheme] = useState(false);
  // Setting a paper is paid: before paying, a teacher sees free sample questions for the class they chose.
  async function openClassSamples(c) {
    try {
      // No sample paper: the same address without "v" brings up to 5 sample questions instead.
      const url = sampleUrl(c) || `/api/samples?${new URLSearchParams({ area: c.learningArea, grade: String(c.grade), lang: c.language || "", paper: "own" })}`;
      const { questions, paper, config } = await getSample(url);
      if (!paper && !questions?.length) return false;
      setSample(paper ? {
        library: true, whole: true,
        config: { ...config, grade: c.grade, learningArea: c.learningArea, language: c.language },
        header: head,
        paper,
      } : {
        library: true,
        config: { grade: c.grade, learningArea: c.learningArea, language: c.language },
        header: { examTitle: "Sample questions", minutes: 0, showName: false, showAdm: false, showClass: false, showDate: false, showRubric: false },
        paper: { sections: [{ name: "", title: "", instructions: "", questions }] },
      });
      setShowScheme(false);
      setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      return true;
    } catch {
      return false;
    }
  }
  // Sample papers are shown as the on-screen paper, view only: it opens at once, with no extra download
  // (as PDF pages it took about 11 seconds on a slow phone, Dec 2026).
  const readOnlyPaper = (x, scheme) => <PaperView header={{ ...x.header, time: formatMinutes(x.header.minutes), learningArea: areaLabel(x.config), grade: x.config.grade }} paper={x.paper} editing={false} showScheme={scheme} onChange={() => {}} onRegenerate={() => {}} busyKey={null} onUpload={() => {}} />;
  function closeSample() {
    setSample(null);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }
  // Signed in (code, Google or email link): close the sign-in box, and if the teacher
  // was buying 5 papers, open the payment box again with 5 papers picked.
  useEffect(() => {
    if (!user || !ready) return;
    setLoginOpen(false);
    setLoginWhy("");
    const w = prefs("wantBundle");
    if (!w?.at) return;
    prefs("wantBundle", null);
    if (Date.now() - w.at > 2 * 60 * 60 * 1000) return;
    setPayOpen({ on: true, price: w.price, bundle: w.bundle, at: Date.now(), plan: "bundle", signedIn: true });
  }, [user, ready]);
  const made = useRef(false);
  useEffect(() => {
    const d = prefs("draft");
    if (d?.cfg) {
      made.current = Boolean(d.made);
      // Drafts from before "picked" existed were already chosen.
      setCfg((c) => ({ ...c, ...d.cfg, picked: d.cfg.picked || { grade: true, area: true, kind: true } }));
      if (d.head) setHead((h) => ({ ...h, ...d.head }));
      setStep(d.made ? 3 : Math.min(STEPS.length, Math.max(1, d.step || 1)));
      if (d.made || d.step > 1) setBack(d.made ? "again" : "unfinished");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const { examTitle, term, minutes, national, paperCode, paperName, paperSub, subject, instructions } = head;
    prefs("draft", { cfg, head: { examTitle, term, minutes, national, paperCode, paperName, paperSub, subject, instructions }, step, made: made.current });
  }, [ready, cfg, head, step]);
  function startFresh() {
    made.current = false;
    setCfg(DEFAULT_CFG);
    setHead((h) => ({ ...DEFAULT_HEAD, school: h.school, showName: h.showName, showAdm: h.showAdm, showClass: h.showClass, showDate: h.showDate, showRubric: h.showRubric, colorPictures: h.colorPictures }));
    setPart(null);
    setBack("");
    moved.current = true;
    setStep(1);
  }

  // The hub: an empty paper the teacher fills question by question (bank, AI, or their own).
  function startBuild() {
    if (!chosen(1)) return setError("Pick the grade and the learning area first.");
    if (isIndigenous(cfg.learningArea) && !cleanLanguage(cfg.language)) return setError("Choose the language for this paper first.");
    setHead((h) => ({ ...h, national: false, timeText: "" }));
    const config = withSources({ ...cfg, kind: "build", picked: { ...cfg.picked, kind: true } });
    const d = { localId: uid(), config, header: { ...head, national: false }, paper: { v: 2, built: true, sections: [] }, createdAt: new Date().toISOString() };
    setDoc(d);
    made.current = true;
    keepLocal(d);
    setEditing(false);
    setShowScheme(false);
    showPaper();
    setAddOpen("bank");
  }
  function addQuestions(questions, passage) {
    changePaper(placeQuestions(doc.paper, questions, passage));
  }
  // "Write my own": a blank question goes in, and Edit opens on it.
  async function addBlank(type, picked) {
    const { blankQuestion } = await import("./AddQuestion");
    changePaper(placeQuestions(doc.paper, [blankQuestion(type, picked)]));
    setAddOpen("");
    setShowScheme(false);
    setEditing(true);
    setTimeout(() => { const all = document.querySelectorAll("#paper .q-edit"); all[all.length - 1]?.scrollIntoView({ behavior: "smooth", block: "center" }); }, 250);
  }

  // Indigenous Language: remember the teacher's language on this device.
  useEffect(() => {
    const lang = prefs("language");
    if (lang) setCfg((c) => ({ ...c, language: lang }));
  }, []);

  // "Past paper": read its layout and fill in the form with it.
  const [layout, setLayout] = useState(null);
  // Step 3: core competencies and values stay hidden until the teacher ticks them.
  const [showComp, setShowComp] = useState(false);
  // Less-used boxes stay closed until the teacher asks for them (less scrolling on phones).
  const [showTopics, setShowTopics] = useState(false);
  const [showOwn, setShowOwn] = useState(false);
  const [showVals, setShowVals] = useState(false);
  const [reading, setReading] = useState(false);
  // The past paper is read on its own once it is added (Fredrick, Dec 2026): no button to tap.
  // A newer upload cancels an older reading, so only the latest paper fills the form.
  const readSeq = useRef(0);
  const [readFailed, setReadFailed] = useState(false);
  async function readLayout() {
    const mine = ++readSeq.current;
    setError("");
    setReadFailed(false);
    setReading(true);
    try {
      const { layout: l } = await api("/api/generate", { method: "POST", body: { analyze: true, config: withSources(cfg), model: notesPayload(model) } });
      if (mine !== readSeq.current) return;
      const patch = { difficulty: l.level || cfg.difficulty, paperTopics: (l.topics || []).join("; ") };
      const sMarks = l.structuredCount ? Math.min(30, Math.max(2, Math.round((l.structuredTotal || l.structuredCount * 10) / l.structuredCount))) : cfg.structured.marks;
      if (l.mcqCount && l.structuredCount) Object.assign(patch, { format: "mixed", mcq: { count: l.mcqCount, marks: Math.min(5, l.mcqMarks || 1) }, structured: { count: l.structuredCount, marks: sMarks } });
      else if (l.mcqCount) Object.assign(patch, { format: "mcq", mcq: { count: l.mcqCount, marks: Math.min(5, l.mcqMarks || 1) } });
      else if (l.structuredCount) Object.assign(patch, { format: "structured", structured: { count: l.structuredCount, marks: sMarks } });
      set(patch);
      setHead((h) => ({ ...h, ...(l.minutes ? { minutes: l.minutes } : {}), ...(l.title ? { examTitle: l.title } : {}) }));
      setLayout(l);
    } catch (e) {
      if (mine === readSeq.current) { setError(e.message); setReadFailed(true); }
    } finally {
      if (mine === readSeq.current) setReading(false);
    }
  }
  // Wait a moment after the last page is added (a teacher may add several photos), then read.
  useEffect(() => {
    if (kind !== "like" || !notesFilled(model) || layout || readFailed) return;
    const t = setTimeout(readLayout, 1500);
    return () => clearTimeout(t);
  }, [model, kind, layout, readFailed]); // eslint-disable-line react-hooks/exhaustive-deps

  async function generate(retry) {
    if (retry !== true) busyTries.current = 0;
    import("./PaperView").catch(() => {}); // loads while the paper is being set, so it shows at once
    setError("");
    const fail = (n, m, pt) => {
      goStep(n);
      if (pt) setPart(pt);
      setTimeout(() => { setError(m); if (n === step) document.getElementById(`step-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 0);
    };
    if (!chosen(1)) return fail(1, "Pick the grade and the learning area first.");
    if (!chosen(2)) return fail(2, "Pick what you want to set first.");
    if (isIndigenous(cfg.learningArea) && !cleanLanguage(cfg.language)) return fail(1, "Choose the language for this paper first.");
    const src = sourcesOf(cfg);
    if (src.paper && !notesFilled(model)) return fail(2, "Add the past paper first.");
    if (src.notes && !notesFilled(notes)) return fail(3, "Add your notes first.");
    if (src.curriculum && src.notes && !src.paper && !cfg.topics.length && !cfg.customTopics.trim()) return fail(3, "Tick the sub-strands you have taught, or tap \"Use only my notes\".");
    if (!chosen(3)) return fail(3, "Tick what you have taught first.");
    if (cfg.mcq.count < 1 && cfg.format === "mcq") return fail(3, "Set at least one question.", "format");
    if (cfg.structured.count < 1 && cfg.format === "structured") return fail(3, "Set at least one question.", "format");
    setLoading(true);
    let ticket = null;
    try {
      const config = withSources(cfg);
      ticket = { id: newTicket(), at: Date.now(), config, header: head, fromNotes: src.notes, fromPaper: src.paper };
      prefs("ticket", ticket);
      const answer = await api("/api/generate", { method: "POST", body: { config, notes: src.notes ? notesPayload(notes) : undefined, model: src.paper ? notesPayload(model) : undefined, recent: recentFor(config), ticket: ticket.id } });
      // No paper in the answer (it was cut off on the way): say so plainly instead of a code error.
      if (!answer.paper?.sections) throw new Error(LOST);
      const { paper, paidLeft } = answer;
      gotPaper(answer, ticket);
      if (paper.demo) flash("Demo mode: sample questions shown. Add your Anthropic API key for real questions.");
      else if (paidLeft) flash(`Your paper is ready. You have ${paidLeft} paid paper${paidLeft === 1 ? "" : "s"} left.`);
      showPaper();
    } catch (e) {
      // The answer was lost on the way (the internet dropped): the paper may still be coming.
      if (ticket && lostAnswer(e)) { findPaper(ticket); return; }
      prefs("ticket", null);
      // Setting a paper is paid: the payment box pops up on this page (M-Pesa is coming soon).
      // The answer already says if paying is on and the price, so the box opens ready (no second wait).
      if (e.data?.pay) { setPayOpen({ on: !!e.data.price, price: e.data.price, bundle: e.data.bundle, at: Date.now() }); return; }
      // Many teachers at once: wait about a minute, then try again by itself (up to 3 times).
      if (e.data?.busy && busyTries.current < 3) {
        busyTries.current += 1;
        waitThenRetry(45 + Math.floor(Math.random() * 30));
        return;
      }
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function waitThenRetry(secs) {
    let left = secs;
    setBusyWait(left);
    const t = setInterval(() => {
      left -= 1;
      setBusyWait(Math.max(left, 0));
      if (left <= 0) { clearInterval(t); generate(true); }
    }, 1000);
  }

  function changePaper(paper) {
    const d = { ...doc, paper: withIds(tidyBuilt(paper)), header: head, dirty: true };
    setDoc(d);
    keepLocal(d);
  }

  // "New question" and "Change it" share a limit per paper, so one paper can't cost too much.
  const changesLeft = doc?.paper ? Math.max(0, MAX_CHANGES - (doc.paper.changes || 0)) : MAX_CHANGES;
  async function regenerate(si, qi, ask) {
    if (changesLeft <= 0) return flash(`You have used the ${MAX_CHANGES} changes for this paper. You can still edit the words yourself.`);
    setBusyKey(`${si}-${qi}`);
    try {
      const sec = doc.paper.sections[si], old = sec.questions[qi];
      // A question on a shared passage is remade on the same passage; for a cloze, on the same blank.
      const ps = old.passageId && sec.passages?.[old.passageId];
      let blank = 0;
      if (ps) { let k = qi; while (k > 0 && sec.questions[k - 1].passageId === old.passageId) k--; blank = qi - k + 1; }
      // The rest of the paper goes too, so the new question does not repeat another one.
      const others = doc.paper.sections.flatMap((s) => s.questions).filter((q) => q !== old)
        .map((q) => String(q.stem || q.parts?.[0]?.text || "").replace(/\s+/g, " ").trim().slice(0, 160)).filter(Boolean).slice(0, 40);
      // Where the paper's poem is, if another question has it: the new question may not add a second poem.
      const poem = poemsOf(doc.paper).find((p) => p.q !== old && !(old.passageId && p.passageId === old.passageId));
      const body = { config: doc.config, regenerate: ps ? { ...old, passage: ps, blank } : old, others, ...(poem ? { poemNo: poem.no } : {}), ...(ask ? { ask } : {}) };
      if (doc.fromNotes && notesFilled(notes)) body.notes = notesPayload(notes);
      if (doc.fromPaper && notesFilled(model)) body.model = notesPayload(model);
      const { question } = await api("/api/generate", { method: "POST", body });
      const next = structuredClone(doc.paper);
      next.sections[si].questions[qi] = old.or ? { ...question, or: true } : question;
      next.changes = (next.changes || 0) + 1;
      changePaper(next);
      if (ask) setUndo({ key: `${si}-${qi}`, si, qi, old });
      else setUndo(null);
    } catch (e) {
      flash(e.message);
    } finally {
      setBusyKey("");
    }
  }

  function undoChange() {
    if (!undo) return;
    const next = structuredClone(doc.paper);
    next.sections[undo.si].questions[undo.qi] = undo.old;
    changePaper(next);
    setUndo(null);
  }

  // "Report a mistake": sent without the teacher's details. Returns true once it is sent.
  async function report(si, qi, r) {
    try {
      const sec = doc.paper.sections[si], q = sec.questions[qi];
      const ps = q.passageId && sec.passages?.[q.passageId];
      await api("/api/report", { method: "POST", body: { config: doc.config, question: ps ? { ...q, passage: ps } : q, ...r } });
      return true;
    } catch (e) {
      flash(e.message);
      return false;
    }
  }

  // Same settings, fresh questions. Made as a new paper, so the old one stays in My papers.
  async function newWholePaper() {
    if (doc.fromNotes && !notesFilled(notes)) {
      return flash("This paper was set from your notes. Add your notes again in the form, then try again.");
    }
    if (doc.fromPaper && !notesFilled(model)) {
      return flash("This paper followed a past paper. Add the past paper again in the form, then try again.");
    }
    if (!window.confirm(`Make a new paper with the same settings but different questions? Your current paper stays in My papers.${freeLeft !== null ? ` This uses one of your free papers (${freeLeft} left this year).` : ""}`)) return;
    setBusy("whole");
    let ticket = null;
    try {
      ticket = { id: newTicket(), at: Date.now(), config: doc.config, header: head, fromNotes: doc.fromNotes, fromPaper: doc.fromPaper };
      prefs("ticket", ticket);
      const body = { config: doc.config, notes: doc.fromNotes ? notesPayload(notes) : undefined, model: doc.fromPaper ? notesPayload(model) : undefined, recent: recentFor(doc.config), ticket: ticket.id };
      const answer = await api("/api/generate", { method: "POST", body });
      if (!answer.paper?.sections) throw new Error(LOST);
      const { paidLeft } = answer;
      gotPaper(answer, ticket);
      flash(`New paper ready. Your old paper is still in My papers.${paidLeft ? ` You have ${paidLeft} paid paper${paidLeft === 1 ? "" : "s"} left.` : ""}`);
      showPaper();
    } catch (e) {
      if (ticket && lostAnswer(e)) { findPaper(ticket); return; }
      prefs("ticket", null);
      if (e.data?.pay) { setPayOpen({ on: !!e.data.price, price: e.data.price, bundle: e.data.bundle, at: Date.now() }); return; }
      flash(e.message);
    } finally {
      setBusy("");
    }
  }

  // A finished paper, from the answer or from its ticket.
  function gotPaper({ paper, freeLeft: left }, t) {
    setFreeLeft(left ?? null);
    const d = { localId: uid(), config: t.config, header: t.header || head, paper: withIds(paper), fromNotes: t.fromNotes, fromPaper: t.fromPaper, createdAt: new Date().toISOString() };
    setDoc(d);
    made.current = true;
    prefs("draft", { ...(prefs("draft") || {}), made: true });
    setEditing(false);
    setShowScheme(false);
    keepLocal(d);
    if (user) saveRemote(d, false, true);
    prefs("ticket", null);
    return d;
  }

  // Asks for the paper with its ticket every 15 seconds, for up to 8 minutes after it was asked for.
  async function findPaper(t) {
    if (finding) return;
    setFinding(true);
    flash("Your internet dropped, but your paper is still being made. Keep this page open: it will appear here.");
    try {
      while (Date.now() - t.at < 8 * 60_000) {
        const a = await api(`/api/generate?ticket=${t.id}`).catch(() => null);
        if (a?.paper?.sections) {
          gotPaper(a, t);
          flash("Your paper is ready.");
          showPaper();
          return;
        }
        await new Promise((r) => setTimeout(r, 15_000));
      }
      prefs("ticket", null);
      setError("Your paper did not arrive. Please check your internet and try again.");
    } finally {
      setFinding(false);
    }
  }

  async function saveRemote(d = doc, makeOnline, quiet) {
    const res = await api("/api/papers", {
      method: "POST",
      body: { id: d.id, ownerKey: d.ownerKey, title: `${areaLabel(d.config)} ${gradeName(d.config.grade)} — ${head.examTitle}`, config: d.config, header: { ...head, time: formatMinutes(head.minutes), learningArea: areaLabel(d.config), grade: d.config.grade }, paper: d.paper, online: makeOnline },
    }).catch((e) => { if (!quiet) throw e; return null; });
    if (!res) return d;
    const next = { ...d, id: res.id, ownerKey: res.ownerKey, isOnline: makeOnline ?? d.isOnline, dirty: false };
    setDoc((cur) => (cur && cur.localId === d.localId ? { ...cur, id: res.id, ownerKey: res.ownerKey, isOnline: next.isOnline, dirty: false } : cur));
    keepLocal(next);
    return res.remarked ? { ...next, remarked: res.remarked } : next;
  }

  // Teacher image for a question: shrink it, then store online if Supabase is set up (else keep inline).
  async function uploadFigure(file) {
    const { compressImage } = await import("@/lib/rasterize");
    const dataUrl = await compressImage(file);
    if (!online) return dataUrl;
    try {
      const { url } = await api("/api/upload", { method: "POST", body: { dataUrl } });
      return url;
    } catch {
      return dataUrl;
    }
  }

  // A made paper is usually downloaded: fetch the PDF tools quietly while the teacher reads it
  // (on a slow phone the PDF took about 6.6 seconds after the tap without this, Dec 2026).
  const hasPaper = !!doc?.paper;
  useEffect(() => {
    if (!hasPaper) return;
    const t = setTimeout(() => {
      import("@/lib/rasterize").catch(() => {});
      import("@/lib/exportPdf").then((m) => m.warmPdf()).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [hasPaper]);

  // p: the paper to print (just marked as paid); without it, the paper on screen (a draft until it is paid).
  async function exportDoc(p) {
    const { prepareImages } = await import("@/lib/rasterize");
    const paper = p || doc.paper;
    return { header, id: doc.id, paper, draft: !paidInfo(paper).paid, images: await prepareImages(paper, { color: header.colorPictures !== false }) };
  }

  // ---- Paying at print (the hub) ----
  // A paper is free to build and edit. The first print, download, WhatsApp share or online test pays for it
  // (app/api/print). After that it prints again for free, with up to FREE_CHANGES new or swapped questions.
  const pendingPrint = useRef(null); // what to do once the payment box says "paid"
  // again: for sharing, which a phone allows only straight after a tap: once paid, the teacher taps it again.
  async function whenPaid(run, again) {
    if (!doc.paper.sections.some((x) => x.questions.length)) return flash("Add some questions to your paper first.");
    const info = paidInfo(doc.paper);
    if (info.paid) return run(doc.paper);
    const paper = withIds(doc.paper);
    setBusy("print");
    try {
      const bankIds = paper.sections.flatMap((x) => x.questions.map((q) => q.meta?.bankId).filter(Boolean));
      await api("/api/print", { method: "POST", body: { key: doc.localId, qids: qidsOf(paper), bankIds } });
      const next = { ...paper, paid: { base: qidsOf(paper), at: new Date().toISOString() } };
      const d = { ...doc, paper: next, header: head, dirty: true };
      setDoc(d);
      keepLocal(d);
      if (user && doc.id) saveRemote(d, undefined, true);
      setBusy("");
      if (again) return flash(`Your paper is paid. Tap ${again} again to send it.`);
      return run(next);
    } catch (e) {
      setBusy("");
      if (e.data?.pay) {
        pendingPrint.current = () => whenPaid(run, again);
        setPayOpen({ on: !!e.data.price, price: e.data.price, bundle: e.data.bundle, at: Date.now(), print: true });
        return;
      }
      flash(e.message);
    }
  }

  async function doExport(kind, p) {
    if (kind === "docx" && exportMode === "sheet") return flash("The answer sheet comes as a PDF. Tap PDF.");
    if (!p) return whenPaid((paper) => doExport(kind, paper));
    setBusy(kind);
    try {
      // The file maker downloads while the pictures are prepared.
      const [d, maker] = await Promise.all([exportDoc(p), kind === "pdf" ? import("@/lib/exportPdf") : import("@/lib/exportDocx")]);
      const { blob, name } = kind === "pdf" ? await maker.buildPdf(d, exportMode) : await maker.buildDocx(d, exportMode);
      downloadBlob(blob, name);
      setDownloaded(true);
    } catch (e) {
      console.error(e);
      flash("Could not create the file: " + e.message);
    } finally {
      setBusy("");
    }
  }

  async function sharePdf(p) {
    if (!p) return whenPaid((paper) => sharePdf(paper), "WhatsApp");
    setBusy("share");
    try {
      const [d, maker] = await Promise.all([exportDoc(p), import("@/lib/exportPdf")]);
      const { blob, name } = await maker.buildPdf(d, exportMode);
      const file = new File([blob], name, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name, text: `${header.learningArea} ${gradeName(header.grade)} — ${header.examTitle}` });
        setDownloaded(true);
      } else {
        downloadBlob(blob, name);
        window.open(whatsappLink(`${header.learningArea} ${gradeName(header.grade)} — ${header.examTitle}. I've attached the PDF.`), "_blank");
        flash("PDF downloaded — attach it in the WhatsApp chat that just opened.");
        setDownloaded(true);
      }
    } catch (e) {
      if (e.name !== "AbortError") flash(e.message);
    } finally {
      setBusy("");
    }
  }

  // Scan-and-mark: the paper and its marking scheme are saved online (not as an online test),
  // then the results page opens, where the teacher photographs each learner's script.
  async function markScripts(p) {
    if (!online) return flash("Marking printed scripts needs Supabase keys — see the README.");
    if (!p) return whenPaid((paper) => markScripts(paper));
    setBusy("scan");
    try {
      const d = await saveRemote({ ...doc, paper: p });
      window.location.href = `${BASE}/?results=${d.id}&key=${d.ownerKey}&scan=1`;
    } catch (e) {
      flash(e.message);
      setBusy("");
    }
  }

  async function goOnline(p) {
    if (!online) return flash("Online tests need Supabase keys — see the README.");
    // Online tests are for signed-in teachers, so the results stay with their account.
    if (!user) { setLoginWhy("Sign in to put a test online. Your learners' results stay in your account."); setLoginOpen(true); return; }
    if (!p) return whenPaid((paper) => goOnline(paper));
    setBusy("publish");
    try {
      const d = await saveRemote({ ...doc, paper: p }, true);
      const base = window.location.origin + BASE;
      setPublish({ take: `${base}/?take=${d.id}`, results: `${base}/?results=${d.id}&key=${d.ownerKey}` });
    } catch (e) {
      flash(e.message);
    } finally {
      setBusy("");
    }
  }

  function openDoc(d) {
    setDoc({ localId: d.localId || uid(), id: d.id, ownerKey: d.ownerKey || d.owner_key, isOnline: d.isOnline ?? d.is_online, config: d.config, paper: d.paper });
    if (d.header) setHead((h) => ({ ...h, ...d.header }));
    // A paper the teacher built has no settings of its own beyond the class: the form shows "My own test".
    if (d.config) setCfg((c) => { const n = { ...c, source: d.fromNotes ? "notes" : "curriculum", ...d.config, ...(d.config.kind === "build" ? { kind: "strands" } : {}), picked: { grade: true, area: true, kind: true } }; return { ...n, sources: sourcesOf(n) }; });
    setDrawer(false);
    setEditing(false);
    showPaper();
  }

  // Same settings, fresh questions: shown above and below the paper.
  const regenButton = (
    <button className="btn" onClick={newWholePaper} disabled={!!busy || loading}>
      {busy === "whole" ? <><span className="spin" /> Writing new questions…</> : "↻ Regenerate paper"}
    </button>
  );

  // The strands and sub-strands to tick, when "Curriculum" is on.
  // area/tag: for a whole 604/605 paper, one tree per learning area, its topics tagged with the area.
  const strandTree = (area = cfg.learningArea, tag = false) => {
              // Before the teacher opens one, show the first strand that is only partly ticked.
              let firstPartial = null;
              for (const g of cfg.includeGrades) for (const s of strandsFor(area, g)) {
                const c = s.subStrands.filter((sub) => hasTopic({ ...(tag ? { area } : {}), grade: g, strand: s.strand, subStrand: sub })).length;
                if (!firstPartial && c > 0 && c < s.subStrands.length) firstPartial = `${area}|${g}|${s.strand}`;
              }
              const shown = openStrand === undefined ? firstPartial : openStrand;
              return cfg.includeGrades.map((g) => {
              const strands = strandsFor(area, g);
              return (
                <div key={g} className="grade-block">
                  {cfg.includeGrades.length > 1 && <div className="grade-tag">{gradeName(g)}</div>}
                  {hasDesign(area, g) && <p className="muted">Tick only what you have taught.{/^PP[12]$/i.test(String(g)) && ` These come from the 2017 ${String(g).toUpperCase()} curriculum. We will update them to the 2024 one soon.`}{String(g) === "1" && ["English Activities", "Indigenous Language Activities"].includes(area) && " These come from the 2021 Grade 1 curriculum. We will update them to the 2024 one soon."}{String(g) === "1" && area === "Mathematical Activities" && " These come from a Grade 1 scheme of work for now. We will update them to the full curriculum soon."}{String(g) === "2" && ["English Activities", "Mathematical Activities", "Religious Education Activities (CRE)"].includes(area) && " These come from a Grade 2 scheme of work for now. We will update them to the full curriculum soon."}{String(g) === "3" && ["English Activities", "Mathematical Activities", "Religious Education Activities (CRE)", "Religious Education Activities (IRE)"].includes(area) && " These come from a Grade 3 scheme of work for now. We will update them to the full curriculum soon."}{["4", "5", "6"].includes(String(g)) && ["English", "Kiswahili", "Mathematics", "Science and Technology", "Social Studies", "Christian Religious Education", "Islamic Religious Education", "Indigenous Language"].includes(area) && ` These come from a Grade ${g} scheme of work for now. We will update them to the full curriculum soon.`}{String(g) === "9" && area === "Christian Religious Education" && " These come from a Grade 9 scheme of work for now. We will update them to the full curriculum soon."}{String(g) === "1" && area === "Religious Education Activities (CRE)" && " These come from a Grade 1 scheme of work for now. We will update them to the full curriculum soon."}</p>}
                  {strands.length === 0 && <p className="muted">No strand list loaded for {area} {gradeName(g)} yet — type the sub-strands below.</p>}
                  {strands.map((s) => {
                    const count = s.subStrands.filter((sub) => hasTopic({ ...(tag ? { area } : {}), grade: g, strand: s.strand, subStrand: sub })).length;
                    const all = count === s.subStrands.length;
                    const key = `${area}|${g}|${s.strand}`;
                    // Ticking the whole strand leaves it closed; open it to pick only some sub-strands.
                    return (
                      <details key={s.strand} className="strand" open={shown === key}
                        onToggle={(e) => {
                          const el = e.currentTarget;
                          if (el.open && shown !== key) {
                            strandAnchor.current = { el, top: el.getBoundingClientRect().top };
                            setOpenStrand(key);
                          } else if (!el.open && shown === key) setOpenStrand(null);
                        }}>
                        <summary>
                          <input type="checkbox" className="strand-check" checked={all} aria-label={`All of ${s.strand}`}
                            ref={(el) => { if (el) el.indeterminate = count > 0 && !all; }}
                            onChange={() => toggleStrand(g, s, tag ? area : undefined)} />
                          <span>{s.strand}</span>
                          <span className="count">{all ? "All" : count ? `${count} of ${s.subStrands.length}` : <>{s.subStrands.length}<span className="count-word"> sub-strand{s.subStrands.length === 1 ? "" : "s"}</span></>}</span>
                        </summary>
                        <div className="subs">
                          {s.subStrands.map((sub) => {
                            const t = { ...(tag ? { area } : {}), grade: g, strand: s.strand, subStrand: sub };
                            return (
                              <label key={sub} className="check">
                                <input type="checkbox" checked={hasTopic(t)} onChange={() => toggleTopic(t)} /> {sub}
                              </label>
                            );
                          })}
                        </div>
                      </details>
                    );
                  })}
                </div>
              );
              });
};

  return (
    <>
      <header className="topbar">
        <div className="brand"><span className="logo"><Icon name="book" size={20} /></span><span className="brand-name">{process.env.NEXT_PUBLIC_APP_NAME || "Elimu AI"}</span><small>CBE Assessment Generator</small></div>
        {/* One button at a time: "Sign in" before, "My papers" after (Sign out is inside My papers). */}
        <div className="top-actions">
          {online && !user
            ? <button className="btn top-btn" onClick={() => setLoginOpen(true)}><Icon name="user" size={18} /> Sign in</button>
            : <button className="btn top-btn" onClick={() => setDrawer(true)}><Icon name="folder" size={18} /> My papers</button>}
        </div>
      </header>

      {/* The green welcome band on step 1 (Fredrick chose design A, Dec 2026). The steps start on its edge. */}
      {step === 1 && !doc && !sample && (
        <section className="band">
          <div className="band-in">
            <div className="band-text">
              <span className="band-kicker">For Kenyan CBE teachers · PP1 to Grade 12</span>
              <h1>Your next test, <em>ready before break time.</em></h1>
              <p className="band-lede">A full exam paper and its marking scheme, set only on the strands you have taught.</p>
              <div className="band-pts"><span><Icon name="check" size={15} /> Follows the CBE curriculum</span><span><Icon name="check" size={15} /> Marking scheme included</span><span><Icon name="check" size={15} /> Word or PDF</span><span className="pt-more"><Icon name="check" size={15} /> Learners can do it online</span></div>
              <div className="band-acts">
                <button className="band-start" onClick={() => document.getElementById("step-1")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Start my paper <Icon name="right" size={18} /></button>
                <button className="band-cta" onClick={openSample} disabled={sampleBusy}><Icon name="file" size={18} /> {sampleBusy ? "Opening…" : "See a sample paper"}</button>
              </div>
            </div>
            <BandPaper />
          </div>
        </section>
      )}
      <main className={`layout${step === 1 && !doc && !sample ? " on-band" : ""}${doc && !sample ? (paperOnly ? " paper-mode" : " settings-mode") : ""}`}>
        <div className="form" ref={formRef}>



          <div className="progress" aria-label={`Step ${step} of ${STEPS.length}`}>
            <div className="progress-t"><span>Step {step} of {STEPS.length}</span><span>{STEP_LEFT[step - 1]}</span></div>
            <div className="progress-bar"><b style={{ width: `${((step - 0.5) / STEPS.length) * 100}%` }} /></div>
          </div>
          {(back || lastPaper) && !doc && !welcomeHidden && <div className="welcome">
            <button className="welcome-x" onClick={hideWelcome} aria-label="Close">✕</button>
            <p><b>Welcome back.</b> {back === "again" ? "We kept your last settings. Tick what you have taught, then make your paper." : back ? "We kept what you started. Carry on where you stopped." : ""}</p>
            {lastPaper && <button className="last-paper" onClick={() => openDoc(lastPaper)}>
              <Icon name="file" size={18} /><span><b>Open your last paper</b><small>{paperName(lastPaper)} · {whenSaved(lastPaper.savedAt || lastPaper.createdAt)}</small></span><Icon name="right" size={16} />
            </button>}
            {back && <button className="linkbtn" onClick={startFresh}>Start a new paper</button>}
          </div>}
          <div className="flip acc">
          {step !== 1 && stepRow(1)}
          {step === 1 && <Card step={1} error={error} onNext={chosen(1) ? () => goStep(2) : null} wait={cfg.picked.grade ? "Now pick the learning area." : "Pick the grade first."} title="Class and learning area" sub="Pick the grade and the learning area.">
            <Field label="Grade">
              <div className="chips grade-chips">
                {STAGES.flatMap((s) => s.grades).map((g) => (
                  <button key={g} className={`chip ${cfg.picked.grade && cfg.grade === g ? "on" : ""}`} onClick={() => chooseGrade(g)}>{gradeChip(g)}</button>
                ))}
              </div>
            </Field>
            {cfg.picked.grade && <Field label="Learning area">
              <select value={cfg.picked.area ? cfg.learningArea : ""} onChange={(e) => reclass({ learningArea: e.target.value, topics: [], picked: { ...cfg.picked, area: true } })}>
                {!cfg.picked.area && <option value="" disabled>Choose the learning area</option>}
                {areas.map((a) => <option key={a}>{a}</option>)}
              </select>
            </Field>}
            {cfg.picked.area && isIndigenous(cfg.learningArea) && (
              <Field label="Language" hint="Pick your language or type it. The whole paper will be written in it.">
                <input list="indigenous-languages" value={cfg.language || ""} placeholder="e.g. Ekegusii"
                  onChange={(e) => { set({ language: e.target.value }); prefs("language", e.target.value); }} />
                <datalist id="indigenous-languages">
                  {INDIGENOUS_LANGUAGES.map((l) => <option key={l} value={l} />)}
                </datalist>
              </Field>
            )}
            {cfg.picked.grade && cfg.picked.area && earlierGrades.length > 0 && !showEarlier && cfg.includeGrades.length < 2 && (
              <button className="linkbtn add-more" onClick={() => setShowEarlier(true)}>+ Add work from earlier grades</button>
            )}
            {cfg.picked.grade && cfg.picked.area && earlierGrades.length > 0 && (showEarlier || cfg.includeGrades.length > 1) && (
              <Field label="Also include work from earlier grades" hint="For revision and cumulative tests">
                <div className="chips">
                  {earlierGrades.map((g) => (
                    <button key={g} className={`chip ${cfg.includeGrades.includes(g) ? "on" : ""}`}
                      onClick={() => set({ includeGrades: stage.grades.filter((x) => toggle(cfg.includeGrades, g).includes(x)), topics: cfg.topics.filter((t) => t.grade !== g || !cfg.includeGrades.includes(g)) })}>
                      {gradeName(g)}
                    </button>
                  ))}
                </div>
              </Field>
            )}
          </Card>}

          {step !== 2 && stepRow(2)}
          {step === 2 && <Card step={2} error={error} onNext={chosen(2) ? () => goStep(3) : null} foot={chosen(2) ? sampleLink : null} wait="Pick one." title="What do you want to set?" sub="Pick one.">
            <div className="src-list">
              {KINDS.filter((o) => o.id !== "full" || hasFullPapers(cfg.grade)).map((o) => {
                const off = o.id === "full" && !papers;
                return (
                  <button key={o.id} className={`fmt src ${cfg.picked.kind && kind === o.id ? "on" : ""}`} aria-pressed={Boolean(cfg.picked.kind && kind === o.id)} disabled={off} onClick={() => { if (o.id === "build") return startBuild(); chooseKind(o.id); if (o.id === "strands") setTimeout(() => goStep(3), 250); }}>
                    <span className="src-icon"><Icon name={o.icon} size={22} /></span>
                    <span className="src-text"><b>{o.label}</b><small>{off ? "Coming soon for this subject" : o.id === "full" && isKpseaGrade(cfg.grade) ? "All multiple choice, set out like the Grade 6 national assessment" : o.id === "full" && isLowerGrade(cfg.grade) ? "Short tasks out of 50 marks, with a table of levels, as Grade 1 to 3 papers are set" : o.id === "full" && isPreGrade(cfg.grade) ? "Picture tasks the teacher reads aloud, with a table of levels" : o.hint}</small></span>
                    <span className="tick round" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            {kind === "full" && papers && (
              <Field label="Which paper?">
                <div className="formats papers">
                  {Object.entries(papers).map(([k, p]) => (
                    <button key={k} className={`fmt ${cfg.paper === k ? "on" : ""}`} disabled={p.soon} onClick={() => applyPaper(k)}>
                      <b>{[p.code, paperTitle(p, cfg.learningArea)].filter(Boolean).join(" · ")}</b><small>{paperFacts(p, formatMinutes)}</small>
                    </button>
                  ))}
                </div>
              </Field>
            )}
            {kind === "like" && <NotesBox notes={model} setNotes={(n) => { readSeq.current++; setReading(false); setReadFailed(false); setModel(n); setLayout(null); }} other={notes} onError={flash} like />}
            {kind === "like" && notesFilled(model) && (
              <div className="layout-box">
                {reading || !layout && !readFailed ? <p className="layout-wait"><span className="spin" /> Checking the paper…</p>
                  : readFailed && <button className="btn" onClick={readLayout}>Try again</button>}
                {layout && (
                  <div className="layout-read">
                    <p>{layout.summary}</p>
                    <ul>
                      {layout.mcqCount > 0 && <li>{layout.mcqCount} multiple-choice questions, {layout.mcqMarks || 1} mark{layout.mcqMarks > 1 ? "s" : ""} each</li>}
                      {layout.structuredCount > 0 && <li>{layout.structuredCount} other question{layout.structuredCount === 1 ? "" : "s"}{layout.structuredTotal ? `, ${layout.structuredTotal} marks in all` : ""}</li>}
                      {layout.totalMarks > 0 && <li>Total: {layout.totalMarks} marks</li>}
                      {layout.minutes > 0 && <li>Time: {formatMinutes(layout.minutes)}</li>}
                    </ul>
                    {(() => {
                      const g = String(layout.grade || "").replace(/^(grade|class|std\.?|standard)\s*/i, "").trim();
                      const otherGrade = g && g.toUpperCase() !== String(cfg.grade).toUpperCase();
                      const otherArea = layout.learningArea && !cfg.learningArea.toLowerCase().includes(layout.learningArea.toLowerCase()) && !layout.learningArea.toLowerCase().includes(cfg.learningArea.toLowerCase());
                      return (otherGrade || otherArea) && <p className="warn">This paper looks like {layout.learningArea || cfg.learningArea}{g ? `, Grade ${g}` : ""}. You chose {cfg.learningArea}, {gradeName(cfg.grade)}. Change it in step 1 if you need to.</p>;
                    })()}
                    {!src.on.curriculum && !src.on.notes && (
                      <Field label="Topics in the past paper (you can change these)">
                        <textarea rows={2} value={cfg.paperTopics || ""} onChange={(e) => set({ paperTopics: e.target.value })} />
                      </Field>
                    )}
                    {layout.structuredCount > 0 && layout.structuredTotal % layout.structuredCount !== 0 && <p className="muted small">In the new paper, each written question gets the same marks ({cfg.structured.marks}), so the total may differ a little. You can change the marks of each part after the paper is made.</p>}
                    <p className="muted small">We have set the number of questions, marks and time in the form. Check them under Paper settings in step 3, then make the paper. The questions will be new, on the same work.</p>
                  </div>
                )}
              </div>
            )}
          </Card>}

          {step !== 3 && stepRow(3)}
          {step === 3 && <Card step={3} error={error} onNext={null} title="What have you taught?" sub={kind === "full" ? "The paper keeps its usual layout. Its questions come only from what you tick." : kind === "like" ? "Optional: tick strands or add notes. Leave both off to use the past paper's own topics." : "Tick what you have taught."}>
            <>
            {(src.on.notes || src.on.paper || !src.on.curriculum) && <p className="src-summary"><Icon name="info" size={18} /><span>{kind === "full" && src.on.curriculum ? "Tick the strands you have taught. The paper will cover all of them." : src.summary}</span></p>}
            <div className="s3-top">{src.on.curriculum && allTopics.length > 0 && <button className="linkbtn tick-all" onClick={() => set({ topics: allTicked ? cfg.topics.filter((t) => !allTopics.some((x) => topicKey(x) === topicKey(t))) : [...cfg.topics.filter((t) => !allTopics.some((x) => topicKey(x) === topicKey(t))), ...allTopics] })}>{allTicked ? "Untick all" : "Tick all"}</button>}<span className="s3-sample">{sampleLink}</span></div>
            {src.on.curriculum && (wholeParts
              ? wholeParts.map((p) => <div key={p.area} className="area-block"><div className="grade-tag">{p.area} ({p.count} questions)</div>{strandTree(p.area, true)}</div>)
              : strandTree())}
            {src.on.curriculum && slots && cfg.topics.length > 0 && (
              <div className="slot-check"><b>The parts of this paper</b>
                <ul>{slots.map((sl) => { const k = cfg.topics.filter(sl.test).length; return <li key={sl.id} className={k ? "ok" : "miss"}><span aria-hidden="true">{k ? "✓" : "!"}</span> {sl.label}: {k ? `${k} ticked sub-strand${k === 1 ? "" : "s"}` : (sl.keep ? "nothing ticked for it. The tool will write a simple one on the themes you ticked." : "nothing ticked for it. It will test the basic skills for this grade.")}</li>; })}</ul>
              </div>
            )}
            {src.on.curriculum && kind === "full" && !slots && cfg.topics.length > 0 && cfg.topics.length < 3 && <p className="muted small">You ticked {cfg.topics.length} sub-strand{cfg.topics.length === 1 ? "" : "s"}. All {questionCount} questions will come from {cfg.topics.length === 1 ? "it" : "them"}.</p>}
            {src.on.curriculum && (showTopics || cfg.customTopics ? (
              <Field label="Other sub-strands or topics (optional)">
                <textarea rows={2} autoFocus={showTopics && !cfg.customTopics} placeholder="e.g. Comprehension on a passage about climate change; Pronouns" value={cfg.customTopics} onChange={(e) => set({ customTopics: e.target.value })} />
              </Field>
            ) : <button className="linkbtn add-more" onClick={() => setShowTopics(true)}>+ Add other topics</button>)}
            {!src.on.curriculum && <button className="linkbtn add-more" onClick={() => toggleSource("curriculum")}>+ Tick sub-strands from the curriculum</button>}
            {src.on.notes ? <>
              <NotesBox notes={notes} setNotes={setNotes} other={model} onError={flash} indigenous={isIndigenous(cfg.learningArea)} both={src.on.curriculum} />
              <div className="src-links">
                {(src.on.curriculum || src.on.paper) && <button className="linkbtn" onClick={() => toggleSource("notes")}>Remove my notes</button>}
                {src.on.curriculum && <button className="linkbtn" onClick={() => toggleSource("curriculum")}>Use only my notes</button>}
              </div>
            </> : <button className="linkbtn add-more" onClick={() => toggleSource("notes")}>+ Add my notes or photos</button>}
            </>
          </Card>}
          {step === 3 && <div className="make-bar">{makeFoot}</div>}

          </div>
          {doc && !paperOnly && <button className="view-paper" onClick={showPaper}><Icon name="file" size={18} /> View paper</button>}
        </div>

        <div className={`preview${doc || sample ? "" : " is-empty"}`} ref={previewRef}>
          {!doc && sample ? (
            <div className={`sample-view${sample.library ? " view-only" : ""}`} onCopy={(e) => sample.library && e.preventDefault()} onContextMenu={(e) => sample.library && e.preventDefault()}>
              <div className="sample-bar">
                {sample.library
                  ? <p><b>{sample.whole ? "Sample paper" : "Sample questions"}</b> · view only</p>
                  : <p><b>This is a sample paper:</b> Grade 9 English, Paper 1. Your paper will follow the class and the strands you choose.</p>}
                <button className="btn" onClick={closeSample}>Close</button>
              </div>
              <div className="toolbar">
                <div className="seg">
                  <button className={!showScheme ? "on" : ""} onClick={() => setShowScheme(false)}>Paper</button>
                  <button className={showScheme ? "on" : ""} onClick={() => setShowScheme(true)}>Marking scheme</button>
                </div>
              </div>
              {readOnlyPaper(sample, showScheme)}
              <div className="regen-bottom"><button className="btn primary" onClick={closeSample}>{sample.library ? "Close" : "Make your own paper"}</button></div>
            </div>
          ) : !doc && peek ? (
            <div className="sample-view peek view-only" onCopy={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()}>
              <div className="peek-head">
                <div className="peek-title" title="View only. Your own paper will appear here."><b>{peekKey ? "Sample paper" : "Example paper"}</b><small> · {gradeName(peek.config.grade)} {areaLabel(peek.config)}{peekKey ? "" : ", Paper 1"} · view only</small></div>
                <div className="seg">
                  <button className={!peekScheme ? "on" : ""} onClick={() => setPeekScheme(false)}>Paper</button>
                  <button className={peekScheme ? "on" : ""} onClick={() => setPeekScheme(true)}>Marking scheme</button>
                </div>
              </div>
              {readOnlyPaper(peek, peekScheme)}
            </div>
          ) : !doc ? (
            <div className="empty">
              <div className="empty-paper" />
              <p>{peekLoading && sampleIdx?.length ? <><span className="spin" /> Opening the sample paper…</> : "Your paper and marking scheme will appear here."}</p>
              {peekKey && <button className="linkbtn see-sample" onClick={openSample} disabled={sampleBusy}><Icon name="file" size={16} /> {sampleBusy ? "Opening…" : "See an example paper"}</button>}
              <ul>
                <li>Download as PDF or Word</li><li>Edit any question</li><li>Share on WhatsApp</li><li>Let learners take it online — auto-marked</li>
              </ul>
            </div>
          ) : (
            <>
              {isIndigenous(doc.config?.learningArea) && (
                <div className="notice">Check the language before printing. The AI is still learning {cleanLanguage(doc.config.language) || "this language"} and may make spelling or grammar mistakes. Tap Edit to fix any question.</div>
              )}
              {freeLeft !== null && <p className="signin-nudge">{freeLeft ? `You have ${freeLeft} free paper${freeLeft === 1 ? "" : "s"} left this year.` : "This was your last free paper for this year."}</p>}
              {online && !user && downloaded && <p className="signin-nudge">Sign in free to keep all your papers on any phone. <button className="linkbtn" onClick={() => setLoginOpen(true)}>Sign in</button></p>}
              {paperOnly && <div className="paper-top">
                <button className="btn back-btn" onClick={leavePaper} aria-label="Back to settings"><Icon name="left" size={18} /><span>Back to settings</span></button>
                <div className="paper-what"><b>{gradeName(doc.config?.grade)} · {areaLabel(doc.config || {})}</b><small>{(() => { const n = doc.paper.sections.reduce((t, x) => t + x.questions.length, 0), m = totalMarks(doc.paper); return `${n} question${n === 1 ? "" : "s"} · ${m} mark${m === 1 ? "" : "s"}`; })()}{header.examTitle ? ` · ${header.examTitle}` : ""}</small></div>
              </div>}
              <div className="toolbar">
                <div className="seg">
                  <button className={!editing && !showScheme ? "on" : ""} onClick={() => { setEditing(false); setShowScheme(false); }}>Paper</button>
                  <button className={showScheme && !editing ? "on" : ""} onClick={() => { setEditing(false); setShowScheme(true); }}>Marking scheme</button>
                  <button className={editing ? "on" : ""} onClick={() => setEditing(true)}>Edit</button>
                </div>
                {doc.dirty && doc.id && <button className="link" onClick={() => saveRemote(doc).then((d) => flash(d?.remarked ? `Changes saved. ${d.remarked} learner${d.remarked === 1 ? "'s" : "s'"} scores were worked out again with the new answers.` : "Changes saved.")).catch((e) => flash(e.message))}>Save changes to online copy</button>}
              </div>
              {(() => {
                const pi = paidInfo(doc.paper);
                if (pi.legacy) return null;
                if (pi.paid) return <p className="paid-note">✓ Paid. You can print this paper again for free{pi.left > 0 ? `, and add or swap up to ${pi.left} more question${pi.left === 1 ? "" : "s"}` : ""}.</p>;
                return doc.paper.paid ? <p className="draft-note"><b>New paper.</b> You changed more than {FREE_CHANGES} questions since you paid, so you pay again when you print it.</p>
                  : <p className="draft-note"><b>Draft.</b> Read and edit your paper for free. You pay once, when you first print, download or share it.</p>;
              })()}
              <CheckSummary paper={doc.paper} pages={phone && !editing && !printFailed} />
              {!doc.paper.sections.some((x) => x.questions.length) ? (
                <div className="build-empty">
                  <p><b>Your paper is empty.</b> Add your first question.</p>
                  <button className="btn" onClick={() => setAddOpen("bank")}><Icon name="book" size={18} /> From the question bank</button>
                  <button className="btn" onClick={() => setAddOpen("ai")}><Icon name="sparkle" size={18} /> Ask AI for a question</button>
                  <button className="btn" onClick={() => setAddOpen("mine")}><Icon name="edit" size={18} /> Write my own</button>
                </div>
              ) : phone && !editing && !printFailed ? <PrintPages makeDoc={exportDoc} mode={showScheme ? "scheme" : "paper"} version={doc.paper} headerKey={JSON.stringify(header)} onFail={() => setPrintFailed(true)} /> :
              <div className={paidInfo(doc.paper).paid || editing ? undefined : "draft-mark"}>
              <PaperView header={header} paper={doc.paper} editing={editing} showScheme={showScheme} onChange={changePaper} onRegenerate={regenerate} busyKey={busyKey} onUpload={uploadFigure}
                onReport={report} changesLeft={changesLeft} undoKey={undo?.key} onUndo={undoChange}
                onShare={online ? (si, qi) => { if (!user) { setLoginWhy("Sign in to share your questions. Your points stay in your account."); setLoginOpen(true); return; } setShareAt({ si, qi }); } : undefined} />
              </div>}
              {doc.paper.sections.some((x) => x.questions.length) && <button className="btn add-question" onClick={() => setAddOpen("bank")}>+ Add a question</button>}
              <div className="toolbar bottom">
                  <div className="tool-row action-bar">
                    <div className="dl-wrap">
                      <button className="btn dl" onClick={() => setDlOpen((o) => !o)} disabled={!!busy} aria-expanded={dlOpen}><Icon name="download" size={17} />{busy === "pdf" || busy === "docx" ? "…" : "Download"}<Icon name="down" size={15} /></button>
                      {dlOpen && <>
                        <div className="dl-shade" onClick={() => setDlOpen(false)} />
                        <div className="dl-menu" role="menu">
                          <p className="dl-h">What to download</p>
                          {[["both", "Paper + marking scheme"], ["paper", "Paper only"], ["scheme", "Marking scheme only"],
                            ...(doc.paper.sections.some((x) => x.questions.some((q) => q.type === "mcq")) ? [["sheet", "Answer sheet (multiple choice)"]] : [])].map(([v, l]) => (
                            <label key={v} className="dl-opt"><input type="radio" name="dl-what" checked={exportMode === v} onChange={() => setExportMode(v)} /> {l}</label>
                          ))}
                          <p className="dl-h">File</p>
                          <button className="dl-file" onClick={() => { setDlOpen(false); doExport("pdf"); }}><b>PDF</b> <small>for printing</small></button>
                          {exportMode !== "sheet" && <button className="dl-file" onClick={() => { setDlOpen(false); doExport("docx"); }}><b>Word</b> <small>to change it yourself</small></button>}
                        </div>
                      </>}
                    </div>
                    <button className="btn wa" onClick={() => sharePdf()} disabled={!!busy}><Icon name="share" size={17} />{busy === "share" ? "…" : "WhatsApp"}</button>
                    <button className="btn primary" onClick={() => goOnline()} disabled={!!busy}><Icon name="globe" size={17} />{busy === "publish" ? "…" : <>Test<span className="wide-only"> online</span></>}</button>
                    {SCAN_ON && <button className="btn" onClick={() => markScripts()} disabled={!!busy}>{busy === "scan" ? "…" : "📷 Mark scripts"}</button>}
                  </div>
              </div>
              {!doc.paper.built && <div className="regen-bottom">{regenButton}</div>}
              <p className="muted center">Total {totalMarks(doc.paper)} marks · Always review AI-generated questions before use.</p>
            </>
          )}
        </div>
      </main>
      <footer className="site-foot"><a href={`${BASE}/terms`}>Terms of use</a> · <a href={`${BASE}/privacy`}>Privacy</a></footer>

      {drawer && <PapersDrawer user={user} online={online} onSignOut={() => { setDrawer(false); supabase().auth.signOut(); }} onClose={() => setDrawer(false)} onOpen={openDoc} onSignIn={() => { setDrawer(false); setLoginOpen(true); }} />}
      {loginOpen && <Login why={loginWhy} onClose={(sent) => { if (!sent) prefs("wantBundle", null); setLoginOpen(false); setLoginWhy(""); }} />}
      {payOpen && <PayBox key={payOpen.at || 0} start={payOpen} user={user} onSignIn={() => { prefs("wantBundle", { at: Date.now(), price: payOpen.price, bundle: payOpen.bundle }); setPayOpen(false); setLoginWhy("Sign in to buy 5 papers. Your papers stay in your account, on any phone."); setLoginOpen(true); }} what={doc?.paper ? `${gradeName(doc.config?.grade)} · ${areaLabel(doc.config || {})} · ${totalMarks(doc.paper)} marks` : `${gradeName(cfg.grade)} · ${areaLabel(cfg)} · ${plannedTotal} marks`} onClose={() => setPayOpen(false)} onPaid={() => { const was = payOpen; const run = pendingPrint.current; pendingPrint.current = null; if (run) run(); else flash("Paid. Tap Download to print your paper."); setTimeout(() => setPayOpen((o) => (o === was ? false : o)), 1800); }} onSample={async () => { setPayOpen(false); if (!(await openClassSamples(cfg))) flash("A sample of this paper is coming soon."); }} />}
      {addOpen && doc?.paper && <AddQuestion key={addOpen} start={addOpen} config={doc.config} paper={doc.paper} onAdd={addQuestions} onBlank={addBlank} onClose={() => setAddOpen("")} />}
      {shareAt && doc?.paper?.sections[shareAt.si]?.questions[shareAt.qi] && <ShareBox config={doc.config} question={doc.paper.sections[shareAt.si].questions[shareAt.qi]} onClose={() => setShareAt(null)}
        onShared={(meta) => { const next = structuredClone(doc.paper); Object.assign(next.sections[shareAt.si].questions[shareAt.qi].meta, meta); changePaper(next); }} />}
      {publish && <PublishModal links={publish} title={`${header.learningArea} ${gradeName(header.grade)} — ${header.examTitle}`} minutes={head.minutes} onClose={() => setPublish(null)} />}
      {part && (
        <div className="set-shade" onClick={() => setPart(null)}>
          <div className="set-panel" role="dialog" aria-modal="true" aria-label="Paper settings" onClick={(e) => e.stopPropagation()}>
            <div className="set-head"><b>Paper settings</b><button className="btn primary" onClick={() => setPart(null)}>Done</button></div>
            <div className="seg set-tabs">{PARTS.map(([id, label]) => <button key={id} className={part === id ? "on" : ""} onClick={() => setPart(id)}>{label}</button>)}</div>
            <div className="set-body">{settingsBody(part)}</div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

// "Grade 7 Integrated Science" and "today" / "yesterday" / "3 Dec" for the last-paper link.
function paperName(d) {
  const cf = d.config || {};
  return [cf.grade !== undefined ? gradeName(cf.grade) : "", d.header?.learningArea || cf.learningArea || ""].filter(Boolean).join(" ") || "Your paper";
}
function whenSaved(iso) {
  if (!iso) return "";
  const t = new Date(iso), now = new Date();
  const days = Math.round((new Date(now.toDateString()) - new Date(t.toDateString())) / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  return t.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// ---------- The form's steps ----------
const STEPS = ["Class and learning area", "Paper type", "What you have taught"];
// The usual settings sit on one line above Make my paper; "Change" opens them in a panel with three tabs.
const PARTS = [["cover", "Cover page"], ["format", "Marks"], ["hard", "Level"]];
const STEP_LEFT = ["3 short steps", "2 steps left", "Last step"];
// Scan-and-mark is built but switched off ("Coming soon") until Fredrick turns it on:
// set NEXT_PUBLIC_SCAN=1 and SCAN_ENABLED=1 in Vercel, then redeploy.
const SCAN_ON = process.env.NEXT_PUBLIC_SCAN === "1";

// Step 3: how each difficulty is shown. The p-values the AI gets are in DIFFICULTY (lib/curriculum.js).
// The "How hard" line, from easier (left) to harder (right). Moderate is no longer offered;
// an old saved Moderate shows in the middle.
const SLIDE = ["easy", "balanced", "difficult"];
const DIFF_UI = {
  easy: { level: 1, say: "Most learners get it right", p: "p 0.70 – 0.90" },
  moderate: { level: 2, say: "About half get it right", p: "p 0.40 – 0.70" },
  difficult: { level: 3, say: "Few learners get it right", p: "p 0.20 – 0.40" },
  balanced: { say: "Some easy, most moderate, a few hard", p: "30% · 50% · 20%" },
};

const SOURCES = [
  { id: "curriculum", label: "Curriculum", hint: "Tick strands and sub-strands", icon: "book" },
  { id: "notes", label: "My notes or photos", hint: "Type notes, or take photos of the board, a book or a scheme", icon: "notes" },
  { id: "paper", label: "Past paper", hint: "Same layout, new questions", icon: "paper" },
];
const KINDS = [
  { id: "build", label: "Build it myself", hint: "Add questions one by one: from the question bank, from AI, or your own", icon: "edit" },
  { id: "strands", label: "My own test", hint: "On the sub-strands you have taught", icon: "book" },
  { id: "full", label: "Full paper", hint: "Set out like the national paper", icon: "paper" },
  { id: "like", label: "A paper like my past paper", hint: "Snap a past paper: same layout, new questions", icon: "notes" },
];
// Papers saved before step 2 existed have no "kind".
function kindOf(cfg) {
  return cfg.kind || (sourcesOf(cfg).paper ? "like" : "strands");
}
// Which sources are on. Papers from before the three buttons only have "source".
function sourcesOf(cfg) {
  if (cfg.sources) return cfg.sources;
  const s = cfg.source, f = cfg.likeFrom;
  if (s === "like") return { paper: true, curriculum: f === "curriculum" || f === "both", notes: f === "notes" || f === "both" };
  return { curriculum: s !== "notes", notes: s === "notes" || s === "both", paper: false };
}
// The server reads source + likeFrom (see withSource in lib/generate.js).
function withSources(cfg) {
  const on = sourcesOf(cfg);
  if (on.paper) return { ...cfg, sources: on, source: "like", likeFrom: on.curriculum && on.notes ? "both" : on.curriculum ? "curriculum" : on.notes ? "notes" : "paper" };
  return { ...cfg, sources: on, source: on.curriculum && on.notes ? "both" : on.notes ? "notes" : "curriculum", likeFrom: undefined };
}
// One plain sentence saying what the paper will be built from.
function sourceSummary(on) {
  const what = on.curriculum && on.notes ? "the sub-strands you tick, using your notes where they fit" : on.curriculum ? "the sub-strands you tick" : on.notes ? "your notes only" : "the same topics as the past paper";
  return on.paper ? `The new paper will follow the past paper's layout, with new questions on ${what}.` : `Questions will be set on ${what}.`;
}

// ---------- Teacher's own notes ----------
const MAX_FILES = 6;
const MAX_PDF_BYTES = 2_500_000;
const MAX_TOTAL = 4_000_000; // base64 characters, under Vercel's 4.5 MB request limit

function notesFilled(n) {
  return Boolean(n.text.trim() || n.files.length);
}
function notesPayload(n) {
  return { text: n.text, files: n.files.map((f) => ({ mediaType: f.mediaType, data: f.data })) };
}
function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("Could not read " + file.name));
    r.readAsDataURL(file);
  });
}

// Read the text of a Word file (.docx) in the browser: a .docx is a zip holding word/document.xml.
// Reads the text of Office files in the browser, with no library: Word (.docx), PowerPoint (.pptx)
// and LibreOffice (.odt, .odp) files are zip archives of XML.
async function zipEntries(file, wanted) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error(`${file.name} could not be opened. Save it as PDF and add that.`);
  let p = dv.getUint32(eocd + 16, true);
  const n = dv.getUint16(eocd + 10, true);
  const out = [];
  for (let k = 0; k < n; k++) {
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nameLen = dv.getUint16(p + 28, true);
    const extra = dv.getUint16(p + 30, true), comment = dv.getUint16(p + 32, true), local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nameLen));
    if (wanted(name)) {
      const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      let data = buf.subarray(start, start + size);
      if (method === 8) {
        if (typeof DecompressionStream === "undefined") throw new Error("This browser cannot open this file. Save it as PDF and add that.");
        data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
      }
      out.push({ name, xml: new TextDecoder().decode(data) });
    }
    p += 46 + nameLen + extra + comment;
  }
  return out;
}
const unxml = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

// The kinds of file the "Add a file" button takes, and how to read each.
const FILE_KINDS = [
  { test: /\.docx$/i, label: "Word", read: async (f) => {
    const [d] = await zipEntries(f, (n) => n === "word/document.xml");
    return d ? unxml(d.xml.replace(/<w:tab\/>/g, "\t").replace(/<w:br[^>]*\/>/g, "\n").replace(/<\/w:p>/g, "\n")) : "";
  } },
  { test: /\.pptx$/i, label: "PowerPoint", read: async (f) => {
    const slides = await zipEntries(f, (n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    slides.sort((a, b) => Number(a.name.match(/\d+/)[0]) - Number(b.name.match(/\d+/)[0]));
    return slides.map((s, i) => `Slide ${i + 1}:\n` + unxml(s.xml.replace(/<a:br[^>]*\/>/g, "\n").replace(/<\/a:p>/g, "\n"))).join("\n\n");
  } },
  { test: /\.(odt|odp)$/i, label: "LibreOffice", read: async (f) => {
    const [d] = await zipEntries(f, (n) => n === "content.xml");
    return d ? unxml(d.xml.replace(/<text:tab\/>/g, "\t").replace(/<text:line-break\/>/g, "\n").replace(/<\/text:(p|h)>/g, "\n")) : "";
  } },
  { test: /\.(txt|md|csv)$/i, label: "text", read: (f) => f.text() },
];
const OLD_OFFICE = /\.(doc|ppt|xls|rtf|wps)$/i;
const FILE_ACCEPT = ".pdf,application/pdf,.docx,.pptx,.odt,.odp,.txt,.doc,.ppt,.rtf,text/plain";


// One upload box: the teacher's notes, or (like) the past paper to follow. "other" is the other box,
// so both together stay under the size limit.
function NotesBox({ notes, setNotes, other, onError, indigenous, both, like }) {
  const [adding, setAdding] = useState(false);
  const [camera, setCamera] = useState(false);
  const cameraRef = useRef(null);
  const photosRef = useRef(null);
  const fileRef = useRef(null);
  const used = [...notes.files, ...(other?.files || [])].reduce((a, f) => a + f.data.length, 0);

  async function addFiles(list) {
    setAdding(true);
    try {
      const { compressImage } = await import("@/lib/rasterize");
      const files = [...notes.files];
      let total = used, text = notes.text;
      for (const file of list) {
        if (files.length >= MAX_FILES) { onError(`You can add up to ${MAX_FILES} photos or files.`); break; }
        let item;
        const kind = FILE_KINDS.find((k) => k.test.test(file.name));
        if (kind) {
          // Office and text files: their words go into the text box, where the teacher can see and change them.
          const t = (await kind.read(file)).trim();
          if (!t) { onError(`${file.name} has no text we can read. Save it as PDF and add that.`); continue; }
          text = (text.trim() ? text.trim() + "\n\n" : "") + t;
          if (text.length > 40000) { text = text.slice(0, 40000); onError(`${file.name} is very long. Only the first part will be used.`); }
          else onError(`The words from ${file.name} are now in the box above. You can change them.`);
          continue;
        } else if (OLD_OFFICE.test(file.name)) {
          onError(`${file.name} is an old file type we cannot read. Open it and use Save As: choose PDF or Word Document (.docx), then add that.`);
          continue;
        } else if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
          if (file.size > MAX_PDF_BYTES) { onError(`${file.name} is too big. Use a PDF under 2.5 MB, or take photos of the pages instead.`); continue; }
          const url = await readAsDataUrl(file);
          item = { name: file.name, mediaType: "application/pdf", data: url.split(",")[1] };
        } else if (file.type.startsWith("image/")) {
          const url = await compressImage(file, 1600); // big enough to read handwriting, small enough for phone data
          item = { name: file.name, mediaType: "image/jpeg", data: url.split(",")[1], preview: url };
        } else {
          onError(`${file.name}: please add a photo, a PDF, or a Word, PowerPoint or text file.`);
          continue;
        }
        if (total + item.data.length > MAX_TOTAL) { onError("That is too much for one paper. Remove a photo or use a smaller PDF."); break; }
        total += item.data.length;
        files.push(item);
      }
      setNotes({ ...notes, text, files });
    } catch (e) {
      onError(e.message);
    } finally {
      setAdding(false);
      for (const r of [cameraRef, photosRef, fileRef]) if (r.current) r.current.value = "";
    }
  }

  const removeFile = (i) => setNotes({ ...notes, files: notes.files.filter((_, j) => j !== i) });

  return (
    <div className="notes-box">
      <div className="notes-head">
        <b>{like ? "The past paper" : "My notes"}</b>
      </div>
      <p className="muted small">{like
        ? "Add the past paper: photos, a PDF, or a Word or text file. We read its layout: sections, number of questions, marks, time and topics. Then we write new questions. We never copy its questions: any new question too close to it is written again. The paper is not saved."
        : both
        ? "Add what you have taught. Questions will cover the sub-strands you ticked, using your notes where they fit. Your notes are not saved."
        : "Add what you have taught. Every question will come only from your notes. Your notes are not saved."}</p>
      {like && <p className="small permit">Use a paper you are allowed to use, such as your school's own past papers. We take only its layout, never its questions.</p>}
      {indigenous && <p className="small"><b>Best results:</b> add a passage or story in your language (type it or take a photo). The questions will be built from your own words.</p>}
      <textarea rows={4} placeholder={like ? "Or paste the past paper's text here…" : "Type or paste your notes here…"} value={notes.text} maxLength={40000}
        onChange={(e) => setNotes({ ...notes, text: e.target.value })} />
      <div className="notes-files">
        {notes.files.map((f, i) => (
          <div key={i} className="note-file">
            {f.preview ? <img src={f.preview} alt={f.name} /> : <span className="pdf">PDF</span>}
            <span className="name">{f.name}</span>
            <button className="link" onClick={() => removeFile(i)} aria-label={`Remove ${f.name}`}>Remove</button>
          </div>
        ))}
      </div>
      {/* Separate buttons: on phones, a button that also takes PDFs opens the file browser instead of the camera.
          "Take a photo" opens the camera inside the page; the capture input is the fallback. */}
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => addFiles([...e.target.files])} />
      <input ref={photosRef} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles([...e.target.files])} />
      <input ref={fileRef} type="file" accept={FILE_ACCEPT} multiple hidden onChange={(e) => addFiles([...e.target.files])} />
      {camera && (
        <Camera max={MAX_FILES - notes.files.length}
          onDone={(files) => { setCamera(false); addFiles(files); }}
          onClose={() => setCamera(false)}
          onFallback={() => { setCamera(false); cameraRef.current?.click(); }} />
      )}
      <div className="upload-row">
        <button className="btn" onClick={() => setCamera(true)} disabled={adding || notes.files.length >= MAX_FILES}><Icon name="camera" size={22} /><span>Take a photo</span></button>
        <button className="btn" onClick={() => photosRef.current?.click()} disabled={adding || notes.files.length >= MAX_FILES}><Icon name="image" size={22} /><span>Choose photos</span></button>
        <button className="btn" onClick={() => fileRef.current?.click()} disabled={adding}><Icon name="file" size={22} /><span>Add a file</span></button>
      </div>
      {adding && <p className="muted small adding"><span className="spin dark" /> Adding…</p>}
      <p className="muted small">{like ? "Photos" : "Photos of your notes, the board or a textbook page"}: up to {MAX_FILES}. Files: one PDF under 2.5 MB, or Word, PowerPoint or text files.</p>
      {notesFilled(notes) && (
        <div className="notes-on">
          ✓ {like ? "Past paper added." : both ? "Your notes will be used with the sub-strands you ticked." : "Questions will be set from your notes."}{" "}
          <button className="link" onClick={() => setNotes({ text: "", files: [] })}>{like ? "Remove the past paper" : "Clear notes"}</button>
        </div>
      )}
    </div>
  );
}

// The open step: its number, a plain question as the title, the choices and a Next button.
// A drawn exam paper for the welcome band: our own drawing, a made-up school, never a real paper.
function BandPaper() {
  return (
    <div className="band-art" aria-hidden="true">
      <div className="bp">
        <div className="bp-back" />
        <div className="bp-sch">MWANGAZA HILLS SCHOOL</div>
        <div className="bp-ttl">END OF TERM 3 ASSESSMENT · GRADE 7 · INTEGRATED SCIENCE</div>
        <div className="bp-nm"><span>Name: ....................</span><span>Adm No: ........</span></div>
        <div className="bp-q">1. Which of these is a mixture?</div>
        <div className="bp-o"><span>A. Salt</span><span>B. Soil</span><span>C. Water</span><span>D. Gold</span></div>
        <div className="bp-q">2. Which method separates sand from water?</div>
        <div className="bp-o"><span>A. Filtering</span><span>B. Sieving</span><span>C. Boiling</span></div>
        <div className="bp-q">3. Name two ways of separating a mixture. (2 marks)</div>
        <div className="bp-l" /><div className="bp-l" />
        <div className="bp-q">4. Explain why we boil drinking water. (2 marks)</div>
        <div className="bp-l" /><div className="bp-l" />
        <span className="bp-tag"><Icon name="check" size={13} /> Marking scheme</span>
        <span className="bp-badge">Word · PDF</span>
      </div>
    </div>
  );
}

function Card({ step, title, sub, children, onNext, foot, error, wait }) {
  return (
    <section className="card acc-open" id={`step-${step}`}>
      <div className="card-head acc-head">
        <span className="acc-n">{step}</span>
        <div><h2>{title}</h2>{sub && <p className="card-sub">{sub}</p>}</div>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {children}
      {foot && <div className="acc-foot last">{foot}</div>}
      {onNext ? <div className="acc-foot"><span className="acc-next-hint">Step {step} of {STEPS.length} · Next: {STEPS[step]}</span><button className="btn primary" onClick={onNext}>Next <Icon name="right" size={18} /></button></div>
        : wait && <div className="acc-foot"><span className="acc-next-hint">{wait}</span><button className="btn primary" disabled>Next <Icon name="right" size={18} /></button></div>}
    </section>
  );
}
// An optional setting: hidden until the teacher ticks it. Unticking hides it and clears the choices.
function Extra({ label, hint, open, count, onToggle, children }) {
  return (
    <div className={`extra${open ? " open" : ""}`}>
      <label className="extra-row">
        <input type="checkbox" checked={open} onChange={(e) => onToggle(e.target.checked)} />
        <span className="extra-text"><b>{label}</b><small>{hint}</small></span>
        {open && count > 0 && <span className="extra-count">{count} picked</span>}
      </label>
      {open && <div className="extra-body">{children}</div>}
    </div>
  );
}
// "Paper" alone reads oddly ("903 · Paper"): name a single paper after its learning area.
function paperTitle(p, area) {
  return p.title === "Paper" && area ? `${area} paper` : p.title;
}
function Field({ label, hint, children }) {
  return (
    <div className="field">
      <label className="flabel">{label}{hint && <small className="fhint">{hint}</small>}</label>
      {children}
    </div>
  );
}
function Num({ label, value, onChange, min = 0, max = 100, step = 1 }) {
  return (
    <div className="field">
      <label className="flabel">{label}</label>
      <div className="num">
        <button onClick={() => onChange(Math.max(min, value - step))} aria-label="less">−</button>
        <input type="number" value={value} min={min} max={max} onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || min)))} />
        <button onClick={() => onChange(Math.min(max, value + step))} aria-label="more">+</button>
      </div>
    </div>
  );
}

function PapersDrawer({ user, online, onClose, onOpen, onSignIn, onSignOut }) {
  const [local, setLocal] = useState([]);
  const [remote, setRemote] = useState(null);
  const [err, setErr] = useState("");
  const [owner, setOwner] = useState(false); // the owner also sees "Sample papers" (app/samples)
  useEffect(() => {
    setLocal(loadLocal());
    if (user) api("/api/papers?mine=1").then((r) => setRemote(r.papers)).catch((e) => setErr(e.message));
    if (user) api("/api/samples/make?check=1").then((r) => setOwner(!!r.owner)).catch(() => {});
  }, [user]);

  const row = (d, key, isLocal) => (
    <li key={key}>
      <button className="paper-item" onClick={() => onOpen(d)}>
        <b>{areaLabel(d.config)} · {gradeName(d.config?.grade)}</b>
        <span>{d.header?.examTitle} {d.header?.term} {d.header?.year}</span>
        <small>{new Date(d.savedAt || d.created_at || d.createdAt).toLocaleString()}{(d.isOnline || d.is_online) ? " · online test" : ""}</small>
      </button>
      {d.id && (d.ownerKey || d.owner_key) && (SCAN_ON || d.isOnline || d.is_online) && (
        <a className="link" href={`${BASE}/?results=${d.id}&key=${d.ownerKey || d.owner_key}`}>{(d.isOnline || d.is_online) ? "Results" : "Results / mark scripts"}</a>
      )}
      {isLocal && <button className="link danger" onClick={() => { removeLocal(d.localId); setLocal(loadLocal()); }}>Remove</button>}
    </li>
  );

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head"><h2>My papers</h2><button className="btn ghost" onClick={onClose}>Close</button></div>
        {online && !user && (
          <div className="notice">Papers below are saved on this device only. <button className="link" onClick={onSignIn}>Sign in free</button> to keep them on any phone or computer.</div>
        )}
        {user && (
          <>
            <h3>Saved to your account</h3>
            {err && <p className="error">{err}</p>}
            {!remote ? <p className="muted">Loading…</p> : remote.length === 0 ? <p className="muted">None yet. New papers save here automatically.</p> : <ul className="paper-list">{remote.map((d) => row(d, d.id, false))}</ul>}
          </>
        )}
        <h3>On this device</h3>
        {local.length === 0 ? <p className="muted">No papers yet.</p> : <ul className="paper-list">{local.map((d) => row(d, d.localId, true))}</ul>}
        {user && <PointsBox />}
        {owner && <a className="btn smp-link" href={`${BASE}/samples`}>Sample papers <small>owner only</small></a>}
        {user && <div className="drawer-foot"><span>Signed in as <b>{user.email}</b></span><button className="btn ghost" onClick={onSignOut}>Sign out</button></div>}
      </aside>
    </div>
  );
}

// Google sign-in shows once Fredrick has turned on Google in Supabase and set NEXT_PUBLIC_GOOGLE_SIGNIN=1 in Vercel.
// Fredrick, Dec 2026: Google only once it is on. The email link is used only until then.
const GOOGLE_ON = process.env.NEXT_PUBLIC_GOOGLE_SIGNIN === "1";

// The payment box that pops up after "Make my paper". Paying by M-Pesa (phone number, then the PIN prompt on the
// teacher's phone, all on this page) is coming; until then it offers the sample of the paper.
// Pay for one paper by M-Pesa (app/api/pay). The teacher types a number, enters the PIN on the phone,
// and the paper is set as soon as PayHero says the payment went through.
// The payment pop-up: choose 1 or 5 papers, type the M-Pesa number, pay, then "Check your phone".
// On phones it slides up from the bottom; on laptops it sits in the middle (styles: .pay-*).
const PhoneIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M11 18h2" /></svg>
);
const ShieldIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" strokeLinecap="round" /></svg>
);
const masked = (p) => { const d = String(p || "").replace(/\D/g, ""); return d.length >= 9 ? `${d.slice(0, 4)} ••• ${d.slice(-3)}` : p; };

// Sharing one of the teacher's own questions into the question bank (app/api/share). They pick its sub-strand
// and tick that they wrote it themselves; the question is checked before it joins the bank.
function ShareBox({ config, question, onClose, onShared }) {
  const strands = strandsFor(config.learningArea, config.grade);
  const [sub, setSub] = useState(question.meta?.subStrand && strands.some((s) => s.subStrands.includes(question.meta.subStrand)) ? question.meta.subStrand : "");
  const [own, setOwn] = useState(false);
  const [state, setState] = useState({ busy: false, error: "", done: false });
  async function share() {
    setState({ busy: true, error: "", done: false });
    try {
      const strand = strands.find((s) => s.subStrands.includes(sub))?.strand || "";
      await api("/api/share", { method: "POST", body: { config, own, question: { ...question, meta: { ...(question.meta || {}), strand, subStrand: sub } } } });
      onShared({ shared: true, strand, subStrand: sub });
      setState({ busy: false, error: "", done: true });
    } catch (e) { setState({ busy: false, error: e.message, done: false }); }
  }
  return (
    <div className="set-shade" onClick={state.busy ? undefined : onClose}>
      <div className="set-panel share-box" role="dialog" aria-modal="true" aria-label="Share your question" onClick={(e) => e.stopPropagation()}>
        <div className="set-head"><b>Share your question</b>{!state.busy && <button className="btn" onClick={onClose}>Close</button>}</div>
        <div className="set-body">
          {state.done ? <>
            <p className="aq-msg">✓ Shared. Thank you!</p>
            <p>Other teachers can now find your question in the question bank. You get 1 point each time another teacher prints a paper with it. 20 points give you a free paper.</p>
            <button className="btn primary" onClick={onClose}>Done</button>
          </> : <>
            <p className="muted">Other teachers will find it in the question bank, under its sub-strand. You get 1 point each time another teacher prints a paper with it.</p>
            <label className="aq-field">Sub-strand
              <select value={sub} onChange={(e) => setSub(e.target.value)}>
                <option value="">Pick the sub-strand</option>
                {strands.map((s) => <optgroup key={s.strand} label={s.strand}>{s.subStrands.map((x) => <option key={x} value={x}>{x}</option>)}</optgroup>)}
              </select>
            </label>
            <label className="check share-own"><input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} /> I wrote this question myself. It is not copied from a national paper, a book or another teacher's paper.</label>
            {state.error && <p className="error">{state.error}</p>}
            <button className="btn primary" onClick={share} disabled={!sub || !own || state.busy}>{state.busy ? <><span className="spin" /> Checking your question…</> : "Share question"}</button>
          </>}
        </div>
      </div>
    </div>
  );
}

// Points for shared questions, in My papers (signed in only).
function PointsBox() {
  const [p, setP] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/points").then(setP).catch(() => {}); }, []);
  if (!p) return null;
  async function getPaper() {
    setBusy(true);
    try { setP(await api("/api/points", { method: "POST" })); setMsg("A free paper was added to your account. It is used the next time you print a new paper."); }
    catch (e) { setMsg(e.message); }
    finally { setBusy(false); }
  }
  return (
    <div className="points-box">
      <p><b>⭐ {p.points} point{p.points === 1 ? "" : "s"}</b> <small>· {p.shared} question{p.shared === 1 ? "" : "s"} shared</small></p>
      <p className="muted">Share your own questions from Edit. You get 1 point each time another teacher prints a paper with one. {p.perPaper} points give you a free paper{p.freeThisMonth < 3 ? ` (${p.freeThisMonth} more this month)` : ""}.</p>
      {p.canRedeem && <button className="btn primary" onClick={getPaper} disabled={busy}>{busy ? "…" : `Get a free paper (${p.perPaper} points)`}</button>}
      {msg && <p className="aq-msg">{msg}</p>}
    </div>
  );
}

function PayBox({ start, what, user, onSignIn, onClose, onSample, onPaid }) {
  const [info, setInfo] = useState(start?.price ? start : null); // { on, price, bundle }
  const [phone, setPhone] = useState(() => prefs("payPhone") || "");
  const [step, setStep] = useState("form"); // form | sending | waiting | paid | failed | late
  const [plan, setPlan] = useState(() => (user && (start?.plan === "bundle" || prefs("payPlan") === "bundle") ? "bundle" : "one")); // one paper, or 5 papers
  const [err, setErr] = useState("");
  const [canLeave, setCanLeave] = useState(false); // after 15 seconds of waiting: "Didn't get the prompt? Try again"
  const stop = useRef(false);
  const attempt = useRef(0); // a new try stops the old one from waiting
  const lastId = useRef(null); // the payment waited for, so "Check again" asks about the same one
  useEffect(() => {
    if (!info) api("/api/pay").then(setInfo).catch(() => setInfo({ on: false }));
    return () => { stop.current = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function pay() {
    const mine = ++attempt.current;
    const gone = () => stop.current || attempt.current !== mine;
    setErr("");
    setCanLeave(false);
    setStep("sending");
    try {
      const { id } = await api("/api/pay", { method: "POST", body: { phone, plan } });
      prefs("payPhone", phone);
      prefs("payPlan", plan);
      lastId.current = id;
      if (gone()) return;
      setStep("waiting");
      setTimeout(() => { if (!gone()) setCanLeave(true); }, 15_000);
      await waitFor(id, 90_000, gone);
    } catch (e) {
      if (gone()) return;
      setErr(e.message);
      setStep("form");
    }
  }
  // Asks how the payment went until the answer comes or time runs out ("late": no answer yet).
  async function waitFor(id, ms, gone) {
    // The M-Pesa prompt expires after about a minute, so the page waits 90 seconds at most.
    // The server holds each check until the answer comes (up to 20 seconds), so the paper is ready at once.
    const until = Date.now() + ms;
    while (!gone() && Date.now() < until) {
      const wait = Math.max(1, Math.min(20, Math.round((until - Date.now()) / 1000)));
      const r = await api(`/api/pay?id=${encodeURIComponent(id)}&wait=${wait}`).catch(() => null);
      if (gone()) return;
      if (r?.status === "paid") { setStep("paid"); onPaid(); return; }
      if (r?.status === "failed") { setStep("failed"); return; }
      if (!r) await new Promise((res) => setTimeout(res, 2000));
    }
    if (!gone()) setStep("late");
  }

  // No answer from M-Pesa yet: ask about the same payment again (never a second prompt, so nobody pays twice).
  async function checkAgain() {
    const mine = ++attempt.current;
    setStep("waiting");
    await waitFor(lastId.current, 40_000, () => stop.current || attempt.current !== mine).catch(() => setStep("late"));
  }
  // Back to the number box: check the number, or send a new prompt.
  function backToForm() {
    attempt.current++;
    setCanLeave(false);
    setStep("form");
  }

  const price = info?.price || 40;
  const bundle = info?.bundle || { price: 150, papers: 5 };
  const amount = plan === "bundle" ? bundle.price : price;
  const save = price * bundle.papers - bundle.price;
  const each = Math.round(bundle.price / bundle.papers);
  const busy = step === "waiting" || step === "paid";
  const ready = phone.replace(/\D/g, "").length >= 9;
  return (
    <div className="overlay pay-overlay" onClick={busy ? undefined : onClose}>
      <div className="pay-sheet" role="dialog" aria-modal="true" aria-label="Pay for your paper" onClick={(e) => e.stopPropagation()}>
        <div className="pay-head">
          <h2>Pay for your paper</h2>
          {what && <span className="pay-what"><Icon name="file" size={13} /> {what}</span>}
          {!busy && <button className="pay-x" onClick={onClose} aria-label="Close">✕</button>}
        </div>
        <div className="pay-body">
          {!info ? <p className="muted pay-center"><span className="spin" /> One moment…</p>
            : !info.on ? (
              <>
                <p>Paying by M-Pesa is coming soon. You will type your M-Pesa number here, enter your PIN on your phone, and your paper will be ready.</p>
                {!start?.print && <button className="pay-cta" onClick={onSample}>See a sample of this paper</button>}
              </>
            ) : step === "waiting" ? (
              <div className="pay-center">
                <div className="pay-phone-pic" aria-hidden="true">
                  <svg width="74" height="118" viewBox="0 0 74 118"><rect x="2" y="2" width="70" height="114" rx="12" fill="#fff" stroke="#0f4c5c" strokeWidth="3" /><rect x="28" y="8" width="18" height="3" rx="1.5" fill="#0f4c5c" /><rect x="10" y="30" width="54" height="50" rx="6" fill="#e5f0f2" /><text x="37" y="45" fontSize="8" fontWeight="800" textAnchor="middle" fill="#0f4c5c">PAY KES {amount}</text><text x="37" y="56" fontSize="6.5" textAnchor="middle" fill="#5d6879">Enter PIN</text><g fill="#0f4c5c"><circle className="pin p1" cx="25" cy="68" r="3" /><circle className="pin p2" cx="33" cy="68" r="3" /><circle className="pin p3" cx="41" cy="68" r="3" /><circle className="pin p4" cx="49" cy="68" r="3" /></g><rect x="20" y="90" width="34" height="10" rx="5" fill="#e4572e" /></svg>
                </div>
                <p className="pay-title">Check your phone</p>
                <p className="pay-msg">Enter your <span className="nowrap">M-Pesa</span> PIN to pay <b>KES {amount}</b>.</p>
                <p className="pay-to">Sent to {masked(phone)} <button className="linkbtn" onClick={backToForm}>Change</button></p>
                <ol className="pay-steps">
                  <li className="done"><i>✓</i>Prompt sent</li>
                  <li className="now"><i /><span><b>Enter your PIN</b><small>Keep this page open</small></span></li>
                  <li className="next"><i />Your paper is ready to print</li>
                </ol>
                {canLeave && <button className="linkbtn pay-again" onClick={backToForm}>Didn't get the prompt? Try again</button>}
              </div>
            ) : step === "paid" ? (
              <div className="pay-center">
                <div className="pay-done" aria-hidden="true"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div>
                <p className="pay-title">Paid. Thank you!</p>
                <p className="pay-msg">Getting your paper ready…</p>
                <div className="pay-bar"><i /></div>
                <dl className="pay-rec">
                  <div><dt>Amount</dt><dd>KES {amount}</dd></div>
                  <div><dt>From</dt><dd>{masked(phone)}</dd></div>
                  {plan === "bundle" && <div><dt>Papers</dt><dd>{bundle.papers} (1 used now)</dd></div>}
                </dl>
                {plan === "bundle" && <p className="pay-left">⭐ {bundle.papers - 1} papers left in your account</p>}
              </div>
            ) : step === "failed" || step === "late" ? (
              <div className="pay-center">
                <div className="pay-warn" aria-hidden="true"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5" /><circle cx="12" cy="16.5" r=".6" fill="#b45309" /></svg></div>
                <p className="pay-title">Payment not completed</p>
                {step === "failed" ? <>
                  <p className="pay-msg">The prompt was cancelled or did not go through.</p>
                  <p className="pay-safe">✓ No money was taken</p>
                  <button className="pay-cta" onClick={pay}>Try again ↻</button>
                  <button className="pay-btn2" onClick={backToForm}>Use a different number</button>
                  <p className="pay-tip">Keep your phone on, with network, and check you have enough money in <span className="nowrap">M-Pesa</span>.</p>
                </> : <>
                  <p className="pay-msg">We have not heard back from M-Pesa yet.</p>
                  <p className="pay-tip"><b>If you entered your PIN, do not pay again.</b> When the M-Pesa message comes, tap "Check again", or tap Download again later on this phone: your payment is not lost.</p>
                  <button className="pay-cta" onClick={checkAgain}>Check again ↻</button>
                  <button className="pay-btn2" onClick={pay}>I did not enter my PIN: send a new prompt</button>
                </>}
              </div>
            ) : (
              <>
                {start?.signedIn && user && <p className="pay-signed">✓ You're signed in. Now pay for your {bundle.papers} papers.</p>}
                <div className="pay-plans" role="radiogroup" aria-label="How many papers">
                  <label className={`pay-plan${plan === "one" ? " on" : ""}`}>
                    <input type="radio" name="pay-plan" checked={plan === "one"} onChange={() => setPlan("one")} />
                    <i className="pay-tick" aria-hidden="true" />
                    <span className="pay-n">1 paper</span>
                    <span className="pay-p"><small>KES</small>{price}</span>
                    <span className="pay-e">This paper</span>
                  </label>
                  <label className={`pay-plan${plan === "bundle" ? " on" : ""}`}>
                    <input type="radio" name="pay-plan" checked={plan === "bundle"} onChange={() => (user ? setPlan("bundle") : onSignIn())} />
                    {save > 0 && <span className="pay-ribbon">SAVE KES {save}</span>}
                    <i className="pay-tick" aria-hidden="true" />
                    <span className="pay-n">{bundle.papers} papers {!user && <span className="pay-lock">🔒 sign in</span>}</span>
                    <span className="pay-p"><small>KES</small>{bundle.price}</span>
                    <span className="pay-e">KES {each} each</span>
                  </label>
                </div>
                <label className="pay-label" htmlFor="pay-phone">M-Pesa number</label>
                <div className="pay-field">
                  <span className="pay-ic"><PhoneIcon /></span>
                  <input id="pay-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ready && step !== "sending" && pay()} />
                </div>
                <p className="pay-help">We send the <span className="nowrap">M-Pesa</span> prompt to this number.</p>
                {err && <p className="error">{err}</p>}
                <button className="pay-cta" onClick={pay} disabled={step === "sending" || !ready}>
                  {step === "sending" ? <><span className="spin" /> Sending the prompt…</> : <>Pay KES {amount} <span aria-hidden="true">→</span></>}
                </button>
                <p className="pay-trust"><ShieldIcon /><span>{plan === "bundle" ? `This paper now. The other ${bundle.papers - 1} wait in your account.` : "You confirm with your own M-Pesa PIN. You pay once for this paper: you can print it again for free."}</span></p>
                {!start?.print && <button className="linkbtn pay-sample" onClick={onSample}>See a sample first</button>}
              </>
            )}
        </div>
      </div>
    </div>
  );
}

// The sign-in box, in the same style as the payment pop-up (styles: .pay-* and .login-*).
const MailIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M4 7l8 6 8-6" /></svg>
);
const GoogleLogo = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
);

const CODE_LEN = 6;
function Login({ why, onClose }) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState("email"); // email | code
  const [sending, setSending] = useState(false);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [err, setErr] = useState("");
  const [going, setGoing] = useState(false);
  const [wait, setWait] = useState(0); // seconds before a new code can be sent
  const codeRef = useRef(null);
  const ok = /\S+@\S+\.\S+/.test(email.trim());
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  async function send() {
    setErr("");
    setSending(true);
    // One email with a 6-digit code (and a link, if the email still has one).
    const { error } = await supabase().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin + BASE } });
    setSending(false);
    if (error) return setErr(/rate|seconds|too many/i.test(error.message) ? "Please wait a minute, then try again." : error.message);
    setCode("");
    setWait(60);
    setStep("code");
    setTimeout(() => codeRef.current?.focus(), 50);
  }
  async function check(token) {
    setErr("");
    setChecking(true);
    const { error } = await supabase().auth.verifyOtp({ email: email.trim(), token, type: "email" });
    setChecking(false);
    // On success the page sees the sign-in and closes this box.
    if (error) {
      setErr("That code did not work. Check the email and try again, or send a new code.");
      setCode("");
      codeRef.current?.focus();
    }
  }
  function typed(v) {
    const d = v.replace(/\D/g, "").slice(0, CODE_LEN);
    setCode(d);
    if (err) setErr("");
    if (d.length === CODE_LEN && !checking) check(d);
  }
  async function google() {
    setErr("");
    setGoing(true);
    // The form is already kept on this device, so the teacher comes back to the same step.
    const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + BASE } });
    if (error) { setGoing(false); setErr("Google sign-in did not work. Please try again."); }
  }
  const close = () => onClose(step === "code");
  return (
    <div className="overlay pay-overlay" onClick={close}>
      <div className="pay-sheet" role="dialog" aria-modal="true" aria-label="Sign in" onClick={(e) => e.stopPropagation()}>
        <div className="pay-head">
          <h2>{step === "code" ? "Enter your code" : "Sign in, free"}</h2>
          <span className="pay-what">{step === "code" ? <>Sent to {email.trim()}</> : "🔑 No password needed"}</span>
          <button className="pay-x" onClick={close} aria-label="Close">✕</button>
        </div>
        <div className="pay-body">
          {step === "code" ? (
            <div className="pay-center">
              <p className="pay-msg">Type the {CODE_LEN}-digit code from your email.</p>
              <label className="code-boxes" onClick={() => codeRef.current?.focus()}>
                <input ref={codeRef} id="login-code" className="code-input" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={CODE_LEN} value={code} onChange={(e) => typed(e.target.value)} disabled={checking} aria-label="Sign-in code" />
                {Array.from({ length: CODE_LEN }, (_, i) => (
                  <span key={i} className={i < code.length ? "f" : i === code.length && !checking ? "cur" : ""} aria-hidden="true">{code[i] || ""}</span>
                ))}
              </label>
              {checking ? <p className="pay-msg"><span className="spin" /> Signing you in…</p>
                : err ? <p className="error">{err}</p> : null}
              <p className="pay-tip">No email? Look in Spam or Promotions.{" "}
                {wait > 0 ? <span>New code in {wait}s</span> : <button className="linkbtn" onClick={send} disabled={sending}>{sending ? "Sending…" : "Send a new code"}</button>}
              </p>
              <p className="pay-tip">Got a link, not a code? Tap the link in the email, on this phone.</p>
              <button className="linkbtn" onClick={() => { setStep("email"); setErr(""); setCode(""); }}>Use a different email</button>
            </div>
          ) : (
            <>
              {why && <p className="login-why"><span aria-hidden="true">🔒</span><span>{why}</span></p>}
              <ul className="login-good">
                <li>Keep every paper you make, on any phone</li>
                <li>Buy 5 papers and save money</li>
                <li>Put tests online and see your learners' results</li>
              </ul>
              {GOOGLE_ON && (
                <>
                  <button className="login-google" onClick={google} disabled={going}>
                    {going ? <span className="spin" /> : <GoogleLogo />}
                    <span>{going ? "Opening Google…" : "Continue with Google"}</span>
                  </button>
                  <p className="login-or"><span>or use your email</span></p>
                </>
              )}
              <label className="pay-label" htmlFor="login-email">Your email</label>
              <div className="pay-field">
                <span className="pay-ic"><MailIcon /></span>
                <input id="login-email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ok && !sending && send()} />
              </div>
              <p className="pay-help">We email you a {CODE_LEN}-digit code.</p>
              <button className={GOOGLE_ON ? "pay-btn2" : "pay-cta"} onClick={send} disabled={!ok || sending}>
                {sending ? <><span className="spin" /> Sending…</> : <>Send me a code <span aria-hidden="true">→</span></>}
              </button>
              {err && <p className="error">{err}</p>}
              <p className="pay-tip login-terms">By signing in, you agree to our <a href={`${BASE}/terms`} target="_blank" rel="noreferrer">Terms of use</a> and <a href={`${BASE}/privacy`} target="_blank" rel="noreferrer">Privacy</a> rules.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PublishModal({ links, title, minutes, onClose }) {
  const [copied, setCopied] = useState("");
  const copy = (t, k) => { navigator.clipboard?.writeText(t); setCopied(k); setTimeout(() => setCopied(""), 2000); };
  const msg = `📝 ${title}\nTime: ${formatMinutes(minutes)}\nOpen this link, write your name and admission number, then answer all questions:\n${links.take}`;
  const short = (u) => u.replace(/^https?:\/\//, "");
  return (
    <div className="overlay pay-overlay" onClick={onClose}>
      <div className="pay-sheet" role="dialog" aria-modal="true" aria-label="Your test is online" onClick={(e) => e.stopPropagation()}>
        <div className="pay-head">
          <h2>Your test is online</h2>
          <span className="pay-what"><Icon name="file" size={13} /> {title} · {formatMinutes(minutes)}</span>
          <button className="pay-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="pay-body">
          <p className="pub-h"><span className="pub-n">1</span> Send this link to your learners</p>
          <div className="pub-link">
            <span className="pub-url">{short(links.take)}</span>
            <button className="pub-copy" onClick={() => copy(links.take, "t")}>{copied === "t" ? "✓ Copied" : "Copy"}</button>
          </div>
          <a className="pub-wa" href={whatsappLink(msg)} target="_blank" rel="noreferrer"><Icon name="share" size={18} /> Send on WhatsApp</a>
          <p className="pay-help">Learners need no app and no account. Their answers are marked for you.</p>
          <p className="pub-h"><span className="pub-n">2</span> See the results <span className="pub-private">🔒 Keep private</span></p>
          <div className="pub-link">
            <span className="pub-url">{short(links.results)}</span>
            <button className="pub-copy" onClick={() => copy(links.results, "r")}>{copied === "r" ? "✓ Copied" : "Copy"}</button>
          </div>
          <a className="pay-btn2 pub-open" href={links.results} target="_blank" rel="noreferrer">Open results</a>
          <p className="pay-tip">Do not share the results link with learners. You can also find it later in My papers.</p>
        </div>
      </div>
    </div>
  );
}
