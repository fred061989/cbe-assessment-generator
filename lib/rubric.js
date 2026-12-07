// Performance levels (rubric) for CBE scores, as KNEC reports them.
// Junior and Senior School (Grade 7 up): the 8-level scale used for KJSEA, EE1 (8 points) to BE2 (1 point).
// Pre-primary and Grades 1–6: the 4 levels EE, ME, AE, BE (4 to 1 points).
// The % ranges are the ones widely reported for KJSEA; KNEC has not published a table, so keep
// them in this one file and change them here if KNEC does. A score takes the highest level whose
// lowest % it reaches (74.5% is ME1, 75% is EE2).
import { isPrePrimary } from "./grades.js";

export const EIGHT_LEVELS = [
  { code: "EE1", name: "Exceeding Expectations", points: 8, min: 90, max: 100 },
  { code: "EE2", name: "Exceeding Expectations", points: 7, min: 75, max: 89 },
  { code: "ME1", name: "Meeting Expectations", points: 6, min: 58, max: 74 },
  { code: "ME2", name: "Meeting Expectations", points: 5, min: 41, max: 57 },
  { code: "AE1", name: "Approaching Expectations", points: 4, min: 31, max: 40 },
  { code: "AE2", name: "Approaching Expectations", points: 3, min: 21, max: 30 },
  { code: "BE1", name: "Below Expectations", points: 2, min: 11, max: 20 },
  { code: "BE2", name: "Below Expectations", points: 1, min: 0, max: 10 },
];

// The four levels are the eight levels joined in pairs.
export const FOUR_LEVELS = [
  { code: "EE", name: "Exceeding Expectations", points: 4, min: 75, max: 100 },
  { code: "ME", name: "Meeting Expectations", points: 3, min: 41, max: 74 },
  { code: "AE", name: "Approaching Expectations", points: 2, min: 21, max: 40 },
  { code: "BE", name: "Below Expectations", points: 1, min: 0, max: 20 },
];

export function levelsFor(grade) {
  return isPrePrimary(grade) || Number(grade) <= 6 ? FOUR_LEVELS : EIGHT_LEVELS;
}

// The level for a score, e.g. { code: "ME1", name: "Meeting Expectations", points: 6, ... }.
export function levelFor(score, total, grade) {
  // Rounded to 2 decimals, so 29/50 counts as 58% (not 57.999…).
  const pct = total > 0 ? Math.round((Number(score) / total) * 10000) / 100 : 0;
  return levelsFor(grade).find((l) => pct >= l.min) || levelsFor(grade).at(-1);
}

// "58–74" (the row is labelled "Score %").
export const rangeText = (l) => `${l.min}–${l.max}`;

// One line for under the examiner's table, e.g. "EE1 90–100 · EE2 75–89 · … · BE2 0–10 (score %)".
export function levelKey(grade) {
  return levelsFor(grade).map((l) => `${l.code} ${rangeText(l)}`).join(" · ") + " (score %)";
}
