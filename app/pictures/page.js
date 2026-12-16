"use client";
// Picture library gallery: every picture the app can draw, to check them before they go on papers.
import { useState } from "react";
import Figure from "@/components/Figure";
import { PICTURES, PICTURE_GROUPS } from "@/lib/pictures";
import { linksFor } from "@/lib/pictureLinks";

const CIRCUITS = [
  { title: "Cells, switch and bulb in series", fig: { type: "circuit", items: ["cell", "cell", "switch", "bulb"] } },
  { title: "Open switch, bulb and ammeter", fig: { type: "circuit", items: ["battery", "switch", "bulb", "ammeter"], open: true } },
  { title: "Two bulbs in parallel", fig: { type: "circuit", items: ["cell", "cell", "switch"], branches: [["bulb"], ["bulb"]] } },
  { title: "Resistor, fuse and motor", fig: { type: "circuit", items: ["battery", "fuse", "resistor", "motor"] } },
];

const SCIENCE = [
  { title: "Atom (dot and cross)", fig: { type: "atom", element: "Na" } },
  { title: "Ion with crosses", fig: { type: "atom", element: "Mg", style: "crosses", charge: 2 } },
  { title: "Ray diagram: concave mirror", fig: { type: "ray_diagram", mirror: "concave", object: "beyond_c" } },
  { title: "Ray diagram: convex mirror", fig: { type: "ray_diagram", mirror: "convex", object: "beyond_c" } },
  { title: "Transverse wave", fig: { type: "wave", kind: "transverse" }, labelled: true },
  { title: "Longitudinal wave", fig: { type: "wave", kind: "longitudinal" }, labelled: true },
  { title: "Food chain", fig: { type: "food_web", links: [["Grass", "Grasshopper"], ["Grasshopper", "Frog"], ["Frog", "Snake"], ["Snake", "Hawk"]] } },
  { title: "Food web", fig: { type: "food_web", links: [["Grass", "Zebra"], ["Grass", "Gazelle"], ["Grass", "Grasshopper"], ["Grasshopper", "Bird"], ["Zebra", "Lion"], ["Gazelle", "Lion"], ["Gazelle", "Cheetah"], ["Bird", "Hawk"]] } },
  { title: "Clocks", fig: { type: "clock", clocks: [{ hour: 3, minute: 0, label: "3 o'clock" }, { hour: 6, minute: 30, label: "half past 6" }, { hour: 9, minute: 15, label: "quarter past 9" }, { hour: 11, minute: 45, label: "quarter to 12" }] } },
  { title: "Rhythm in bars", fig: { type: "rhythm", time: "4/4", names: true, bars: [["crotchet", "crotchet", "minim"], ["quaver_pair", "crotchet", "rest_crotchet", "crotchet"], ["semiquavers", "quaver_pair", "minim"], ["semibreve"]] } },
  { title: "Find the missing note", fig: { type: "rhythm", time: "3/4", bars: [["dotted_minim"], ["crotchet", "quaver_pair", "crotchet"], ["minim", "?"], ["crotchet", "rest_crotchet", "crotchet"]] } },
  { title: "Add the bar lines", fig: { type: "rhythm", time: "2/4", nobars: true, bars: [["crotchet", "crotchet", "minim", "quaver_pair", "crotchet", "dotted_crotchet", "quaver"]] } },
  { title: "A tune in G major", fig: { type: "melody", key: "G", time: "3/4", bars: [["G4 crotchet", "A4 crotchet", "B4 crotchet"], ["D5 dotted minim"], ["C5 minim", "?"], ["B4 quaver", "A4 quaver", "G4 minim"]] } },
  { title: "Notes and their letter names", fig: { type: "melody", key: "C", time: "4/4", names: true, bars: [["C4 crotchet", "D4 crotchet", "E4 crotchet", "F4 crotchet"], ["G4 crotchet", "A4 crotchet", "B4 crotchet", "C5 crotchet"]] } },
  { title: "Compass directions", fig: { type: "compass_rose", points: 8, hide: ["E", "SW"] } },
  { title: "Sketch map", fig: { type: "sketch_map", title: "Sketch map of Kamau's village", places: [{ kind: "school", at: "NW" }, { kind: "church", at: "NE" }, { kind: "market", at: "C" }, { kind: "hospital", at: "SE" }, { kind: "forest", at: "SW" }, { kind: "well", at: "E" }], lines: [{ kind: "road", dir: "N-S" }, { kind: "river", dir: "W-E" }], letters: ["title", "key", "scale"] } },
  { title: "Age-sex pyramid", fig: { type: "pyramid", title: "Population of Country X", groups: ["0-14", "15-29", "30-44", "45-59", "60-74", "75+"], male: [21, 14, 8, 4, 2, 0.7], female: [20, 14, 8, 5, 2.5, 1] } },
  { title: "Halves and quarters", fig: { type: "fraction", shapes: [{ shape: "circle", parts: 2, shaded: 1, label: "a half" }, { shape: "square", parts: 4, shaded: 1, label: "a quarter" }, { shape: "rectangle", parts: 4, shaded: 3, label: "three quarters" }, { shape: "circle", unequal: true, shaded: 1, label: "not halves" }] } },
];

