"use client";
// Simple controls for a library picture or a circuit: swap the picture, choose how it is labelled,
// tick the parts to label, and set the few options a picture has (flame, liquid, reading).
import { LIQUID_COLORS, PICTURES, PICTURE_GROUPS, pictureParts } from "@/lib/pictures";

const LABEL_MODES = [["letters", "Letters A, B, C"], ["names", "Part names"], ["none", "No labels"]];
const CONTAINERS = ["beaker", "conical_flask", "test_tube", "round_bottom_flask", "pipette"];

export function PicturePicker({ value, onChange }) {
  return (
    <select value={value || ""} onChange={(e) => onChange(e.target.value)}>
      {Object.entries(PICTURE_GROUPS).map(([g, label]) => (
        <optgroup key={g} label={label}>
          {Object.entries(PICTURES).filter(([, p]) => p.group === g).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

export default function PictureControls({ fig, onChange }) {
  const set = (patch) => onChange({ ...fig, ...patch });
  const labelSelect = (
    <label>Labels
      <select value={fig.labels || "none"} onChange={(e) => set({ labels: e.target.value })}>
        {LABEL_MODES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );

  if (fig.type === "circuit") {
    return (
      <div className="pic-ctl">
        {labelSelect}
        <label className="check"><input type="checkbox" checked={fig.open === true} onChange={(e) => set({ open: e.target.checked })} /> Switch open</label>
      </div>
    );
  }
  if (Array.isArray(fig.items)) return <div className="pic-ctl">{labelSelect}</div>;

  const all = pictureParts(fig);
  const chosen = Array.isArray(fig.parts) && fig.parts.length ? fig.parts : all.map((p) => p.key);
  const toggle = (key, on) => {
    const parts = on ? [...chosen.filter((k) => k !== key), key] : chosen.filter((k) => k !== key);
    set(parts.length ? { parts } : { parts: undefined, labels: "none" });
  };
  const id = fig.id;
  return (
    <div className="pic-ctl">
      <label>Picture<PicturePicker value={id} onChange={(v) => onChange({ type: "picture", id: v, labels: fig.labels || "none", caption: fig.caption })} /></label>
      {all.length > 0 && labelSelect}
      {all.length > 0 && fig.labels && fig.labels !== "none" && (
        <div className="pic-parts">
          <span>Parts to label{fig.labels === "letters" ? " (letters follow the order you tick them)" : ""}</span>
          {all.map((p) => (
            <label key={p.key} className="check"><input type="checkbox" checked={chosen.includes(p.key)} onChange={(e) => toggle(p.key, e.target.checked)} /> {p.name}</label>
          ))}
        </div>
      )}
      {id === "bunsen_burner" && (
        <label>Flame
          <select value={fig.flame || "none"} onChange={(e) => set({ flame: e.target.value })}>
            <option value="none">No flame</option><option value="non-luminous">Non-luminous (blue)</option><option value="luminous">Luminous (yellow)</option>
          </select>
        </label>
      )}
      {CONTAINERS.includes(id) && <label className="check"><input type="checkbox" checked={fig.liquid === true} onChange={(e) => set({ liquid: e.target.checked })} /> Show liquid</label>}
      {CONTAINERS.concat(["measuring_cylinder", "evaporating_dish", "burette", "collecting_gas"]).includes(id) && (
        <label>Liquid colour
          <select value={fig.liquidColor || ""} onChange={(e) => set({ liquidColor: e.target.value || undefined })}>
            <option value="">Water (light blue)</option>
            {Object.keys(LIQUID_COLORS).map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
          </select>
        </label>
      )}
      {id === "measuring_cylinder" && (
        <>
          <label>Holds (cm³)
            <select value={fig.max || 100} onChange={(e) => set({ max: Number(e.target.value) })}>
              {[10, 25, 50, 100, 250, 500, 1000].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label>Liquid level (cm³)<input type="number" value={fig.value ?? ""} onChange={(e) => set({ value: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
        </>
      )}
      {id === "burette" && (
        <label>Reading (cm³)<input type="number" step="0.1" value={fig.value ?? ""} onChange={(e) => set({ value: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
      )}
      {id === "spring_balance" && (
        <>
          <label>Reading (N)<input type="number" step="0.1" value={fig.value ?? ""} onChange={(e) => set({ value: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
          <label>Scale up to (N)
            <select value={fig.max || 10} onChange={(e) => set({ max: Number(e.target.value) })}>
              {[1, 5, 10, 20, 50, 100].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
        </>
      )}
      {id === "bar_magnet" && <label className="check"><input type="checkbox" checked={fig.field === true} onChange={(e) => set({ field: e.target.checked })} /> Show field lines</label>}
      {id === "thermometer" && (
        <>
          <label>Reading (°C)<input type="number" value={fig.value ?? ""} onChange={(e) => set({ value: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
          <label>Lowest<input type="number" value={fig.min ?? -10} onChange={(e) => set({ min: Number(e.target.value) })} /></label>
          <label>Highest<input type="number" value={fig.max ?? 110} onChange={(e) => set({ max: Number(e.target.value) })} /></label>
        </>
      )}
    </div>
  );
}
