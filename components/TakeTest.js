"use client";
// Learner view: answer the test online; marked automatically on submit.
import { useEffect, useRef, useState } from "react";
import { api, formatMinutes } from "@/lib/client";
import { LETTERS, PART_LABELS, marksLabel, numbered, totalMarks } from "@/lib/paper";
import PassageLead from "./PassageLead";
import { isDrawing } from "@/lib/figures";
import Figure from "./Figure";
import { gradeName } from "@/lib/grades";
import { levelFor } from "@/lib/rubric";

export default function TakeTest({ id }) {
  const [a, setA] = useState(null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const [adm, setAdm] = useState("");
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState({});
  const [left, setLeft] = useState(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const submitted = useRef(false);
  const store = `cbe_take_${id}`;

  useEffect(() => {
    api(`/api/papers?id=${encodeURIComponent(id)}`).then((r) => setA(r.assessment)).catch((e) => setErr(e.message));
    try {
      const s = JSON.parse(localStorage.getItem(store) || "null");
      if (s) { setName(s.name); setAdm(s.adm); setAnswers(s.answers || {}); if (s.endsAt) { setStarted(true); setLeft(Math.max(0, Math.round((s.endsAt - Date.now()) / 1000))); } if (s.result) setResult(s.result); }
    } catch {}
  }, [id, store]);

  useEffect(() => {
    if (!started || left === null || result) return;
    if (left <= 0) { submit(true); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (patch) => {
    try { const s = JSON.parse(localStorage.getItem(store) || "{}"); localStorage.setItem(store, JSON.stringify({ ...s, ...patch })); } catch {}
  };
  const setAnswer = (k, v) => { const next = { ...answers, [k]: v }; setAnswers(next); persist({ answers: next }); };

  function start() {
    const minutes = Number(a.header?.minutes) || 60;
    const endsAt = Date.now() + minutes * 60 * 1000;
    persist({ name, adm, endsAt, answers });
    setStarted(true);
    setLeft(minutes * 60);
  }

  async function submit(auto) {
    if (submitted.current) return;
    if (!auto && !confirm("Submit your answers now? You cannot change them afterwards.")) return;
    submitted.current = true;
    setSending(true);
    try {
      const r = await api("/api/submit", { method: "POST", body: { id, learnerName: name, admNo: adm, answers } });
      setResult(r);
      persist({ result: r });
    } catch (e) {
      submitted.current = false;
      alert(e.message);
    } finally {
      setSending(false);
    }
  }

  if (err) return <div className="take"><div className="card"><h2>Test unavailable</h2><p>{err}</p></div></div>;
  if (!a) return <div className="take"><p className="muted center">Loading test…</p></div>;
  const h = a.header || {};
  const sections = numbered(a.paper);

  if (result) {
    return (
      <div className="take">
        <div className="card center">
          <h2>Submitted ✔</h2>
          <p>Well done, {name}.</p>
          {"score" in result ? (
            <>
              <div className="score">{result.score} / {result.total}</div>
              <p className="muted">{Math.round((result.score / Math.max(1, result.total)) * 100)}% · {(() => { const l = levelFor(result.score, result.total, h.grade); return `${l.code}: ${l.name}`; })()}</p>
              {result.pending > 0 && <p className="notice">{result.pending} more marks for drawings will be added by your teacher.</p>}
              <div className="feedback">
                {Object.entries(result.marks).map(([k, m]) => (
                  <div key={k} className={m.pending ? "wait" : m.awarded === m.max ? "good" : m.awarded ? "part" : "bad"}>
                    <b>Q{k.includes(".") ? `${k.split(".")[0]}(${PART_LABELS[Number(k.split(".")[1])]})` : k}</b> {m.pending ? `—/${m.max}` : `${m.awarded}/${m.max}`}{m.feedback ? ` — ${m.feedback}` : ""}
                  </div>
                ))}
              </div>
            </>
          ) : <p>Your teacher will share your results.</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="take">
      <div className="paper">
        <div className="paper-head">
          <div className="ph-school">{(h.school || "").toUpperCase()}</div>
          <div className="ph-title">{[h.examTitle, h.term, h.year].filter(Boolean).join(" ").toUpperCase()}</div>
          <div className="ph-title">{(h.learningArea || "").toUpperCase()} — {gradeName(h.grade).toUpperCase()}</div>
          <div className="ph-row"><span><b>Time:</b> {formatMinutes(h.minutes)}</span><span><b>Total marks:</b> {totalMarks(a.paper)}</span></div>
        </div>

        {!started ? (
          <div className="start">
            <label className="flabel">Your full name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
            {h.showAdm !== false && <label className="flabel">Admission number<input value={adm} onChange={(e) => setAdm(e.target.value)} /></label>}
            <p className="muted">The timer starts when you press Start. Your answers are submitted automatically when time runs out.</p>
            <button className="btn primary big" disabled={!name.trim()} onClick={start}>Start test</button>
          </div>
        ) : (
          <>
            <div className={`timer ${left < 300 ? "low" : ""}`}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left</div>
            {sections.map((s, si) => (
              <section key={si} className="p-section">
                {s.name && <h3>{s.name}{s.title ? ` — ${s.title.toUpperCase()}` : ""} <small>({s.total} marks)</small></h3>}
                {s.instructions && <p className="p-sinstr">{s.instructions}</p>}
                {s.questions.map((q) => (
                  <div key={q.no} className="q">
                    <PassageLead lead={q.lead} />
                    <div className="q-stem"><b>{q.no}.</b> <span className="pre">{q.stem}</span> {q.type === "mcq" && <span className="mk">{marksLabel(q.marks)}</span>}</div>
                    <Figure fig={q.figure} maxWidth={360} />
                    {q.type === "mcq" ? (
                      <div className="radio-opts">
                        {q.options.map((o, i) => (
                          <label key={i} className={answers[q.no] === LETTERS[i] ? "on" : ""}>
                            <input type="radio" name={`q${q.no}`} checked={answers[q.no] === LETTERS[i]} onChange={() => setAnswer(q.no, LETTERS[i])} />
                            <b>{LETTERS[i]}.</b> {o}
                          </label>
                        ))}
                      </div>
                    ) : (
                      q.parts.map((p, i) => (
                        <div key={i} className="part">
                          <div className="part-row"><span>({PART_LABELS[i]}) {p.text}</span><span className="mk">{marksLabel(p.marks)}</span></div>
                          {isDrawing(p.answerSpace) ? (
                            <div className="draw-note">✏️ Do this drawing on paper and hand it to your teacher. Your teacher will mark it.</div>
                          ) : (
                            <textarea rows={Math.min(8, Math.max(2, p.marks))} placeholder={p.answerSpace?.type === "work" ? "Show your working and your answer" : ""} value={answers[`${q.no}.${i}`] || ""} onChange={(e) => setAnswer(`${q.no}.${i}`, e.target.value)} />
                          )}
                        </div>
                      ))
                    )}
                  </div>
                ))}
              </section>
            ))}
            <button className="btn primary big" onClick={() => submit(false)} disabled={sending}>{sending ? "Marking…" : "Submit answers"}</button>
          </>
        )}
      </div>
    </div>
  );
}
