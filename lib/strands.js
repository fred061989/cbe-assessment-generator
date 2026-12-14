// The strands and sub-strands for the page, from lib/strandIndex.json (made from curriculum.js at build).
// The server uses curriculum.js itself, which also has the learning outcomes.
import INDEX from "./strandIndex.json";

const designs = new Set(INDEX.designs);
export const strandsFor = (area, grade) => INDEX.strands[area]?.[grade] || [];
export const hasDesign = (area, grade) => designs.has(`${area}|${grade}`);
export const INDIGENOUS_LANGUAGES = INDEX.languages;
