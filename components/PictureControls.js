"use client";
// Simple controls for a library picture or a circuit: swap the picture, choose how it is labelled,
// tick the parts to label, and set the few options a picture has (flame, liquid, reading).
import { LIQUID_COLORS, PICTURES, PICTURE_GROUPS, pictureParts } from "@/lib/pictures";
import { ELEMENTS } from "@/lib/scienceDiagrams";

const LABEL_MODES = [["letters", "Letters A, B, C"], ["names", "Part names"], ["none", "No labels"]];
const CONTAINERS = ["beaker", "conical_flask", "test_tube", "round_bottom_flask", "pipette"];

// The element's symbol, whether the figure names it by symbol, name or number.
function atomSymbol(el) {
  const k = String(el ?? "Na").trim().toLowerCase();
  const i = ELEMENTS.findIndex(([sym, name], n) => sym.toLowerCase() === k || name.toLowerCase() === k || String(n + 1) === k);
  return ELEMENTS[i >= 0 ? i : 10][0];
}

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
  if (fig.type === "atom") {
    return (
      <div className="pic-ctl">
        <label>Element
          <select value={atomSymbol(fig.element)} onChange={(e) => set({ element: e.target.value })}>
            {ELEMENTS.map(([sym, name], i) => <option key={sym} value={sym}>{i + 1}. {name} ({sym})</option>)}
          </select>
        </label>
        <label>Electrons
          <select value={fig.style || "dots"} onChange={(e) => set({ style: e.target.value })}>
            <option value="dots">Dots</option><option value="crosses">Crosses</option>
          </select>
        </label>
        <label>Centre (nucleus)
          <select value={fig.label ? "letter" : fig.nucleus || "particles"} onChange={(e) => set(e.target.value === "letter" ? { label: "X" } : { nucleus: e.target.value, label: undefined })}>
            <option value="particles">Protons and neutrons</option><option value="symbol">Symbol</option><option value="letter">Letter X (hide the element)</option><option value="blank">Empty</option>
          </select>
        </label>
        <label>Charge
          <select value={fig.charge || 0} onChange={(e) => set({ charge: Number(e.target.value) || undefined })}>
            {[-3, -2, -1, 0, 1, 2, 3].map((q) => <option key={q} value={q}>{q === 0 ? "None (atom)" : q > 0 ? `${q}+` : `${-q}−`}</option>)}
          </select>
        </label>
      </div>
    );
  }
  if (fig.type === "ray_diagram") {
    return (
      <div className="pic-ctl">
        <label>Mirror
          <select value={fig.mirror || "concave"} onChange={(e) => set({ mirror: e.target.value })}>
            <option value="concave">Concave</option><option value="convex">Convex</option>
          </select>
        </label>
        <label>Object
          <select value={fig.object || "beyond_c"} onChange={(e) => set({ object: e.target.value })}>
            <option value="beyond_c">Beyond C</option><option value="at_c">At C</option><option value="between_c_and_f">Between C and F</option><option value="at_f">At F</option><option value="between_f_and_p">Between F and P</option>
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={fig.rays !== false} onChange={(e) => set({ rays: e.target.checked })} /> Show rays</label>
        <label className="check"><input type="checkbox" checked={fig.image !== false} onChange={(e) => set({ image: e.target.checked })} /> Show image</label>
      </div>
    );
  }
  if (fig.type === "wave") {
    return (
      <div className="pic-ctl">
        <label>Wave
          <select value={fig.kind || "transverse"} onChange={(e) => set({ kind: e.target.value })}>
            <option value="transverse">Transverse</option><option value="longitudinal">Longitudinal</option>
          </select>
        </label>
        <label>Labels
          <select value={fig.labels || "names"} onChange={(e) => set({ labels: e.target.value })}>
            {LABEL_MODES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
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
