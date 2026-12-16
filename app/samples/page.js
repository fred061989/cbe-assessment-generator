"use client";
// Owner only: make the free sample paper of every class, one at a time (app/api/samples/make).
// Fredrick, Dec 2026: "Make 10" to try a few first, "Make all", stop, open, try again and redo.
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { api } from "@/lib/client";
import { BASE } from "@/lib/base";

const PaperView = dynamic(() => import("@/components/PaperView"), { ssr: false });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const keyOf = (c) => `${c.area}|${c.grade}`;

export default function SamplesPage() {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [state, setState] = useState({}); // key -> { s: "waiting" | "making" | "done" | "failed", msg }
  const [running, setRunning] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState(null); // { label, config, paper }
  const stop = useRef(false);

  async function load() {
    try {
      const { classes } = await api("/api/samples/make");
      setList(classes);
    } catch (e) {
      setError(e.message || "Could not load the sample papers.");
    }
  }
  useEffect(() => { load(); }, []);

  const mark = (c, s, msg = "") => setState((x) => ({ ...x, [keyOf(c)]: { s, msg } }));
  const statusOf = (c) => state[keyOf(c)]?.s || (c.done ? "done" : "needed");

  async function makeOne(c, redo = false) {
    mark(c, "making");
    for (let tries = 0; tries < 4; tries++) {
      try {
        await api("/api/samples/make", { method: "POST", body: { area: c.area, grade: c.grade, redo } });
        setList((l) => l.map((x) => (keyOf(x) === keyOf(c) ? { ...x, done: true } : x)));
        mark(c, "done");
        return true;
      } catch (e) {
        if (e.data?.busy && tries < 3 && !stop.current) { mark(c, "making", "AI busy, waiting a minute…"); await sleep(60000); continue; }
        mark(c, "failed", e.message);
        return false;
      }
    }
    return false;
  }

  async function run(classes, redo = false) {
    stop.current = false;
    setRunning(true);
    for (const c of classes) mark(c, "waiting");
    for (const c of classes) {
      if (stop.current) { mark(c, c.done ? "done" : "needed"); continue; }
      await makeOne(c, redo);
    }
    setState((x) => Object.fromEntries(Object.entries(x).filter(([, v]) => v.s !== "needed")));
    setRunning(false);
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

  const done = list.filter((c) => c.done).length;
  const needed = list.filter((c) => !c.done);
  const shown = showAll ? list : [...list.filter((c) => statusOf(c) !== "done" || state[keyOf(c)]), ...list.filter((c) => c.done && !state[keyOf(c)])].slice(0, 12);
  const label = (c) => {
    const s = statusOf(c), msg = state[keyOf(c)]?.msg;
    if (s === "making") return <span className="smp-now">{msg || "making…"}</span>;
    if (s === "waiting") return <span className="smp-wait">waiting</span>;
    if (s === "failed") return <span className="smp-bad" title={msg}>✗ failed · <button className="linkbtn" disabled={running} onClick={() => run([c])}>try again</button></span>;
    if (s === "done") return <span className="smp-ok">✓ <button className="linkbtn" onClick={() => look(c)}>open</button> · <button className="linkbtn" disabled={running} onClick={() => { if (window.confirm(`Make a new sample for ${c.label}? The old one is replaced.`)) run([c], true); }}>redo</button></span>;
    return <span className="smp-wait">needed</span>;
  };
  const failedMsg = Object.values(state).find((v) => v.s === "failed")?.msg;

  return (
    <main className="smp">
      <p><a className="linkbtn" href={`${BASE}/`}>‹ Back to the main page</a></p>
      <div className="smp-card">
        <div className="smp-head">Sample papers <small>owner only</small></div>
        <div className="smp-body">
          <p className="smp-big">{done} of {list.length}{done === list.length ? " ✓" : ""}</p>
          {running && <div className="smp-bar"><i style={{ width: `${(100 * done) / list.length}%` }} /></div>}
          <p className="muted">
            {running ? "Making one paper at a time. Keep this page open."
              : done === list.length ? "Every class has a free sample paper. Teachers see it from \"Sample paper ›\" in step 3."
              : `classes have a sample paper. ${needed.length} still need one.`}
          </p>
          {!running && needed.length > 0 && (
            <>
              <button className="btn primary smp-go" onClick={() => run(needed.slice(0, 10))}>Make {Math.min(10, needed.length)} sample{needed.length === 1 ? "" : "s"}</button>
              {needed.length > 10 && <button className="btn smp-soft" onClick={() => run(needed)}>Make all {needed.length}</button>}
            </>
          )}
          {running && <button className="btn smp-soft" onClick={() => { stop.current = true; setState((x) => ({ ...x })); }} disabled={stop.current}>{stop.current ? "Stopping after this paper…" : "Stop after this paper"}</button>}
          {failedMsg && !running && <p className="error">Last problem: {failedMsg}</p>}
          <ul className="smp-list">
            {shown.map((c) => <li key={keyOf(c)}><span>{c.label}</span>{label(c)}</li>)}
          </ul>
          {list.length > 12 && <button className="linkbtn" onClick={() => setShowAll(!showAll)}>{showAll ? "Show fewer" : `Show all ${list.length} classes`}</button>}
          <p className="smp-tip">Rough cost: 1–3 shillings a paper. English and Kiswahili: about 10–20 shillings. Indigenous languages are not on this list: make those by hand on the main page, one for each language.</p>
        </div>
      </div>
      {open && (
        <div id="smp-paper" className="smp-paper">
          <div className="smp-paper-head"><b>{open.label}</b><button className="btn ghost" onClick={() => setOpen(null)}>Close</button></div>
          <PaperView header={{ examTitle: "Sample paper", learningArea: open.config.learningArea, grade: open.config.grade, time: "", showName: false, showAdm: false, showClass: false, showDate: false, showRubric: false }} paper={open.paper} showScheme={false} />
        </div>
      )}
    </main>
  );
}
