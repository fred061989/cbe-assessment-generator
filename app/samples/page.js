"use client";
// Owner only: make the free sample paper of a class (app/api/samples/make).
// Fredrick, Dec 2026: "I should be able to choose the sample paper i want to make": pick a grade, tap Make.
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { api, downloadBlob } from "@/lib/client";
import { BASE } from "@/lib/base";

const PaperView = dynamic(() => import("@/components/PaperView"), { ssr: false });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const keyOf = (c) => `${c.area}|${c.grade}`;

// "Sample paper", in Kiswahili on Kiswahili papers.
const sampleHead = (area, grade) => ({ ...SAMPLE_HEAD, learningArea: area, grade, ...(/Kiswahili/i.test(area || "") ? { examTitle: "Karatasi ya Mfano" } : {}) });
const SAMPLE_HEAD = { school: "", examTitle: "Sample paper", term: "", year: "", minutes: 0, time: "", showName: false, showAdm: false, showClass: false, showDate: false, showRubric: true, colorPictures: true, instructions: "" };
const GRADES = ["PP1", "PP2", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export default function SamplesPage() {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [state, setState] = useState({}); // key -> { s: "making" | "failed", msg }
  const [grade, setGrade] = useState("7");
  const [open, setOpen] = useState(null); // { label, config, paper }

  async function load() {
    try {
      const { classes } = await api("/api/samples/make");
      setList(classes);
    } catch (e) {
      setError(e.message || "Could not load the sample papers.");
    }
  }
  useEffect(() => { load(); }, []);

  const mark = (c, v) => setState((x) => { const n = { ...x }; if (v) n[keyOf(c)] = v; else delete n[keyOf(c)]; return n; });

  // One paper at a time per subject; the owner can start another subject while one is making.
  async function make(c, redo = false) {
    mark(c, { s: "making" });
    for (let tries = 0; tries < 4; tries++) {
      try {
        await api("/api/samples/make", { method: "POST", body: { area: c.area, grade: c.grade, redo } });
        setList((l) => l.map((x) => (keyOf(x) === keyOf(c) ? { ...x, done: true } : x)));
        mark(c, null);
        return;
      } catch (e) {
        if (e.data?.busy && tries < 3) { mark(c, { s: "making", msg: "AI busy, waiting a minute…" }); await sleep(60000); continue; }
        mark(c, { s: "failed", msg: e.message });
        return;
      }
    }
  }

  async function look(c) {
    try {
      const s = await api(`/api/samples/make?open=${encodeURIComponent(keyOf(c))}`);
      setOpen({ label: c.label, ...s });
      setTimeout(() => document.getElementById("smp-paper")?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (e) {
      alert(e.message);
    }
  }

  // Download a ready sample as a PDF (paper and marking scheme), to read it or send it on.
  const [saving, setSaving] = useState("");
  async function download(c) {
    setSaving(keyOf(c));
    try {
      const s = await api(`/api/samples/make?open=${encodeURIComponent(keyOf(c))}`);
      const header = sampleHead(s.config.learningArea, s.config.grade);
      const [{ prepareImages }, { buildPdf }] = await Promise.all([import("@/lib/rasterize"), import("@/lib/exportPdf")]);
      const images = await prepareImages(s.paper, { color: true });
      const { blob } = await buildPdf({ header, paper: s.paper, images }, "both");
      downloadBlob(blob, `Sample ${c.label.replace(" · ", " ")}.pdf`);
    } catch (e) {
      alert("Could not download: " + e.message);
    } finally {
      setSaving("");
    }
  }

  // Check every ready sample with the paper checks (lib/guard.js), all grades at once (Fredrick, Dec 2026:
  // "ensure every paper the tool makes is of quality"). Nothing is changed: a sample with problems can be redone.
  const [checks, setChecks] = useState({}); // key -> { why: [] } or { error }
  const [checking, setChecking] = useState(false);
  async function checkAll() {
    setChecking(true);
    const { paperFaults, fixTables } = await import("@/lib/guard");
    const todo = list.filter((c) => c.done);
    for (let i = 0; i < todo.length; i += 4) {
      await Promise.all(todo.slice(i, i + 4).map(async (c) => {
        try {
          const s = await api(`/api/samples/make?open=${encodeURIComponent(keyOf(c))}`);
          fixTables(s.paper);
          const qs = s.paper.sections.flatMap((x) => x.questions);
          const why = paperFaults(s.paper, s.config).map((f) => `Question ${qs.indexOf(f.q) + 1}: ${f.why}`);
          setChecks((x) => ({ ...x, [keyOf(c)]: { why } }));
        } catch (e) {
          setChecks((x) => ({ ...x, [keyOf(c)]: { error: e.message } }));
        }
      }));
    }
    setChecking(false);
  }
  const checkMark = (c) => {
    const k = checks[keyOf(c)];
    if (!k) return null;
    if (k.error) return <span className="smp-bad"> · could not check</span>;
    return k.why.length ? <span className="smp-bad" title={k.why.join("\n")}> · ⚠ {k.why.length} problem{k.why.length === 1 ? "" : "s"}: redo</span> : <span> · ✓ passes the checks</span>;
  };

  if (error) {
    return (
      <main className="smp">
        <div className="smp-card"><div className="smp-head">Sample papers <small>owner only</small></div>
          <div className="smp-body"><p>{error}</p><p className="muted">Sign in with the owner email on the main page first, then come back.</p>
            <a className="btn primary" href={`${BASE}/`}>Go to the main page</a></div></div>
      </main>
    );
  }
  if (!list) return <main className="smp"><p className="muted"><span className="spin" /> Loading…</p></main>;

  const grades = GRADES.filter((g) => list.some((c) => c.grade === g));
  const shown = list.filter((c) => c.grade === grade);
  const right = (c) => {
    const st = state[keyOf(c)];
    if (st?.s === "making") return <span className="smp-now">{st.msg || "making… about 2 min"}</span>;
    if (st?.s === "failed") return <span className="smp-bad" title={st.msg}>✗ failed · <button className="linkbtn" onClick={() => make(c, c.done)}>try again</button></span>;
    if (c.done) return <span className="smp-ok">✓ ready · <button className="linkbtn" onClick={() => look(c)}>open</button> · <button className="linkbtn" disabled={!!saving} onClick={() => download(c)}>{saving === keyOf(c) ? "saving…" : "download"}</button> · <button className="linkbtn" onClick={() => { if (window.confirm(`Make a new sample for ${c.label}? The old one is replaced.`)) make(c, true); }}>redo</button>{checkMark(c)}</span>;
    return <button className="btn smp-make" onClick={() => make(c)}>Make</button>;
  };
  const failed = Object.values(state).find((v) => v.s === "failed")?.msg;
  const ready = list.filter((c) => c.done).length;

  return (
    <main className="smp">
      <p><a className="linkbtn" href={`${BASE}/`}>‹ Back to the main page</a></p>
      <div className="smp-card">
        <div className="smp-head">Sample papers <small>owner only</small></div>
        <div className="smp-body">
          <p className="smp-q">Which grade?</p>
          <div className="smp-chips">
            {grades.map((g) => <button key={g} className={`smp-chip${g === grade ? " on" : ""}`} onClick={() => setGrade(g)}>{g}</button>)}
          </div>
          <ul className="smp-list">
            {shown.map((c) => <li key={keyOf(c)}><span>{c.area}</span>{right(c)}</li>)}
          </ul>
          {failed && <p className="error">Problem: {failed}</p>}
          <p><button className="btn" disabled={checking || !ready} onClick={checkAll}>{checking ? "Checking…" : "Check all papers"}</button>{" "}
            {Object.keys(checks).length > 0 && !checking && <span className="muted">{Object.values(checks).filter((k) => k.why && !k.why.length).length} of {Object.keys(checks).length} ready papers pass the checks. {list.filter((c) => checks[keyOf(c)]?.why?.length).map((c) => `${c.area} ${c.grade}`).join(", ")}</span>}</p>
          {(() => { const bad = shown.filter((c) => checks[keyOf(c)]?.why?.length); return bad.length ? <ul className="smp-why">{bad.flatMap((c) => checks[keyOf(c)].why.map((w) => <li key={c.area + w}>{c.area}: {w}</li>))}</ul> : null; })()}
          <p className="smp-tip">Tap <b>Make</b> on any subject. It takes about 2 minutes; keep this page open. When it says <b>✓ ready</b>, teachers see it free. One paper costs about 1–3 shillings (English and Kiswahili about 10–20). {ready} of {list.length} classes are ready. Indigenous languages are not here: make those on the main page, one for each language.</p>
        </div>
      </div>
      {open && (
        <div id="smp-paper" className="smp-paper">
          <div className="smp-paper-head"><b>{open.label}</b><button className="btn ghost" onClick={() => setOpen(null)}>Close</button></div>
          <PaperView header={sampleHead(open.config.learningArea, open.config.grade)} paper={open.paper} showScheme={false} />
        </div>
      )}
    </main>
  );
}