const MAPS = [
  { title: "Africa with places to name", fig: { type: "map", region: "africa", points: [{ lat: -20.27, lon: 30.93, label: "A" }, { lat: 25.7, lon: 32.6, label: "B" }, { lat: -6.0, lon: 14.3, label: "C" }] } },
  { title: "Africa: coast only, with the tropics", fig: { type: "map", region: "africa", borders: false, rivers: false, lakes: false, tropics: true } },
  { title: "Africa with shaded countries", fig: { type: "map", region: "africa", shade: ["Ghana", "Kenya"], grid: false } },
  { title: "Kenya and its neighbours", fig: { type: "map", region: "kenya", points: [{ lat: -0.15, lon: 37.31, label: "P", symbol: "triangle" }, { lat: -0.79, lon: 37.62, label: "Q" }] } },
];

const TECH = [
  { title: "Dimensioning: L shape, chain", fig: { type: "dimensioning", shape: "l_shape" } },
  { title: "Dimensioning: three steps, parallel", fig: { type: "dimensioning", shape: "stepped", style: "parallel" } },
  { title: "Plain scale with a distance to read", fig: { type: "plain_scale", ratio: "1:50", unit: "m", mains: 5, reading: 3.4 } },
  { title: "Oblique: stepped block", fig: { type: "oblique", block: "stepped", sizes: { length: "60", height: "40", depth: "40" } } },
  { title: "Oblique: block with a slot", fig: { type: "oblique", block: "slot" } },
  { title: "Oblique: V-block", fig: { type: "oblique", block: "vee" } },
];

function UsedFor({ id }) {
  const l = linksFor(id);
  return <div className="gallery-used">{l.length ? `Used for: ${l.join(", ")}` : "Not linked to a sub-strand yet"}</div>;
}

export default function PicturesPage() {
  const [labels, setLabels] = useState("letters");
  const [color, setColor] = useState(true);
  return (
    <main className="gallery">
      <h1>Picture library</h1>
      <p>These are the pictures the app can put on papers. They are drawn by the app in colour, or in black and white for photocopying.</p>
      <div className="seg">
        {[["letters", "Letters"], ["names", "Part names"], ["none", "No labels"]].map(([v, t]) => (
          <button key={v} className={`btn sm ${labels === v ? "primary" : "ghost"}`} onClick={() => setLabels(v)}>{t}</button>
        ))}
        <span style={{ width: 16 }} />
        {[[true, "Colour"], [false, "Black and white"]].map(([v, t]) => (
          <button key={t} className={`btn sm ${color === v ? "primary" : "ghost"}`} onClick={() => setColor(v)}>{t}</button>
        ))}
      </div>
      {Object.entries(PICTURE_GROUPS).map(([g, title]) => (
        <section key={g}>
          <h2>{title}</h2>
          <div className="gallery-grid">
            {Object.entries(PICTURES).filter(([, p]) => p.group === g).map(([id, p]) => (
              <div key={id} className="gallery-card">
                <Figure fig={{ type: "picture", id, labels, liquid: true, field: true, flame: "non-luminous", ...({ thermometer: { value: 37 }, measuring_cylinder: { value: 46 }, burette: { value: 23.4 }, spring_balance: { value: 3.6 } }[id] || {}) }} maxWidth={360} color={color} />
                <div className="gallery-name">{p.name}</div>
                <UsedFor id={id} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <section>
        <h2>Circuits</h2>
        <div className="gallery-grid">
          {CIRCUITS.map((c) => (
            <div key={c.title} className="gallery-card">
              <Figure fig={{ ...c.fig, labels }} maxWidth={360} color={color} />
              <div className="gallery-name">{c.title}</div>
            </div>
          ))}
        </div>
        <UsedFor id="circuit" />
      </section>
      <section>
        <h2>Maps</h2>
        <p>Drawn from Natural Earth, a free public map set. Kenya includes the Ilemi Triangle.</p>
        <div className="gallery-grid">
          {MAPS.map((c) => (
            <div key={c.title} className="gallery-card">
              <Figure fig={c.fig} maxWidth={420} color={color} />
              <div className="gallery-name">{c.title}</div>
            </div>
          ))}
        </div>
        <UsedFor id="map" />
      </section>
      <section>
        <h2>Technical drawing diagrams</h2>
        <div className="gallery-grid">
          {TECH.map((c) => (
            <div key={c.title} className="gallery-card">
              <Figure fig={c.fig} maxWidth={360} color={color} />
              <div className="gallery-name">{c.title}</div>
              <UsedFor id={c.fig.type} />
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>Science diagrams</h2>
        <div className="gallery-grid">
          {SCIENCE.map((c) => (
            <div key={c.title} className="gallery-card">
              <Figure fig={c.labelled ? { ...c.fig, labels } : c.fig} maxWidth={360} color={color} />
              <div className="gallery-name">{c.title}</div>
              <UsedFor id={c.fig.type} />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
