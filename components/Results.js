"use client";
// Teacher view of online submissions, with item analysis (actual difficulty index per question).
import { Fragment, useEffect, useState } from "react";
import { api, downloadBlob } from "@/lib/client";
import { PART_LABELS, numbered } from "@/lib/paper";
import { gradeName } from "@/lib/grades";
import { levelFor, levelsFor } from "@/lib/rubric";

export default function Results({ id, ownerKey }) {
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
    const got = subs.reduce((t, s) => t + (s.marks?.[k]?.awarded || 0), 0);
    const max = subs.reduce((t, s) => t + (s.marks?.[k]?.max || 0), 0);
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
        <a className="link" href="/">← Back to generator</a>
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
        </div>
      </div>

      <div className="card">
        <h3>Learners</h3>
        {subs.length === 0 ? <p className="muted">No submissions yet. Share the test link with learners.</p> : (
          <table className="tbl">
            <thead><tr><th>#</th><th>Name</th><th>Adm</th><th>Score</th><th>%</th><th>Level</th></tr></thead>
            <tbody>
              {[...subs].sort((x, y) => y.score - x.score).map((s, i) => (
                <Fragment key={s.id}>
                  <tr onClick={() => setOpen(open === s.id ? null : s.id)} className="clickable">
                    <td>{i + 1}</td><td>{s.learner_name}</td><td>{s.adm_no}</td><td>{s.score}/{s.total}{pendingOf(s) > 0 && <span className="pending-tag">{pendingOf(s)} to mark</span>}</td><td>{Math.round((s.score / Math.max(1, s.total)) * 100)}%</td><td><LevelTag l={levelFor(s.score, s.total, h.grade)} /></td>
                  </tr>
                  {open === s.id && (
                    <tr><td colSpan={6}>
                      <div className="feedback">
                        {items.map((it) => {
                          const m = s.marks?.[it.key] || { awarded: 0, max: it.max };
                          const ans = s.answers?.[it.key];
                          return (
                            <div key={it.key} className={m.pending ? "wait" : m.awarded === m.max ? "good" : m.awarded ? "part" : "bad"}>
                              <b>{it.label}</b>{" "}
                              {it.key.includes(".") ? (
                                <select value={m.pending ? "" : m.awarded} disabled={saving === s.id + it.key} onChange={(e) => setMark(s, it.key, e.target.value)} onClick={(e) => e.stopPropagation()}>
                                  {m.pending && <option value="">mark…</option>}
                                  {Array.from({ length: m.max + 1 }, (_, v) => <option key={v} value={v}>{v}</option>)}
                                </select>
                              ) : m.awarded}
                              /{m.max}{ans ? ` · “${String(ans).slice(0, 160)}”` : ""}{m.feedback ? ` — ${m.feedback}` : ""}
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
          <h3>Item analysis</h3>
          <p className="muted">Open a learner to mark drawings or change any written-answer mark. Difficulty index p = share of marks learners earned. Below 0.30 is hard (re-teach); above 0.80 is easy.</p>
          <table className="tbl">
            <thead><tr><th>Item</th><th>Sub-strand</th><th>p</th><th></th></tr></thead>
            <tbody>
              {items.map((it) => {
                const p = pValue(it.key);
                return (
                  <tr key={it.key}>
                    <td>{it.label}</td><td>{it.sub}</td><td>{p === null ? "—" : p.toFixed(2)}</td>
                    <td><div className="bar"><span style={{ width: `${(p || 0) * 100}%`, background: p < 0.3 ? "#c2410c" : p > 0.8 ? "#15803d" : "#0f766e" }} /></div></td>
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

// Performance level, coloured by band (EE, ME, AE, BE).
function LevelTag({ l }) {
  return <span className={`lv lv-${l.code.slice(0, 2).toLowerCase()}`} title={`${l.name} · ${l.points} points`}>{l.code}</span>;
}
