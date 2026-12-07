// A passage, poem or cloze text printed once before the questions on it, with its intro line
// ("Read the passage below and answer questions 16 to 20."). In Edit, the text can be changed.
export default function PassageLead({ lead, editing, value, onChange }) {
  if (!lead) return null;
  return (
    <div className="passage">
      <p className="passage-intro">{lead.intro}</p>
      {editing ? (
        <label className="passage-edit">Text for these questions{lead.kind === "cloze" ? " (mark the blanks [1], [2], … in order)" : ""}
          <textarea rows={8} value={value} onChange={(e) => onChange(e.target.value)} />
        </label>
      ) : (
        <div className={`passage-text pre ${lead.kind === "poem" ? "poem" : ""}`}>
          {lead.title && <b className="passage-title">{lead.title}</b>}
          {lead.text}
        </div>
      )}
    </div>
  );
}
