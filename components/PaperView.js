"use client";
import { CONTACT } from "@/lib/contact";
// A4-style preview of the paper, with an edit mode for every question.
import { useRef, useState } from "react";
import { LETTERS, PART_LABELS, removeQuestion, moveQuestion, answerLines, partLabel, noSpace, isTable, wordBox, optionLayout, defaultInstructions, mcqWorkingSpace, twoColumnMcq, nationalCover, isWorking, workingLines, marksLabel, numbered, totalMarks, paperWords, sectionHead, powerRuns } from "@/lib/paper";
import { ANSWER_SPACES, FIGURE_TYPES, isDrawing, renderFigure } from "@/lib/figures";
import { pictureKey } from "@/lib/pictures";
import PictureControls from "./PictureControls";
import PassageLead from "./PassageLead";
import Figure, { AnswerSpace } from "./Figure";
import { gradeName } from "@/lib/grades";
import { levelKey } from "@/lib/rubric";
import { CHANGE_CHOICES, REPORT_REASONS } from "@/lib/reports";

// Where a question came from, shown in Edit on a paper the teacher builds.
const FROM = { bank: "From the bank", ai: "Written by AI", mine: "My own" };

export default function PaperView({ header: h, paper, editing, showScheme, onChange, onRegenerate, busyKey, onUpload, onReport, changesLeft, undoKey, onUndo, onShare }) {
  const sections = numbered(paper);
  const total = totalMarks(paper);
  const [askKey, setAskKey] = useState(""); // the question whose "Change it" box is open in Edit

  const update = (si, qi, patch) => {
    const next = structuredClone(paper);
    Object.assign(next.sections[si].questions[qi], patch);
    if (next.sections[si].questions[qi].type === "structured") {
      const q = next.sections[si].questions[qi];
      q.marks = q.parts.reduce((t, p) => t + (Number(p.marks) || 0), 0);
    }
    onChange(next);
  };
  const setPassage = (si, id, text) => {
    const next = structuredClone(paper);
    next.sections[si].passages[id].text = text;
    onChange(next);
  };
  const remove = (si, qi) => {
    const next = structuredClone(paper);
    removeQuestion(next.sections[si], qi);
    onChange(next);
  };
  const move = (si, qi, dir) => {
    const next = structuredClone(paper);
    if (moveQuestion(next.sections[si], qi, dir)) onChange(next);
  };
  const add = (si, type) => {
    const next = structuredClone(paper);
    const marks = next.sections[si].questions[0]?.marks || (type === "mcq" ? 1 : 10);
    next.sections[si].questions.push(
      type === "mcq"
        ? { type, stem: "New question", options: ["", "", "", ""], answer: "A", explanation: "", marks, meta: { from: "mine" } }
        : { type, stem: "", parts: [{ text: "New part", marks, answer: "" }], marks, meta: { from: "mine" } }
    );
    onChange(next);
  };

  const w = paperWords(h);
  return (
    <div className="paper" id="paper">
      {h.national ? <NationalHead h={h} paper={paper} /> : <div className="paper-head">
        <div className="ph-school">{(h.school || "SCHOOL NAME").toUpperCase()}</div>
        <div className="ph-title">{[h.examTitle, [h.term, h.year].filter(Boolean).join(" ")].filter(Boolean).join(" — ").toUpperCase()}</div>
        <div className="ph-title">{(h.learningArea || "").toUpperCase()} — {w.grade(h.grade).toUpperCase()}</div>
        <div className="ph-row"><span><b>{w.time}</b> {h.time}</span><span><b>{w.totalMarks}</b> {total}</span></div>
        <div className="ph-box">
          {h.showName !== false && <div><b>{w.name}</b> <span className="blank wide" /></div>}
          <div className="ph-inline">
            {h.showAdm !== false && <span><b>{w.adm}</b> <span className="blank" /></span>}
            {h.showClass !== false && <span><b>{w.cls}</b> <span className="blank" /></span>}
            {h.showDate && <span><b>{w.date}</b> <span className="blank" /></span>}
          </div>
        </div>
        <div className="ph-instr">
          <b>{w.instr}</b>
          <ol>{defaultInstructions(h, paper).map((t, i) => <li key={i}>{t}</li>)}</ol>
        </div>
        <ExaminerTable sections={sections} total={total} grade={h.grade} levels={h.showRubric !== false} w={w} />
      </div>}

      {sections.map((s, si) => (
        <section key={si} className={`p-section ${twoColumnMcq(h) && !mcqWorkingSpace(h) && !editing && s.questions.length && s.questions.every((q) => q.type === "mcq" && !q.passageId) ? "two-col" : ""}`}>
          {s.name && <h3>{sectionHead(s, h)}</h3>}
          {s.instructions && <p className="p-sinstr">{w.sectionText(s.instructions)}</p>}
          {s.questions.map((q, qi) => {
            const key = `${si}-${qi}`;
            return (
              <div key={key} className={`q ${editing ? "q-edit" : ""}`}>
                {q.or && qi > 0 && <div className="q-or">{w.or}</div>}
                <PassageLead lead={q.lead} editing={editing} value={paper.sections[si].passages?.[q.passageId]?.text || ""} onChange={(t) => setPassage(si, q.passageId, t)} />
                {editing ? (
                  <EditQuestion q={q} onPatch={(patch) => update(si, qi, patch)} onUpload={onUpload} />
                ) : q.type === "mcq" ? (
                  <div className={mcqWorkingSpace(h) ? "q-work" : undefined}><div>
                    {optionLayout(q) === "normal" && <div className="q-stem"><b>{q.no}.</b> <span className="pre"><Pw t={q.stem} /></span></div>}
                    <Figure fig={q.figure} color={h.colorPictures !== false} />
                    {showScheme && pictureKey(q.figure) && <div className="scheme">Picture key: {pictureKey(q.figure)}</div>}
                    {optionLayout(q) !== "normal" && <b className="q-no-inline">{q.no}.</b>}
                    <ol className={`opts${optionLayout(q) !== "normal" ? ` opts-${optionLayout(q)}` : ""}`} type="A">
                      {q.options.map((o, i) => (
                        <li key={i} className={showScheme && q.answer === LETTERS[i] ? "correct" : ""}><Pw t={o} /></li>
                      ))}
                    </ol>
                    {showScheme && (
                      <div className="scheme">✔ <b>{q.answer}</b> — <Pw t={q.explanation} /></div>
                    )}
                  </div>{mcqWorkingSpace(h) && <div className="work-box">Working Space</div>}</div>
                ) : (
                  <>
                    <div className="q-stem"><b>{q.no}.</b> <span className="pre"><Pw t={wordBox(q.stem).text} /></span></div>
                    {wordBox(q.stem).words && <div className="word-box">{wordBox(q.stem).words.map((w, i) => <span key={i}>{w}</span>)}</div>}
                    <Figure fig={q.figure} color={h.colorPictures !== false} />
                    {showScheme && pictureKey(q.figure) && <div className="scheme">Picture key: {pictureKey(q.figure)}</div>}
                    {q.parts.map((p, i) => (
                      <div key={i} className="part">
                        <div className="part-row"><span className="pre">{partLabel(q, i)} <Pw t={p.text} /></span><span className="mk">{marksLabel(p.marks, h)}</span></div>
                        {showScheme ? (
                          <div className="scheme">✔ <Pw t={p.answer} />{p.answerFigure && <Figure fig={p.answerFigure} maxWidth={320} color={h.colorPictures !== false} />}</div>
                        ) : noSpace(p.answerSpace) ? null : isTable(p.answerSpace) ? (
                          <table className="obs-table"><thead><tr>{p.answerSpace.columns.map((c, k) => <th key={k}>{c}</th>)}</tr></thead>
                            <tbody>{p.answerSpace.rows.map((r, k) => <tr key={k}><td>{r}</td>{p.answerSpace.columns.slice(1).map((_, j) => <td key={j} />)}</tr>)}</tbody></table>
                        ) : isDrawing(p.answerSpace) ? (
                          <AnswerSpace space={p.answerSpace} />
                        ) : isWorking(p.answerSpace) ? (
                          <div className="work-space" style={{ height: workingLines(p.marks) * 22 }} />
                        ) : (
                          <div className="lines" style={{ height: answerLines(p.marks, p.answerSpace) * 22 }} />
                        )}
                      </div>
                    ))}
                  </>
                )}
                <CheckNote check={q.check} open={editing || showScheme} />
                {undoKey === key && (editing || showScheme) && (
                  <div className="check-note fixed">Changed as you asked. <button className="link-btn" onClick={onUndo}>Undo</button></div>
                )}
                {onReport && (editing || showScheme) && (
                  <AskBox key={`ask-${key}-${editing ? "e" : "s"}`} editing={editing} opened={askKey === key} onClose={() => setAskKey("")} busy={busyKey === key} changesLeft={changesLeft}
                    onChangeIt={(ask) => onRegenerate(si, qi, ask)} onReport={(r) => onReport(si, qi, r)} />
                )}
                {(editing || showScheme) && (q.meta?.subStrand || (editing && FROM[q.meta?.from])) && (
                  <div className="tags">
                    {editing && FROM[q.meta?.from] && <span className={`from from-${q.meta.from}`}>{FROM[q.meta.from]}</span>}
                    {[q.meta.subStrand, q.meta.bloom, q.meta.competency, q.meta.difficulty].filter(Boolean).map((t) => <span key={t}>{t}</span>)}
                  </div>
                )}
                {(editing || showScheme) && q.meta?.outcome && <p className="outcome-line">Learning outcome: the learner should be able to {q.meta.outcome}.</p>}
                {editing && (
                  <div className="q-tools">
                    <button className="btn sm" onClick={() => onRegenerate(si, qi)} disabled={busyKey === key}>{busyKey === key ? "Rewriting…" : "↻ New question"}</button>
                    {onReport && <button className="btn sm primary" onClick={() => setAskKey(askKey === key ? "" : key)} disabled={busyKey === key}>✎ Change it</button>}
                    <button className="btn sm ghost" onClick={() => move(si, qi, -1)} aria-label="Move up">↑</button>
                    <button className="btn sm ghost" onClick={() => move(si, qi, 1)} aria-label="Move down">↓</button>
                    <button className="btn sm danger" onClick={() => remove(si, qi)}>Delete</button>
                    {onShare && q.meta?.from === "mine" && (q.meta.shared
                      ? <span className="shared-tag">✓ Shared with other teachers</span>
                      : <button className="btn sm share-q" onClick={() => onShare(si, qi)}>⭐ Share and earn points</button>)}
                    {q.type !== "mcq" && qi > 0 && s.questions[qi - 1].type !== "mcq" && !s.questions[qi - 1].or && (
                      <label className="check small"><input type="checkbox" checked={Boolean(q.or)} onChange={(e) => update(si, qi, { or: e.target.checked })} /> Learners answer this OR question {s.questions[qi - 1].no}</label>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {editing && (
            <button className="btn sm ghost add-q" onClick={() => add(si, s.questions[0]?.type || (s.name === "SECTION B" ? "structured" : "mcq"))}>+ Add question</button>
          )}
        </section>
      ))}
    </div>
  );
}

// "Change it" (in Edit) and "Report a mistake" (with the marking scheme). Teacher's screen only, never printed.
// In Edit the box opens from the "Change it" button; with the scheme, from the "Report a mistake" link.
function AskBox({ editing, opened, onClose, busy, changesLeft, onChangeIt, onReport }) {
  const [own, setOwn] = useState(""); // with the scheme: "", "report", "sent" or "change"
  const mode = editing ? (opened ? "change" : "") : own;
  const setMode = (m) => { if (editing) { if (!m) onClose(); } else setOwn(m); };
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const none = changesLeft !== undefined && changesLeft <= 0;
  const open = (m) => { setMode(m); setReason(""); setNote(""); };
  const change = async () => {
    if (!reason && !note.trim()) return;
    const ask = { reason, note: note.trim() };
    setMode(""); setReason(""); setNote("");
    await onChangeIt(ask);
  };
  const send = async () => {
    if (!reason) return;
    setSending(true);
    const ok = await onReport({ reason, note: note.trim() });
    setSending(false);
    if (ok) setMode("sent");
  };
  const choices = mode === "change" ? CHANGE_CHOICES : REPORT_REASONS;
  return (
    <div className="ask">
      {!editing && !mode && <button className="link-btn muted" onClick={() => open("report")}>⚑ Report a mistake</button>}
      {(mode === "change" || mode === "report") && (
        <div className="ask-box">
          <b>{mode === "change" ? "How should this question change?" : "What is wrong with this question?"}</b>
          <div className="chips">
            {choices.map((c) => <button key={c} type="button" className={`chip ${reason === c ? "on" : ""}`} onClick={() => setReason(reason === c ? "" : c)}>{c}</button>)}
          </div>
          <textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={mode === "change" ? "Or say it in your own words, for example: use a farming story." : "Tell us more (you can leave this empty)"} />
          <div className="q-tools">
            {mode === "change"
              ? <button className="btn sm primary" onClick={change} disabled={busy || none || (!reason && !note.trim())}>Change it</button>
              : <button className="btn sm primary" onClick={send} disabled={sending || !reason}>{sending ? "Sending…" : "Send"}</button>}
            <button className="btn sm ghost" onClick={() => setMode("")}>Cancel</button>
          </div>
          {mode === "change" && <p className="muted">{none ? "You have used all the changes for this paper." : `Same grade and topic.${changesLeft !== undefined ? ` ${changesLeft} change${changesLeft === 1 ? "" : "s"} left on this paper.` : ""}`}</p>}
        </div>
      )}
      {mode === "sent" && (
        <div className="check-note fixed">Thank you. We will look at it and use it to make better papers.{" "}
          {!none && <button className="link-btn" onClick={() => open("change")}>✎ Change this question</button>}
        </div>
      )}
    </div>
  );
}

// Powers such as 2^5 shown raised (lib/paper.js powerRuns).
const Pw = ({ t }) => powerRuns(t).map((r, i) => (r.sup ? <sup key={i}>{r.text}</sup> : r.text));

// What the checker did to a question. Shown on the teacher's screen only, never printed or sent to learners.
// A question to look at shows always; what was fixed shows with the marking scheme or in Edit.
function CheckNote({ check, open }) {
  if (check?.unchecked && !check.notes?.length) return <div className="check-note flag"><b>Not checked.</b> The checker was busy and did not reach this question. Please read it closely.</div>;
  if (!check?.notes?.length) return null;
  const flag = check.status === "flag";
  if (!flag && !open) return null;
  return (
    <div className={`check-note ${flag ? "flag" : "fixed"}`}>
      <b>{flag ? "Please check this question." : "The checker fixed this question."}</b>{" "}
      {open || !flag ? check.notes.join(" ") : "Open the marking scheme to see why."}
    </div>
  );
}

// The checker's summary above the paper (teacher's screen only).
// "3, 7 and 21"
const andList = (a) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : String(a[0] ?? ""));

// pages: the paper is shown as printed pages (a phone), which have no notes, so the numbers are named here.
export function CheckSummary({ paper, pages }) {
  if (!paper?.check || paper.demo) return null;
  // Numbered the way the paper prints them.
  const qs = numbered(paper).flatMap((s) => s.questions);
  const flagged = qs.filter((q) => q.check?.status === "flag").length;
  const c = paper.check;
  const fixes = [c.answers && `${c.answers} answer${c.answers === 1 ? "" : "s"}`, c.scheme && `${c.scheme} marking scheme${c.scheme === 1 ? "" : "s"}`, c.spelling && `${c.spelling} spelling${c.spelling === 1 ? "" : "s"}`].filter(Boolean);
  return (
    <div className={`check-banner ${flagged || !c.complete ? "warn" : ""}`}>
      <b>{c.complete ? "✓ Checked." : c.note || "Only part of the check finished."}</b>{" "}
      {c.complete && "A second AI read every question, answered it on its own and checked the spelling and the curriculum. "}
      {fixes.length ? `It fixed ${fixes.join(", ")}. ` : c.complete ? "It found nothing to fix. " : ""}
      {c.guarded ? `It wrote ${c.guarded} question${c.guarded === 1 ? "" : "s"} again that did not pass the paper checks (for example an empty table, the same task twice, or too long). ` : ""}
      {c.redone ? `It wrote ${c.redone} question${c.redone === 1 ? "" : "s"} again that had a problem. ` : ""}
      {c.rewritten !== undefined && (c.copyCheck === "partial"
        ? "The comparison with the paper you uploaded did not finish. "
        : c.rewritten ? `It wrote ${c.rewritten} question${c.rewritten === 1 ? "" : "s"} again because ${c.rewritten === 1 ? "it was" : "they were"} too close to the paper you uploaded. ` : "No question copies the paper you uploaded. ")}
      {flagged ? (pages
        ? `Question${flagged === 1 ? "" : "s"} ${andList(qs.filter((q) => q.check?.status === "flag").map((q) => q.no))} need${flagged === 1 ? "s" : ""} your eye: tap Edit to see why and change ${flagged === 1 ? "it" : "them"}.`
        : `${flagged} question${flagged === 1 ? "" : "s"} need${flagged === 1 ? "s" : ""} your eye: look for the yellow notes below.`) : ""}
      {c.unchecked ? (pages
        ? ` Question${c.unchecked === 1 ? "" : "s"} ${andList(qs.filter((q) => q.check?.unchecked).map((q) => q.no))} ${c.unchecked === 1 ? "was" : "were"} not checked because the checker was busy: please read ${c.unchecked === 1 ? "it" : "them"} closely.`
        : ` ${c.unchecked} question${c.unchecked === 1 ? " was" : "s were"} not checked because the checker was busy; ${c.unchecked === 1 ? "it is" : "they are"} marked "Not checked" below.`) : ""}
      <div className="muted small"><b className="read-first">Please read through your paper before printing.</b> If anything looks wrong, tap <b>Edit</b>, then <b>✎ Change it</b> on that question: it is free.{CONTACT.whatsapp || CONTACT.email ? <> The whole paper wrong? Tell us{CONTACT.whatsapp ? <> on <a href={`https://wa.me/${CONTACT.whatsapp}`}>WhatsApp</a></> : <> at <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></>} and we will make it again for you, free.</> : null}</div>
    </div>
  );
}

function EditQuestion({ q, onPatch, onUpload }) {
  const figureEditor = <FigureEditor fig={q.figure} warning={q.figureWarning} onChange={(figure) => onPatch({ figure, figureWarning: false })} onUpload={onUpload} />;
  if (q.type === "mcq") {
    return (
      <div className="edit-grid">
        <label>Question {q.no}<textarea value={q.stem} onChange={(e) => onPatch({ stem: e.target.value })} rows={2} /></label>
        {figureEditor}
        {q.options.map((o, i) => (
          <label key={i} className="opt-edit">
            <span>{LETTERS[i]}</span>
            <input value={o} onChange={(e) => { const options = [...q.options]; options[i] = e.target.value; onPatch({ options }); }} />
          </label>
        ))}
        <div className="row3">
          <label>Answer<select value={q.answer} onChange={(e) => onPatch({ answer: e.target.value })}>{LETTERS.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label>Marks<input type="number" min="1" value={q.marks} onChange={(e) => onPatch({ marks: Number(e.target.value) || 1 })} /></label>
        </div>
        <label>Marking note<input value={q.explanation || ""} onChange={(e) => onPatch({ explanation: e.target.value })} /></label>
      </div>
    );
  }
  const setPart = (i, patch) => {
    const parts = q.parts.map((p, j) => (j === i ? { ...p, ...patch } : p));
    onPatch({ parts });
  };
  return (
    <div className="edit-grid">
      <label>Question {q.no} — stimulus / intro<textarea value={q.stem} onChange={(e) => onPatch({ stem: e.target.value })} rows={3} /></label>
      {figureEditor}
      {q.parts.map((p, i) => (
        <div key={i} className="part-edit">
          <div className="row3">
            <label className="grow">({PART_LABELS[i]})<input value={p.text} onChange={(e) => setPart(i, { text: e.target.value })} /></label>
            <label className="narrow">Marks<input type="number" min="1" value={p.marks} onChange={(e) => setPart(i, { marks: Number(e.target.value) || 1 })} /></label>
          </div>
          <div className="row3 space-row">
            <label className="grow">Answer space
              <select value={p.answerSpace?.type || "lines"} onChange={(e) => setPart(i, { answerSpace: e.target.value === "lines" ? undefined : e.target.value === "work" ? { type: "work" } : { type: e.target.value, size: p.answerSpace?.size || "m" } })}>
                {ANSWER_SPACES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </label>
            {isDrawing(p.answerSpace) && (
              <label className="narrow">Size
                <select value={p.answerSpace.size || "m"} onChange={(e) => setPart(i, { answerSpace: { ...p.answerSpace, size: e.target.value } })}>
                  <option value="s">Small</option><option value="m">Medium</option><option value="l">Large</option>
                </select>
              </label>
            )}
          </div>
          <label>{isDrawing(p.answerSpace) ? "Marking rubric" : "Marking scheme"}<textarea rows={2} value={p.answer} onChange={(e) => setPart(i, { answer: e.target.value })} /></label>
          <button className="link danger" onClick={() => onPatch({ parts: q.parts.filter((_, j) => j !== i) })}>Remove part</button>
        </div>
      ))}
      <button className="link" onClick={() => onPatch({ parts: [...q.parts, { text: "", marks: 2, answer: "" }] })}>+ Add part</button>
      <div className="muted">Question total: {q.marks} marks</div>
    </div>
  );
}

// Lets the teacher upload an image, edit a drawn diagram's data, or remove the figure.
function FigureEditor({ fig, warning, onChange, onUpload }) {
  const [json, setJson] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      const src = await onUpload(file);
      onChange({ kind: "upload", src, caption: fig?.caption || "" });
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }
  function applyJson() {
    try {
      const f = JSON.parse(json);
      if (!FIGURE_TYPES.includes(f.type)) throw new Error(`"type" must be one of: ${FIGURE_TYPES.join(", ")}`);
      if (!renderFigure(f)) throw new Error("This diagram data can't be drawn — check the numbers.");
      onChange(f);
      setJson(null);
      setErr("");
    } catch (x) {
      setErr(x.message);
    }
  }

  return (
    <div className="fig-edit">
      {warning && !fig && <div className="fig-missing">The AI described a diagram that could not be drawn. Upload one, add diagram data, or reword the question.</div>}
      {fig && <Figure fig={fig} maxWidth={300} />}
      {["picture", "circuit", "atom", "ray_diagram", "wave", "dimensioning", "plain_scale", "oblique", "map"].includes(fig?.type) && <PictureControls fig={fig} onChange={onChange} />}
      {fig && (
        <label>Caption (optional)<input value={fig.caption || ""} onChange={(e) => onChange({ ...fig, caption: e.target.value })} placeholder="e.g. Figure 1" /></label>
      )}
      <div className="q-tools">
        <button className="btn sm" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? "Uploading…" : fig?.kind === "upload" ? "Replace image" : "Upload image"}</button>
        {fig?.kind !== "upload" && (
          <button className="btn sm ghost" onClick={() => setJson(json === null ? JSON.stringify(fig || { type: "table", headers: ["", ""], rows: [["", ""]] }, null, 1) : null)}>
            {fig ? "Edit diagram data" : "Add drawn diagram"}
          </button>
        )}
        {!fig && <button className="btn sm ghost" onClick={() => onChange({ type: "picture", id: "beaker", labels: "none" })}>Add picture</button>}
        {fig && <button className="btn sm danger" onClick={() => onChange(undefined)}>Remove figure</button>}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pick} />
      </div>
      {json !== null && (
        <div className="json-edit">
          <textarea rows={8} value={json} onChange={(e) => setJson(e.target.value)} spellCheck={false} />
          <div className="q-tools"><button className="btn sm primary" onClick={applyJson}>Apply</button><button className="btn sm ghost" onClick={() => { setJson(null); setErr(""); }}>Cancel</button></div>
        </div>
      )}
      {err && <div className="error">{err}</div>}
    </div>
  );
}

// National-style cover for a full junior school paper (same content as the PDF and Word cover).
function NationalHead({ h, paper }) {
  const c = nationalCover(h, paper);
  const total = c.tasks.reduce((t, x) => t + x.max, 0);
  return (
    <div className="paper-head nat-head">
      {c.box && (
        <table className="nat-box"><tbody>
          {c.boxRows.map(([a, b]) => <tr key={a}><th>{a}</th><td>{a === "School Name" || a === "Jina la Shule" ? c.school : ""}</td><th>{b}</th><td /></tr>)}
        </tbody></table>
      )}
      {c.school && <div className="ph-school">{c.school}</div>}
      {c.exam && <div className="ph-title">{c.exam}</div>}
      <div className="nat-id">
        <b className="nat-code">{[c.code, c.grade.toUpperCase()].filter(Boolean).join(" · ")}</b>
        <b>{c.subject}</b>
        {c.paperLine && <b>{c.paperLine}</b>}
        <b>{c.time}</b>
      </div>
      <div className="ph-instr">
        <b>{c.instrTitle}</b>
        <ol>{c.instructions.map((t, i) => <li key={i}>{t}</li>)}</ol>
      </div>
      {c.tasks.length > 0 && (
        <div className="exam-use">
          <b>{c.officialTitle}</b>
          <table className="rubric-tbl">
            <thead><tr><th>{c.head.task}</th><th>{c.head.qs}</th><th>{c.head.max}</th><th>{c.head.score}</th></tr></thead>
            <tbody>
              {c.tasks.map((t, i) => <tr key={i}><td>{c.head.task} {i + 1}{t.strand ? ` – ${t.strand}` : ""}</td><td>{t.nos.join(", ")}</td><td>{t.max}</td><td /></tr>)}
              <tr><td><b>{c.head.total}</b></td><td /><td><b>{total}</b></td><td /></tr>
            </tbody>
          </table>
        </div>
      )}
      {c.bands && (
        <div className="exam-use">
          <b>{c.bands.title}</b>
          <table className="rubric-tbl">
            <thead><tr>{c.bands.rows.map((r) => <th key={r.short}>{r.name} ({r.short})</th>)}</tr></thead>
            <tbody><tr>{c.bands.rows.map((r) => <td key={r.short}>{r.range}</td>)}</tr></tbody>
          </table>
        </div>
      )}
      <p className="nat-check">{c.check}</p>
    </div>
  );
}

// "For Examiner's Use Only": marks per section, and a column for the performance level (rubric).
function ExaminerTable({ sections, total, grade, levels, w }) {
  return (
    <div className="exam-use">
      <b>{w.examiner}</b>
      <table className="rubric-tbl">
        <thead><tr><th>{w.section}</th><th>{w.max}</th><th>{w.score}</th>{levels && <th>{w.level}</th>}</tr></thead>
        <tbody>
          {sections.map((s, i) => <tr key={i}><td>{s.name ? w.sectionName(s.name) : w.paper}</td><td>{s.total}</td><td />{levels && <td />}</tr>)}
          <tr><td><b>{w.total}</b></td><td><b>{total}</b></td><td />{levels && <td />}</tr>
        </tbody>
      </table>
      {levels && <div className="rubric-foot">{w.levels}{w.key(levelKey(grade))}</div>}
    </div>
  );
}
