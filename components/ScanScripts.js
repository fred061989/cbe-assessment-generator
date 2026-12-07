"use client";
// Scan-and-mark on the results page: photograph one learner's script, check what the AI read and
// the marks, then save. The photos stay on this phone until "Read and mark", and are never stored.
import { useRef, useState } from "react";
import { api } from "@/lib/client";
import { compressImage } from "@/lib/rasterize";

const MAX_PAGES = 8;
const LETTERS = ["A", "B", "C", "D"];
const label = (id) => (id.includes(".") ? `Q${id.split(".")[0]}(${"abcdefghijklmnop"[Number(id.split(".")[1])]})` : `Q${id}`);

export default function ScanScripts({ id, ownerKey, open: startOpen, onSaved }) {
  const [open, setOpen] = useState(!!startOpen);
  const [pages, setPages] = useState([]);
  const [busy, setBusy] = useState("");
  const [draft, setDraft] = useState(null); // { name, adm, marks: { id: { awarded, max, read, correct?, note, unsure } } }
  const [done, setDone] = useState({}); // unsure items the teacher has settled
  const [msg, setMsg] = useState("");
  const fileRef = useRef(null);

  async function add(files) {
    setBusy("add");
    try {
      const room = MAX_PAGES - pages.length;
      const out = [];
      for (const f of [...files].slice(0, room)) out.push(await compressImage(f, 1600));
      setPages((p) => [...p, ...out]);
      if (files.length > room) setMsg(`Only ${MAX_PAGES} pages fit for one learner.`);
    } catch { setMsg("A photo could not be opened. Try again."); }
    finally { setBusy(""); }
  }

  async function read() {
    setBusy("read"); setMsg("");
    try {
      const r = await api("/api/scan", { method: "POST", body: { id, key: ownerKey, pages } });
      setDraft(r.draft); setDone({});
      if (r.demo) setMsg("Demo: the AI is not connected, so nothing was read. Type the marks yourself.");
    } catch (e) { setMsg(e.message); }
    finally { setBusy(""); }
  }

  const setItem = (k, patch) => { setDraft((d) => ({ ...d, marks: { ...d.marks, [k]: { ...d.marks[k], ...patch } } })); setDone((x) => ({ ...x, [k]: true })); };
  const waiting = draft ? Object.entries(draft.marks).filter(([k, m]) => m.unsure && !done[k]).length : 0;
  const score = draft ? Object.values(draft.marks).reduce((t, m) => t + (Number(m.awarded) || 0), 0) : 0;
  const total = draft ? Object.values(draft.marks).reduce((t, m) => t + m.max, 0) : 0;

  async function save() {
    setBusy("save"); setMsg("");
    try {
      const r = await api("/api/scan", { method: "POST", body: { id, key: ownerKey, save: draft } });
      setMsg(`Saved ${draft.name}: ${r.score}/${r.total}. Next learner: add their pages.`);
      setDraft(null); setPages([]); setDone({});
      onSaved?.();
    } catch (e) { setMsg(e.message); }
    finally { setBusy(""); }
  }

  if (!open) return <button className="btn" onClick={() => setOpen(true)}>📷 Mark printed scripts</button>;

  return (
    <div className="scan card">
      <div className="scan-head">
        <h3>📷 Mark printed scripts</h3>
        <button className="link" onClick={() => setOpen(false)}>Close</button>
      </div>
      {!draft && (
        <>
          <ol className="small scan-steps">
            <li>Print the paper with its answer sheet (Download → Answer sheet).</li>
            <li>For each learner, take a photo of every page they wrote on, in order, in good light.</li>
            <li>Check what the AI read and the marks, then save. The photos are not saved anywhere.</li>
          </ol>
          {pages.length > 0 && (
            <div className="scan-pages">
              {pages.map((p, i) => (
                <div key={i} className="scan-page">
                  <img src={p} alt={`Page ${i + 1}`} />
                  <span>Page {i + 1}</span>
                  <button className="link" onClick={() => setPages((x) => x.filter((_, j) => j !== i))}>Remove</button>
                </div>
              ))}
            </div>
          )}
          <div className="tool-row">
            <button className="btn" disabled={!!busy || pages.length >= MAX_PAGES} onClick={() => fileRef.current?.click()}>{busy === "add" ? "Adding…" : pages.length ? "📷 Add another page" : "📷 Add the first page"}</button>
            <button className="btn primary" disabled={!pages.length || !!busy} onClick={read}>{busy === "read" ? <><span className="spin" /> Reading… (about a minute)</> : `Read and mark (${pages.length} page${pages.length === 1 ? "" : "s"})`}</button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </>
      )}

      {draft && (
        <div className="scan-review">
          <div className="scan-who">
            <label className="flabel">Learner's name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Type the name" /></label>
            <label className="flabel">Adm no<input value={draft.adm} onChange={(e) => setDraft({ ...draft, adm: e.target.value })} /></label>
          </div>
          <p className="small">Check each answer. Rows in yellow need you: the AI was not sure. <b>Score: {score}/{total}</b></p>
          <table className="tbl scan-tbl">
            <thead><tr><th>Item</th><th>The AI read</th><th>Mark</th></tr></thead>
            <tbody>
              {Object.entries(draft.marks).map(([k, m]) => {
                const needs = m.unsure && !done[k];
                return (
                  <tr key={k} className={needs ? "needs" : ""}>
                    <td><b>{label(k)}</b></td>
                    <td>
                      {m.correct ? (
                        <select value={m.read || ""} onChange={(e) => setItem(k, { read: e.target.value, awarded: e.target.value === m.correct ? m.max : 0 })}>
                          <option value="">No answer</option>
                          {LETTERS.map((l) => <option key={l} value={l}>{l}</option>)}
                        </select>
                      ) : <span className="pre">{m.read || <i className="muted">No answer</i>}</span>}
                      {m.note && <div className="muted small">{m.note}</div>}
                    </td>
                    <td>
                      {m.correct ? <span>{m.awarded}/{m.max}{m.read && m.read !== m.correct ? ` (answer ${m.correct})` : ""}</span> : (
                        <select value={needs ? "" : m.awarded} onChange={(e) => setItem(k, { awarded: Number(e.target.value) })}>
                          {needs && <option value="">mark…</option>}
                          {Array.from({ length: m.max + 1 }, (_, v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                      )}
                      {needs && <button className="link" onClick={() => setItem(k, {})}>OK</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="tool-row">
            <button className="btn" onClick={() => { setDraft(null); }} disabled={!!busy}>Back to the photos</button>
            <button className="btn primary" onClick={save} disabled={!!busy || waiting > 0 || !draft.name.trim()}>{busy === "save" ? "Saving…" : waiting ? `Check ${waiting} yellow row${waiting === 1 ? "" : "s"} first` : !draft.name.trim() ? "Type the name first" : "Save this learner"}</button>
          </div>
        </div>
      )}
      {msg && <p className="notice">{msg}</p>}
    </div>
  );
}
