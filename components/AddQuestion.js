"use client";
// Adding a question to a paper the teacher builds (the hub): from the question bank, written by the AI one
// question at a time, or the teacher's own. The teacher reads every question before it goes in.
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { strandsFor } from "@/lib/strands";
import { LETTERS, powerRuns } from "@/lib/paper";
import { poemsOf } from "@/lib/poem";

const TABS = [["bank", "Question bank"], ["ai", "Ask AI"], ["mine", "Write my own"]];
const Pw = ({ t }) => powerRuns(String(t ?? "")).map((r, i) => (r.sup ? <sup key={i}>{r.text}</sup> : <span key={i}>{r.text}</span>));

// A question as the teacher sees it before adding it: the question, the choices or parts, and the answer.
export function QuestionCard({ q, no }) {
  return (
    <div className="aq-q">
      {q.stem && <p className="pre"><b>{no ? `${no}. ` : ""}</b><Pw t={q.stem} /></p>}
      {q.type === "mcq" ? <>
        <ol className="aq-opts" type="A">{(q.options || []).map((o, i) => <li key={i}><Pw t={o} /></li>)}</ol>
        <p className="aq-ans">Answer: <b>{q.answer}</b>{q.explanation ? <> — <Pw t={q.explanation} /></> : null}</p>
      </> : (q.parts || []).map((p, i) => (
        <div key={i} className="aq-part">
          <p className="pre">{q.parts.length > 1 ? `(${"abcdefghij"[i]}) ` : ""}<Pw t={p.text} /> <span className="aq-mk">({p.marks} mark{p.marks === 1 ? "" : "s"})</span></p>
          {p.answer && <p className="aq-ans">Answer: <Pw t={p.answer} /></p>}
        </div>
      ))}
    </div>
  );
}

