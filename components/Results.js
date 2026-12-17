"use client";
// Teacher view of online submissions, with how each question went (share of marks learners got).
import { Fragment, useEffect, useState } from "react";
import { api, downloadBlob } from "@/lib/client";
import { PART_LABELS, numbered } from "@/lib/paper";
import { gradeName } from "@/lib/grades";
import { levelFor, levelsFor } from "@/lib/rubric";
import ScanScripts from "./ScanScripts";
import { BASE } from "@/lib/base";

export default function Results({ id, ownerKey, startScan }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(null);

  const [saving, setSaving] = useState("");
  async function setMark(sub, item, awarded) {
    setSaving(sub.id + item);
    try {
      const r = await api("/api/results", { method: "POST", body: { id, key: ownerKey, submissionId: sub.id, item, awarded } });
      setData((d) => ({ ...d, submissions: d.submissions.map((x) => (x.id === sub.id ? { ...x, marks: r.marks, score: r.score, total: r.total } : x)) }));
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving("");
    }
  }
  const pendingOf = (s) => Object.values(s.marks || {}).filter((m) => m.pending).length;
  const toAccept = (subs) => subs.reduce((n, s) => n + Object.values(s.marks || {}).filter((m) => m.pending && m.suggested !== undefined).length, 0);
  async function acceptAll() {
    if (!confirm("Accept the AI's first mark for every drawing you have not marked yet? You can still change any mark afterwards.")) return;
    setSaving("all");
    try { await api("/api/results", { method: "POST", body: { id, key: ownerKey, acceptAll: true } }); await load(); }
    catch (e) { alert(e.message); }
    finally { setSaving(""); }
  }

  const load = () => api(`/api/results?id=${encodeURIComponent(id)}&key=${encodeURIComponent(ownerKey || "")}`).then(setData).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <div className="take"><div className="card"><h2>Results unavailable</h2><p>{err}</p></div></div>;
  if (!data) return <div className="take"><p className="muted center">Loading results…</p></div>;

  const { assessment: a, submissions: subs } = data;
  const h = a.header || {};
  const items = [];
  numbered(a.paper).forEach((s) => s.questions.forEach((q) => {
    if (q.type === "mcq") items.push({ key: String(q.no), label: `Q${q.no}`, max: q.marks, sub: q.meta?.subStrand });
    else q.parts.forEach((p, i) => items.push({ key: `${q.no}.${i}`, label: `Q${q.no}(${PART_LABELS[i]})`, max: p.marks, sub: q.meta?.subStrand }));
  }));
  const pValue = (k) => {
    if (!subs.length) return null;
    // Drawings still waiting for the teacher are left out, so they do not look like wrong answers.
    const done = subs.filter((s) => s.marks?.[k] && !s.marks[k].pending && !s.marks[k].skip);
    const got = done.reduce((t, s) => t + (s.marks[k].awarded || 0), 0);
    const max = done.reduce((t, s) => t + (s.marks[k].max || 0), 0);
    return max ? got / max : null;
  };
  const mean = subs.length ? subs.reduce((t, s) => t + Number(s.score), 0) / subs.length : 0;
  const total = subs[0]?.total || items.reduce((t, i) => t + i.max, 0);

  function csv() {
    const head = ["Name", "Adm No", "Submitted", ...items.map((i) => `${i.label} (/${i.max})`), "Score", "Total", "%", "Level", "Points"];
    const rows = subs.map((s) => [s.learner_name, s.adm_no, new Date(s.created_at).toLocaleString(), ...items.map((i) => s.marks?.[i.key]?.awarded ?? 0), s.score, s.total, Math.round((s.score / Math.max(1, s.total)) * 100), levelFor(s.score, s.total, h.grade).code, levelFor(s.score, s.total, h.grade).points]);
    const text = [head, ...rows].map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    downloadBlob(new Blob([text], { type: "text/csv" }), `${h.learningArea || "Assessment"} ${h.grade ? gradeName(h.grade) : ""} results.csv`);
  }

  return (
    <div className="results">
      <div className="card">
        <a className="link" href={`${BASE}/`}>← Back to generator</a>
        <h2>{h.learningArea} {gradeName(h.grade)} — {h.examTitle}</h2>
        <div className="stats">
          <div><b>{subs.length}</b><span>learners</span></div>
          <div><b>{subs.length ? mean.toFixed(1) : "—"}</b><span>mean / {total}</span></div>
          <div><b>{subs.length ? Math.round((mean / Math.max(1, total)) * 100) + "%" : "—"}</b><span>mean %</span></div>
          <div><b>{subs.length ? levelFor(mean, total, h.grade).code : "—"}</b><span>mean level</span></div>
        </div>
        {subs.length > 0 && (
          <div className="level-counts">
            {levelsFor(h.grade).map((l) => {
              const n = subs.filter((s) => levelFor(s.score, s.total, h.grade).code === l.code).length;
              return <span key={l.code} className={`lv lv-${l.code.slice(0, 2).toLowerCase()}`}><b>{l.code}</b> {n}</span>;
            })}
          </div>
        )}
        <div className="tool-row">
          <button className="btn" onClick={load}>Refresh</button>
          <button className="btn" onClick={csv} disabled={!subs.length}>Download CSV</button>
          {toAccept(subs) > 0 && <button className="btn primary" onClick={acceptAll} disabled={saving === "all"}>{saving === "all" ? "Saving…" : `Accept the AI's drawing marks (${toAccept(subs)})`}</button>}
        </div>
        {process.env.NEXT_PUBLIC_SCAN === "1" && <div className="scan-slot"><ScanScripts id={id} ownerKey={ownerKey} open={startScan} onSaved={load} /></div>}
        {toAccept(subs) > 0 && <p className="muted small">The AI gave a first mark to each drawing. Open a learner to see the drawing and accept or change the mark, or accept them all. Drawings are kept for 60 days.</p>}
      </div>

      <div className="card">
        <h3>Learners</h3>
        {subs.length === 0 ? <p className="muted">{a.is_online ? "No submissions yet. Share the test link with learners, or mark printed scripts." : process.env.NEXT_PUBLIC_SCAN === "1" ? "No scripts marked yet. Tap \"Mark printed scripts\" above." : "No results yet."}</p> : (
          <table className="tbl">
            <thead><tr><th>#</th><th>Name</th><th>Adm</th><th>Score</th><th>%</th><th>Level</th></tr></thead>
            <tbody>
              {[...subs].sort((x, y) => y.score - x.score).map((s, i) => (
                <Fragment key={s.id}>
                  <tr onClick={() => setOpen(open === s.id ? null : s.id)} className="clickable">
                    <td>{i + 1}</td><td>{s.learner_name}{s.answers?._scan && <span className="muted small" title="Marked from a printed script"> 📷</span>}{s.answers?._try > 1 && <span className="pending-tag" title="This learner sent answers more than once">try {s.answers._try}</span>}</td><td>{s.adm_no}</td><td>{s.score}/{s.total}{pendingOf(s) > 0 && <span className="pending-tag">{pendingOf(s)} to mark</span>}</td><td>{Math.round((s.score / Math.max(1, s.total)) * 100)}%</td><td><LevelTag l={levelFor(s.score, s.total, h.grade)} /></td>
                  </tr>
                  {open === s.id && (
                    <tr><td colSpan={6}>
                      <div className="feedback">
                        {items.map((it) => {
                          const m = s.marks?.[it.key] || { awarded: 0, max: it.max };
                          const ans = s.answers?.[it.key];
                          return (
                            <div key={it.key} className={m.pending || m.skip ? "wait" : m.awarded === m.max ? "good" : m.awarded ? "part" : "bad"}>
                              <b>{it.label}</b>{" "}
                              {it.key.includes(".") ? (
                                <select value={m.pending ? "" : m.awarded} disabled={saving === s.id + it.key} onChange={(e) => setMark(s, it.key, e.target.value)} onClick={(e) => e.stopPropagation()}>
                                  {m.pending && <option value="">mark…</option>}
                                  {Array.from({ length: m.max + 1 }, (_, v) => <option key={v} value={v}>{v}</option>)}
                                </select>
                              ) : m.awarded}
                              /{m.max}{typeof ans === "string" && ans ? ` · “${ans.slice(0, 160)}”` : ""}{m.suggested === undefined && m.feedback ? ` — ${m.feedback}` : ""}
                              {m.pending && m.suggested !== undefined && (
                                <button className="btn small" disabled={saving === s.id + it.key} onClick={(e) => { e.stopPropagation(); setMark(s, it.key, m.suggested); }}>Accept {m.suggested}/{m.max}</button>
                              )}
                              {(m.suggested !== undefined || (ans && typeof ans === "object")) && <Drawing ans={ans} m={m} />}
                            </div>
                          );
                        })}
                      </div>
                    </td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {subs.length > 0 && (
        <div className="card">
          <h3>How each question went</h3>
          <p className="muted">The bar shows how much of the marks the learners got. Open a learner to mark drawings or change a mark.</p>
          <table className="tbl">
            <thead><tr><th>Question</th><th>Sub-strand</th><th>Learners got</th><th></th></tr></thead>
            <tbody>
              {items.map((it) => {
                const p = pValue(it.key);
                const w = howWent(p);
                return (
                  <tr key={it.key}>
                    <td>{it.label}</td><td>{it.sub}</td><td>{p === null ? "—" : <><b>{Math.round(p * 100)}%</b> <span className="went" style={{ color: w.color }}>{w.say}</span></>}</td>
                    <td><div className="bar"><span style={{ width: `${(p || 0) * 100}%`, background: w.color }} /></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// How a question went, in plain words, from the share of marks the learners got (0 to 1).
function howWent(p) {
  if (p === null) return { say: "", color: "#94a3b8" };
  if (p >= 0.8) return { say: "Most got it right", color: "#15803d" };
  if (p >= 0.5) return { say: "More than half got it right", color: "#0f766e" };
  if (p >= 0.3) return { say: "Less than half got it right", color: "#b45309" };
  return { say: "Few got it right: teach it again", color: "#c2410c" };
}

// Performance level, coloured by band (EE, ME, AE, BE).
function LevelTag({ l }) {
  return <span className={`lv lv-${l.code.slice(0, 2).toLowerCase()}`} title={`${l.name} · ${l.points} points`}>{l.code}</span>;
}

// A learner's drawing with the AI's first mark, for the teacher to check.
function Drawing({ ans, m }) {
  const a = ans && typeof ans === "object" ? ans : null;
  return (
    <div className="drawing-mark" onClick={(e) => e.stopPropagation()}>
      {a?.url ? <a href={a.url} target="_blank" rel="noreferrer"><img src={a.url} alt="Learner's drawing" /></a>
        : <span className="muted small">{a?.lost ? "The picture did not upload." : a?.image ? "The picture was deleted after 60 days." : "No picture."}</span>}
      {m.suggested !== undefined && (
        <div className="ai">
          <b>AI's first mark: {m.suggested}/{m.max}</b>{a?.how === "photo" ? " (photo of paper)" : a?.how === "draw" ? " (drawn on screen)" : ""}
          {m.feedback && <div>{m.feedback}</div>}
          {!m.pending && <div className="muted small">Checked by you.</div>}
        </div>
      )}
    </div>
  );
}
