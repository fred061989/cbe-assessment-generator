import { blankParts, dialogueRows, paragraphs } from "@/lib/paper";

// A text shared by several questions, laid out as on the national papers: no frame, the line in italics,
// paragraphs with the first line indented, a conversation in two columns, blanks as long numbered lines.
const Blanks = ({ text }) => blankParts(text).map((x, i) => (x.blank ? <span key={i} className="blank-line">{x.blank}</span> : <span key={i}>{x.text}</span>));

export default function PassageLead({ lead, editing, value, onChange }) {
  if (!lead) return null;
  return (
    <div className="passage">
      <p className="passage-intro">{String(lead.intro).split(/(\d+)/).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</p>
      {editing ? (
        <label className="passage-edit">Text for these questions{lead.kind === "cloze" || lead.kind === "dialogue" ? " (mark the blanks [1], [2], … in order)" : ""}
          <textarea rows={8} value={value} onChange={(e) => onChange(e.target.value)} />
        </label>
      ) : (
        <div className={`passage-text ${lead.kind}`}>
          {lead.title && <b className="passage-title">{lead.title}</b>}
          {lead.kind === "dialogue" ? (
            <div className="dialogue">{dialogueRows(lead.text).map((r, i) => <div key={i} className="d-row"><b>{r.who ? `${r.who}:` : ""}</b><span><Blanks text={r.says} /></span></div>)}</div>
          ) : lead.kind === "poem" ? (
            <div className="pre">{lead.text}</div>
          ) : paragraphs(lead.text).map((t, i) => <p key={i}><Blanks text={t} /></p>)}
        </div>
      )}
    </div>
  );
}