export default function AddQuestion({ config, paper, start = "bank", onAdd, onBlank, onClose }) {
  const [tab, setTab] = useState(start);
  const subs = useMemo(() => strandsFor(config.learningArea, config.grade).flatMap((s) => s.subStrands.map((sub) => ({ strand: s.strand, sub }))), [config.learningArea, config.grade]);
  const [sub, setSub] = useState("");
  const [type, setType] = useState("mcq");
  const picked = subs.find((x) => x.sub === sub);
  const inPaper = new Set((paper?.sections || []).flatMap((s) => s.questions.map((q) => q.meta?.bankId).filter(Boolean)));
  const [msg, setMsg] = useState("");

  // ---- Question bank ----
  const [bank, setBank] = useState({ items: [], more: false, page: 0, busy: false, error: "" });
  useEffect(() => {
    if (tab !== "bank") return;
    let stop = false;
    setBank({ items: [], more: false, page: 0, busy: true, error: "" });
    const q = new URLSearchParams({ area: config.learningArea, grade: String(config.grade), lang: config.language || "", sub, kind: type, page: "0" });
    api(`/api/bank?${q}`).then((r) => { if (!stop) setBank({ items: r.items || [], more: !!r.more, page: 0, busy: false, error: "" }); })
      .catch((e) => { if (!stop) setBank({ items: [], more: false, page: 0, busy: false, error: e.message }); });
    return () => { stop = true; };
  }, [tab, sub, type, config.learningArea, config.grade, config.language]);
  async function moreBank() {
    const page = bank.page + 1;
    setBank((b) => ({ ...b, busy: true }));
    const q = new URLSearchParams({ area: config.learningArea, grade: String(config.grade), lang: config.language || "", sub, kind: type, page: String(page) });
    try {
      const r = await api(`/api/bank?${q}`);
      setBank((b) => ({ items: [...b.items, ...(r.items || [])], more: !!r.more, page, busy: false, error: "" }));
    } catch (e) { setBank((b) => ({ ...b, busy: false, error: e.message })); }
  }
  function addBank(item) {
    const qs = item.unit.questions.map((q) => ({ ...q, meta: { ...(q.meta || {}), bankId: item.id, from: "bank" } }));
    onAdd(qs, item.unit.passage);
    setMsg(item.n > 1 ? `Added the story and its ${item.n} questions.` : "Added to your paper.");
  }

  // A bank question that is wrong, or copied from a book or a national paper, can be reported: after two
  // reports it leaves the bank, and Fredrick sees it in question_reports.
  const [reported, setReported] = useState(new Set());
  async function reportBank(it) {
    if (!window.confirm("Report this question? Use this if its answer is wrong, or it is copied from a book or a national paper.")) return;
    try {
      await api("/api/report", { method: "POST", body: { config, question: it.unit.questions[0], reason: "Bank: wrong or copied", bankId: it.id } });
      setReported((r) => new Set([...r, it.id]));
      setMsg("Thank you. We will look at this question.");
    } catch (e) { setMsg(e.message); }
  }

  // ---- Ask AI: one question at a time ----
  const [marks, setMarks] = useState(1);
  useEffect(() => { setMarks(type === "mcq" ? 1 : 4); }, [type]);
  const [ai, setAi] = useState({ q: null, busy: false, error: "" });
  async function askAi() {
    if (!picked) return setAi({ q: null, busy: false, error: "Pick a sub-strand first." });
    setAi({ q: null, busy: true, error: "" });
    try {
      const others = (paper?.sections || []).flatMap((s) => s.questions).map((q) => String(q.stem || q.parts?.[0]?.text || "").replace(/\s+/g, " ").trim().slice(0, 160)).filter(Boolean).slice(0, 40);
      const poem = poemsOf(paper)[0];
      const { question } = await api("/api/generate", { method: "POST", body: {
        config: { ...config, kind: "strands", source: "curriculum", topics: [{ grade: config.grade, strand: picked.strand, subStrand: picked.sub }] },
        regenerate: { type, marks: Number(marks) || 1, stem: "", meta: { strand: picked.strand, subStrand: picked.sub } },
        others, ...(poem ? { poemNo: poem.no } : {}),
      } });
      setAi({ q: question, busy: false, error: "" });
    } catch (e) { setAi({ q: null, busy: false, error: e.message }); }
  }
  function addAi() {
    onAdd([{ ...ai.q, meta: { ...(ai.q.meta || {}), from: "ai" } }]);
    setAi({ q: null, busy: false, error: "" });
    setMsg("Added to your paper. Ask for another, or close.");
  }

  const subPicker = (
    <label className="aq-field">Sub-strand
      <select value={sub} onChange={(e) => setSub(e.target.value)}>
        <option value="">{tab === "bank" ? "All sub-strands" : "Pick a sub-strand"}</option>
        {strandsFor(config.learningArea, config.grade).map((s) => (
          <optgroup key={s.strand} label={s.strand}>{s.subStrands.map((x) => <option key={x} value={x}>{x}</option>)}</optgroup>
        ))}
      </select>
    </label>
  );
  const typePicker = (
    <div className="seg aq-type">
      <button className={type === "mcq" ? "on" : ""} onClick={() => setType("mcq")}>Multiple choice</button>
      <button className={type === "structured" ? "on" : ""} onClick={() => setType("structured")}>Written</button>
    </div>
  );

  return (
    <div className="set-shade" onClick={onClose}>
      <div className="set-panel aq" role="dialog" aria-modal="true" aria-label="Add a question" onClick={(e) => e.stopPropagation()}>
        <div className="set-head"><b>Add a question</b><button className="btn primary" onClick={onClose}>Done</button></div>
        <div className="seg set-tabs">{TABS.map(([id, label]) => <button key={id} className={tab === id ? "on" : ""} onClick={() => { setTab(id); setMsg(""); }}>{label}</button>)}</div>
        <div className="set-body">
          {msg && <p className="aq-msg">✓ {msg}</p>}
          {tab === "bank" && <>
            <p className="muted">Checked questions from earlier papers, with their answers. Read each one before you add it.</p>
            {subPicker}{typePicker}
            {bank.error && <p className="error">{bank.error}</p>}
            {!bank.busy && !bank.error && !bank.items.length && <p className="aq-empty">No questions in the bank for this yet. Tap "Ask AI" to get one written for you.</p>}
            {bank.items.map((it) => (
              <div key={it.id} className="aq-card">
                {it.unit.passage?.text && <details className="aq-passage"><summary>{it.unit.passage.kind === "poem" ? "Poem" : "Story"} and {it.n} questions</summary><p className="pre">{it.unit.passage.text}</p></details>}
                {it.unit.questions.map((q, i) => <QuestionCard key={i} q={q} no={it.n > 1 ? i + 1 : 0} />)}
                <div className="aq-foot"><small>{it.subStrand}{it.marks ? ` · ${it.marks} mark${it.marks === 1 ? "" : "s"} each` : ""}</small>
                  <button className="linkbtn aq-report" onClick={() => reportBank(it)} disabled={reported.has(it.id)}>{reported.has(it.id) ? "Reported" : "Report"}</button>
                  {inPaper.has(it.id) ? <span className="aq-added">✓ In your paper</span> : <button className="btn sm primary" onClick={() => addBank(it)}>+ Add</button>}</div>
              </div>
            ))}
            {bank.busy && <p className="muted"><span className="spin" /> Looking…</p>}
            {bank.more && !bank.busy && <button className="btn" onClick={moreBank}>Show more</button>}
          </>}
          {tab === "ai" && <>
            <p className="muted">The AI writes one question on the sub-strand you pick. Read it, then add it or ask for another.</p>
            {subPicker}{typePicker}
            <label className="aq-field aq-marks">Marks <input type="number" min={1} max={type === "mcq" ? 5 : 20} value={marks} onChange={(e) => setMarks(e.target.value)} /></label>
            <button className="btn primary" onClick={askAi} disabled={ai.busy}>{ai.busy ? <><span className="spin" /> Writing a question…</> : ai.q ? "↻ Write another" : "Write a question"}</button>
            {ai.error && <p className="error">{ai.error}</p>}
            {ai.q && <div className="aq-card"><QuestionCard q={ai.q} />
              <div className="aq-foot"><small>{picked?.sub}</small><button className="btn sm primary" onClick={addAi}>+ Add to paper</button></div></div>}
          </>}
          {tab === "mine" && <>
            <p className="muted">Type your own question and its answer. It goes into your paper ready to fill in.</p>
            {subPicker}{typePicker}
            <button className="btn primary" onClick={() => onBlank(type, picked)}>Start writing</button>
          </>}
        </div>
      </div>
    </div>
  );
}

// A blank question of the teacher's own, ready to fill in with Edit.
export function blankQuestion(type, picked) {
  const meta = { from: "mine", ...(picked ? { strand: picked.strand, subStrand: picked.sub } : {}) };
  return type === "mcq"
    ? { type: "mcq", stem: "", options: ["", "", "", ""], answer: LETTERS[0], explanation: "", marks: 1, meta }
    : { type: "structured", stem: "", parts: [{ text: "", marks: 2, answer: "" }], marks: 2, meta };
}
