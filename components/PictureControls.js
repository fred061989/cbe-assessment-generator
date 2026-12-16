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
  const numIn = (label, key, step = 1) => (
    <label>{label}<input type="number" step={step} value={fig[key] ?? ""} onChange={(e) => set({ [key]: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
  );
  if (fig.type === "dimensioning") {
    const SIZE_NAMES = { rectangle: ["Width", "Height"], l_shape: ["Width", "Height", "Tall part width", "Low part height"], stepped: ["Width", "Height"], t_shape: ["Width", "Height", "Stem width", "Top thickness"], u_shape: ["Width", "Height", "Slot width", "Slot depth"] };
    const shape = SIZE_NAMES[fig.shape] ? fig.shape : "rectangle", sizes = Array.isArray(fig.sizes) ? fig.sizes : [];
    return (
      <div className="pic-ctl">
        <label>Shape
          <select value={shape} onChange={(e) => set({ shape: e.target.value, sizes: undefined, points: undefined })}>
            <option value="rectangle">Rectangle</option><option value="l_shape">L shape</option><option value="stepped">Three steps</option><option value="t_shape">T shape</option><option value="u_shape">U shape (slot)</option>
          </select>
        </label>
        {SIZE_NAMES[shape].map((n, i) => (
          <label key={n}>{n} (mm)<input type="number" value={sizes[i] ?? ""} onChange={(e) => { const z = [...sizes]; z[i] = e.target.value === "" ? undefined : Number(e.target.value); set({ sizes: z }); }} /></label>
        ))}
        <label>System
          <select value={fig.system || "aligned"} onChange={(e) => set({ system: e.target.value })}><option value="aligned">Aligned</option><option value="unidirectional">Unidirectional</option></select>
        </label>
        <label>Style
          <select value={fig.style || "chain"} onChange={(e) => set({ style: e.target.value })}><option value="chain">Chain</option><option value="parallel">Parallel</option></select>
        </label>
        <label className="check"><input type="checkbox" checked={fig.dims !== false} onChange={(e) => set({ dims: e.target.checked })} /> Show dimensions</label>
      </div>
    );
  }
  if (fig.type === "plain_scale") {
    return (
      <div className="pic-ctl">
        <label>Scale<input value={fig.ratio || ""} placeholder="1:50" onChange={(e) => set({ ratio: e.target.value })} /></label>
        <label>Main unit
          <select value={fig.unit || "m"} onChange={(e) => set({ unit: e.target.value, subUnit: undefined })}>{["km", "m", "dm", "cm"].map((u) => <option key={u} value={u}>{u}</option>)}</select>
        </label>
        {numIn("Main divisions", "mains")}
        {numIn("Parts in the first division", "subs")}
        {numIn("Distance to read (blank for none)", "reading", 0.1)}
        <label className="check"><input type="checkbox" checked={fig.showReading === true} onChange={(e) => set({ showReading: e.target.checked })} /> Show the distance (for the marking scheme)</label>
      </div>
    );
  }
  if (fig.type === "oblique") {
    const z = fig.sizes || {};
    const setSize = (k, v) => set({ sizes: { ...z, [k]: v || undefined } });
    return (
      <div className="pic-ctl">
        <label>Block
          <select value={fig.block || "plain"} onChange={(e) => set({ block: e.target.value })}>
            <option value="plain">Plain block</option><option value="stepped">One step</option><option value="two_step">Two steps</option><option value="slot">Slot</option><option value="vee">V-block</option><option value="t_block">T-block</option>
          </select>
        </label>
        <label>Kind
          <select value={fig.kind || "cabinet"} onChange={(e) => set({ kind: e.target.value })}><option value="cabinet">Cabinet (half depth)</option><option value="cavalier">Cavalier (full depth)</option></select>
        </label>
        <label>Length label<input value={z.length || ""} onChange={(e) => setSize("length", e.target.value)} /></label>
        <label>Height label<input value={z.height || ""} onChange={(e) => setSize("height", e.target.value)} /></label>
        <label>Depth label<input value={z.depth || ""} onChange={(e) => setSize("depth", e.target.value)} /></label>
      </div>
    );
  }
  if (fig.type === "map") {
    const pts = Array.isArray(fig.points) ? fig.points : [];
    const setPt = (i, patch) => set({ points: pts.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
    const n = (v) => (v === "" ? undefined : Number(v));
    const tick = (key, label, def = true) => (
      <label key={key} className="check"><input type="checkbox" checked={fig[key] === undefined ? def : fig[key] !== false} onChange={(e) => set({ [key]: e.target.checked })} /> {label}</label>
    );
    const kenya = fig.region === "kenya";
    return (
      <div className="pic-ctl">
        <label>Map
          <select value={kenya ? "kenya" : "africa"} onChange={(e) => set({ region: e.target.value })}><option value="africa">Africa</option><option value="kenya">Kenya</option></select>
        </label>
        {tick("grid", "Latitudes and longitudes")}
        {tick("equator", "Equator")}
        {!kenya && tick("tropics", "Tropics", false)}
        {!kenya && tick("borders", "Country borders")}
        {tick("lakes", "Lakes")}
        {tick("rivers", "Rivers")}
        {tick("oceans", "Ocean names")}
        {kenya && tick("countryNames", "Country names")}
        {kenya && tick("scale", "Scale line")}
        {!kenya && <label>Shaded countries<input value={(fig.shade || []).join(", ")} placeholder="Egypt, Ghana" onChange={(e) => set({ shade: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} /></label>}
        {pts.map((p, i) => (
          <span key={i} className="pic-ctl-row">
            <label>Letter<input value={p.label || ""} maxLength={3} style={{ width: 48 }} onChange={(e) => setPt(i, { label: e.target.value })} /></label>
            <label>Latitude<input type="number" step="0.1" value={p.lat ?? ""} onChange={(e) => setPt(i, { lat: n(e.target.value) })} /></label>
            <label>Longitude<input type="number" step="0.1" value={p.lon ?? ""} onChange={(e) => setPt(i, { lon: n(e.target.value) })} /></label>
            <label>Mark
              <select value={p.symbol || "dot"} onChange={(e) => setPt(i, { symbol: e.target.value })}><option value="dot">Dot</option><option value="triangle">Triangle (mountain)</option><option value="square">Square</option></select>
            </label>
            <button type="button" className="btn sm ghost" onClick={() => set({ points: pts.filter((_, j) => j !== i) })}>Remove</button>
          </span>
        ))}
        <button type="button" className="btn sm ghost" onClick={() => set({ points: [...pts, { label: String.fromCharCode(65 + pts.length), lat: 0, lon: kenya ? 37 : 20 }] })}>Add a place</button>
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
  // Things to count (groups of one picture): drawn as the question says; nothing to pick here.
  if (Array.isArray(fig.groups)) return null;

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
