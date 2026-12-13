// CBE (Competency Based Education) reference data for Kenya.
// Strands and sub-strands follow the rationalised KICD curriculum designs as closely
// as possible. CHECK AND EDIT THIS FILE against the designs you teach from — the
// generator relies on these names. Teachers can also type extra sub-strands in the app.

import { isPrePrimary } from "./grades.js";
import { SUB_STRANDS as ENG7, THEMES as ENG7_THEMES } from "./kicd/english7.js";
import { SUB_STRANDS as ENG8, THEMES as ENG8_THEMES } from "./kicd/english8.js";
import { SUB_STRANDS as ENG9, THEMES as ENG9_THEMES } from "./kicd/english9.js";
import { SUB_STRANDS as AGRI4 } from "./kicd/agriculture4.js";
import { SUB_STRANDS as SCI4 } from "./kicd/science4.js";
import { SUB_STRANDS as SCI5 } from "./kicd/science5.js";
import { SUB_STRANDS as SCI6 } from "./kicd/science6.js";
import { SUB_STRANDS as AGRI5 } from "./kicd/agriculture5.js";
import { SUB_STRANDS as CA4 } from "./kicd/creativearts4.js";
import { SUB_STRANDS as CRA1 } from "./kicd/creative1.js";
import { SUB_STRANDS as CRA2 } from "./kicd/creative2.js";
import { SUB_STRANDS as ENV1 } from "./kicd/environmental1.js";
import { SUB_STRANDS as ENV2 } from "./kicd/environmental2.js";
import { SUB_STRANDS as AGRI6 } from "./kicd/agriculture6.js";
import { SUB_STRANDS as CA5 } from "./kicd/creativearts5.js";
import { SUB_STRANDS as CRA3 } from "./kicd/creative3.js";
import { SUB_STRANDS as ENV3 } from "./kicd/environmental3.js";
import { SUB_STRANDS as MATH1L } from "./kicd/maths1.js";
import { SUB_STRANDS as MATH2L } from "./kicd/maths2.js";
import { SUB_STRANDS as MATH3L } from "./kicd/maths3.js";
import { SUB_STRANDS as MATH4 } from "./kicd/maths4.js";
import { SUB_STRANDS as MATH5 } from "./kicd/maths5.js";
import { SUB_STRANDS as MATH6 } from "./kicd/maths6.js";
import { SUB_STRANDS as CRE1L } from "./kicd/cre1.js";
import { SUB_STRANDS as CRE2L } from "./kicd/cre2.js";
import { SUB_STRANDS as CRE3L } from "./kicd/cre3.js";
import { SUB_STRANDS as IRE3L } from "./kicd/ire3.js";
import { SUB_STRANDS as AGRI7 } from "./kicd/agriculture7.js";
import { SUB_STRANDS as AGRI8 } from "./kicd/agriculture8.js";
import { SUB_STRANDS as AGRI9 } from "./kicd/agriculture9.js";
import { SUB_STRANDS as CA6 } from "./kicd/creativearts6.js";
import { SUB_STRANDS as CAS7 } from "./kicd/creativearts7.js";
import { SUB_STRANDS as CAS8 } from "./kicd/creativearts8.js";
import { SUB_STRANDS as CAS9 } from "./kicd/creativearts9.js";
import { SUB_STRANDS as CRE4 } from "./kicd/cre4.js";
import { SUB_STRANDS as CRE5 } from "./kicd/cre5.js";
import { SUB_STRANDS as CRE6 } from "./kicd/cre6.js";
import { SUB_STRANDS as CRE7 } from "./kicd/cre7.js";
import { SUB_STRANDS as CRE8 } from "./kicd/cre8.js";
import { SUB_STRANDS as CRE9 } from "./kicd/cre9.js";
import { SUB_STRANDS as HRE7 } from "./kicd/hre7.js";
import { SUB_STRANDS as HRE8 } from "./kicd/hre8.js";
import { SUB_STRANDS as HRE9 } from "./kicd/hre9.js";
import { SUB_STRANDS as SCI7 } from "./kicd/science7.js";
import { SUB_STRANDS as SCI8 } from "./kicd/science8.js";
import { SUB_STRANDS as SCI9 } from "./kicd/science9.js";
import { SUB_STRANDS as IRE7 } from "./kicd/ire7.js";
import { SUB_STRANDS as IRE8 } from "./kicd/ire8.js";
import { SUB_STRANDS as IRE9 } from "./kicd/ire9.js";
import { SUB_STRANDS as IRE4 } from "./kicd/ire4.js";
import { SUB_STRANDS as IRE5 } from "./kicd/ire5.js";
import { SUB_STRANDS as IL7, THEMES as IL7_THEMES, LANGUAGES } from "./kicd/indigenous7.js";
import { SUB_STRANDS as IL4, THEMES as IL4_THEMES } from "./kicd/indigenous4.js";
import { SUB_STRANDS as IL5, THEMES as IL5_THEMES } from "./kicd/indigenous5.js";
import { SUB_STRANDS as IL6, THEMES as IL6_THEMES } from "./kicd/indigenous6.js";
import { SUB_STRANDS as IL8, THEMES as IL8_THEMES } from "./kicd/indigenous8.js";
import { SUB_STRANDS as IL9, THEMES as IL9_THEMES } from "./kicd/indigenous9.js";
import { SUB_STRANDS as AR7, THEMES as AR7_THEMES } from "./kicd/arabic7.js";
import { SUB_STRANDS as AR8, THEMES as AR8_THEMES } from "./kicd/arabic8.js";
import { SUB_STRANDS as FR7, THEMES as FR7_THEMES } from "./kicd/french7.js";
import { SUB_STRANDS as FR8, THEMES as FR8_THEMES } from "./kicd/french8.js";
import { SUB_STRANDS as FR9, THEMES as FR9_THEMES } from "./kicd/french9.js";
import { SUB_STRANDS as DE7, THEMES as DE7_THEMES } from "./kicd/german7.js";
import { SUB_STRANDS as DE8, THEMES as DE8_THEMES } from "./kicd/german8.js";
import { SUB_STRANDS as DE9, THEMES as DE9_THEMES } from "./kicd/german9.js";
import { SUB_STRANDS as ZH7, THEMES as ZH7_THEMES } from "./kicd/mandarin7.js";
import { SUB_STRANDS as ZH8, THEMES as ZH8_THEMES } from "./kicd/mandarin8.js";
import { SUB_STRANDS as ZH9, THEMES as ZH9_THEMES } from "./kicd/mandarin9.js";
import { SUB_STRANDS as KIS7, THEMES as KIS7_THEMES } from "./kicd/kiswahili7.js";
import { SUB_STRANDS as KIS8, THEMES as KIS8_THEMES } from "./kicd/kiswahili8.js";
import { SUB_STRANDS as KIS9, THEMES as KIS9_THEMES } from "./kicd/kiswahili9.js";
import * as PP1 from "./kicd/pp1.js";
import * as PP2 from "./kicd/pp2.js";
import { SUB_STRANDS as KIS1L, THEMES as KIS1L_THEMES } from "./kicd/kiswahili1.js";
import { SUB_STRANDS as ENG1L, THEMES as ENG1L_THEMES } from "./kicd/english1.js";
import { SUB_STRANDS as ENG2L, THEMES as ENG2L_THEMES } from "./kicd/english2.js";
import { SUB_STRANDS as ENG3L, THEMES as ENG3L_THEMES } from "./kicd/english3.js";
import { SUB_STRANDS as ENG4, THEMES as ENG4_THEMES } from "./kicd/english4.js";
import { SUB_STRANDS as ENG5, THEMES as ENG5_THEMES } from "./kicd/english5.js";
import { SUB_STRANDS as ENG6, THEMES as ENG6_THEMES } from "./kicd/english6.js";
import { SUB_STRANDS as KIS4, THEMES as KIS4_THEMES } from "./kicd/kiswahili4.js";
import { SUB_STRANDS as KIS5, THEMES as KIS5_THEMES } from "./kicd/kiswahili5.js";
import { SUB_STRANDS as KIS6, THEMES as KIS6_THEMES } from "./kicd/kiswahili6.js";
import { SUB_STRANDS as IL1L, THEMES as IL1L_THEMES } from "./kicd/indigenous1.js";
import { SUB_STRANDS as KIS2L, THEMES as KIS2L_THEMES } from "./kicd/kiswahili2.js";
import { SUB_STRANDS as KIS3L, THEMES as KIS3L_THEMES } from "./kicd/kiswahili3.js";
import { SUB_STRANDS as MATH7 } from "./kicd/maths7.js";
import { SUB_STRANDS as MATH8 } from "./kicd/maths8.js";
import { SUB_STRANDS as MATH9 } from "./kicd/maths9.js";
import { SUB_STRANDS as PTS7 } from "./kicd/pts7.js";
import { SUB_STRANDS as PTS8 } from "./kicd/pts8.js";
import { SUB_STRANDS as PTS9 } from "./kicd/pts9.js";
import { SUB_STRANDS as SST7 } from "./kicd/sst7.js";
import { SUB_STRANDS as SST4 } from "./kicd/sst4.js";
import { SUB_STRANDS as SST5 } from "./kicd/sst5.js";
import { SUB_STRANDS as SST6 } from "./kicd/sst6.js";
import { SUB_STRANDS as SST8 } from "./kicd/sst8.js";
import { SUB_STRANDS as SST9 } from "./kicd/sst9.js";

// Sub-strand labels start with the KICD code, e.g. "1.1.1 Conversational Skills: Polite Language".
function subLabel(r) {
  return `${r.code} ${r.name}${r.focus ? ` (${r.focus})` : ""}`;
}

// English Grades 7, 8 and 9 by strand, as in the KICD designs. Each theme has one sub-strand in each
// strand; reading comes twice (x.2.1 is Reading 1, x.4.1 is Reading 2).
const ENG7_STRANDS = [
  { strand: "Listening and Speaking", n: 1 },
  { strand: "Reading 1", n: 2 },
  { strand: "Reading 2", n: 4 },
  { strand: "Grammar in Use", n: 3 },
  { strand: "Writing", n: 5 },
];

function englishStrands(list) {
  return ENG7_STRANDS.map(({ strand, n }) => ({
    strand,
    subStrands: list.filter((r) => r.code.split(".")[1] === String(n)).map(subLabel),
  }));
}

// Other designs: strands in the order they appear in the design.
function byStrand(list) {
  const strands = [...new Set(list.map((r) => r.strand))];
  return strands.map((strand) => ({ strand, subStrands: list.filter((r) => r.strand === strand).map(subLabel) }));
}

// Specific learning outcomes from the KICD designs we have transcribed, by area and grade.
const OUTCOMES = {
  // Pre-primary: the 2017 PP1 and PP2 designs for now (see lib/kicd/pp1.js and pp2.js).
  "Language Activities": { PP1: { list: PP1.LANGUAGE }, PP2: { list: PP2.LANGUAGE } },
  "Mathematical Activities": { PP1: { list: PP1.MATHS }, PP2: { list: PP2.MATHS }, 1: { list: MATH1L }, 2: { list: MATH2L }, 3: { list: MATH3L } },
  "Creative Activities": { PP1: { list: PP1.CREATIVE }, PP2: { list: PP2.CREATIVE }, 1: { list: CRA1 }, 2: { list: CRA2 }, 3: { list: CRA3 } },
  "Environmental Activities": { PP1: { list: PP1.ENVIRONMENTAL }, PP2: { list: PP2.ENVIRONMENTAL }, 1: { list: ENV1 }, 2: { list: ENV2 }, 3: { list: ENV3 } },
  English: { 4: { list: ENG4, themes: ENG4_THEMES }, 5: { list: ENG5, themes: ENG5_THEMES }, 6: { list: ENG6, themes: ENG6_THEMES }, 7: { list: ENG7, themes: ENG7_THEMES }, 8: { list: ENG8, themes: ENG8_THEMES }, 9: { list: ENG9, themes: ENG9_THEMES } },
  Kiswahili: { 4: { list: KIS4, themes: KIS4_THEMES }, 5: { list: KIS5, themes: KIS5_THEMES }, 6: { list: KIS6, themes: KIS6_THEMES }, 7: { list: KIS7, themes: KIS7_THEMES }, 8: { list: KIS8, themes: KIS8_THEMES }, 9: { list: KIS9, themes: KIS9_THEMES } },
  "English Activities": { 1: { list: ENG1L, themes: ENG1L_THEMES }, 2: { list: ENG2L, themes: ENG2L_THEMES }, 3: { list: ENG3L, themes: ENG3L_THEMES } },
  "Religious Education Activities (CRE)": { 1: { list: CRE1L }, 2: { list: CRE2L }, 3: { list: CRE3L } },
  "Religious Education Activities (IRE)": { 3: { list: IRE3L } },
  "Indigenous Language Activities": { 1: { list: IL1L, themes: IL1L_THEMES } },
  "Kiswahili Activities": { 1: { list: KIS1L, themes: KIS1L_THEMES }, 2: { list: KIS2L, themes: KIS2L_THEMES }, 3: { list: KIS3L, themes: KIS3L_THEMES } },
  Mathematics: { 4: { list: MATH4 }, 5: { list: MATH5 }, 6: { list: MATH6 }, 7: { list: MATH7 }, 8: { list: MATH8 }, 9: { list: MATH9 } },
  "Pre-Technical Studies": { 7: { list: PTS7 }, 8: { list: PTS8 }, 9: { list: PTS9 } },
  "Social Studies": { 4: { list: SST4 }, 5: { list: SST5 }, 6: { list: SST6 }, 7: { list: SST7 }, 8: { list: SST8 }, 9: { list: SST9 } },
  "Science and Technology": { 4: { list: SCI4 }, 5: { list: SCI5 }, 6: { list: SCI6 } },
  "Agriculture and Nutrition": { 4: { list: AGRI4 }, 5: { list: AGRI5 }, 6: { list: AGRI6 } },
  Agriculture: { 7: { list: AGRI7 }, 8: { list: AGRI8 }, 9: { list: AGRI9 } },
  "Creative Arts": { 4: { list: CA4 }, 5: { list: CA5 }, 6: { list: CA6 } },
  "Creative Arts and Sports": { 7: { list: CAS7 }, 8: { list: CAS8 }, 9: { list: CAS9 } },
  "Christian Religious Education": { PP1: { list: PP1.CRE }, PP2: { list: PP2.CRE }, 4: { list: CRE4 }, 5: { list: CRE5 }, 6: { list: CRE6 }, 7: { list: CRE7 }, 8: { list: CRE8 }, 9: { list: CRE9 } },
  "Hindu Religious Education": { PP1: { list: PP1.HRE }, PP2: { list: PP2.HRE }, 7: { list: HRE7 }, 8: { list: HRE8 }, 9: { list: HRE9 } },
  "Integrated Science": { 7: { list: SCI7 }, 8: { list: SCI8 }, 9: { list: SCI9 } },
  "Islamic Religious Education": { PP1: { list: PP1.IRE }, PP2: { list: PP2.IRE }, 4: { list: IRE4 }, 5: { list: IRE5 }, 7: { list: IRE7 }, 8: { list: IRE8 }, 9: { list: IRE9 } },
  "Indigenous Language": { 4: { list: IL4, themes: IL4_THEMES }, 5: { list: IL5, themes: IL5_THEMES }, 6: { list: IL6, themes: IL6_THEMES }, 7: { list: IL7, themes: IL7_THEMES }, 8: { list: IL8, themes: IL8_THEMES }, 9: { list: IL9, themes: IL9_THEMES } },
  Arabic: { 7: { list: AR7, themes: AR7_THEMES }, 8: { list: AR8, themes: AR8_THEMES } },
  French: { 7: { list: FR7, themes: FR7_THEMES }, 8: { list: FR8, themes: FR8_THEMES }, 9: { list: FR9, themes: FR9_THEMES } },
  German: { 7: { list: DE7, themes: DE7_THEMES }, 8: { list: DE8, themes: DE8_THEMES }, 9: { list: DE9, themes: DE9_THEMES } },
  Mandarin: { 7: { list: ZH7, themes: ZH7_THEMES }, 8: { list: ZH8, themes: ZH8_THEMES }, 9: { list: ZH9, themes: ZH9_THEMES } },
};

// True when we have the full KICD design (sub-strands and learning outcomes) for this grade.
export function hasDesign(area, grade) {
  return Boolean(OUTCOMES[area]?.[grade]);
}

// The outcomes for one selected sub-strand, or null if we don't have them yet.
export function outcomesFor(area, grade, subStrand) {
  const d = OUTCOMES[area]?.[grade];
  const code = String(subStrand || "").match(/^(\d+(?:\.\d+)+)\s/)?.[1];
  const r = d && code ? d.list.find((x) => x.code === code) : null;
  if (!r) return null;
  // The theme is only a topic for passages and examples, e.g. "Land Travel".
  const topic = d.themes?.[r.theme - 1]?.replace(/^[\d.]+\s*/, "");
  return { ...r, topic };
}

export const STAGES = [
  { id: "pp", name: "Pre-Primary", grades: ["PP1", "PP2"] },
  { id: "lower", name: "Lower Primary", grades: [1, 2, 3] },
  { id: "upper", name: "Upper Primary", grades: [4, 5, 6] },
  { id: "jss", name: "Junior School", grades: [7, 8, 9] },
  { id: "sss", name: "Senior School", grades: [10, 11, 12] },
];

export { isPrePrimary, gradeName, gradeChip } from "./grades.js";

export const LEARNING_AREAS = {
  // Names and order as in the 2024 PP1 design (Fredrick sent its first pages, Dec 2026).
  pp: [
    "Language Activities", "Mathematical Activities", "Creative Activities", "Environmental Activities",
    "Christian Religious Education", "Hindu Religious Education", "Islamic Religious Education",
  ],
  lower: [
    "English Activities", "Kiswahili Activities", "Mathematical Activities",
    "Environmental Activities", "Creative Activities", "Religious Education Activities (CRE)",
    "Religious Education Activities (IRE)", "Indigenous Language Activities",
  ],
  upper: [
    "English", "Kiswahili", "Mathematics", "Science and Technology",
    "Agriculture and Nutrition", "Social Studies", "Creative Arts",
    "Christian Religious Education", "Islamic Religious Education", "Indigenous Language",
  ],
  jss: [
    "English", "Kiswahili", "Mathematics", "Integrated Science",
    "Pre-Technical Studies", "Agriculture", "Social Studies",
    "Creative Arts and Sports", "Christian Religious Education", "Islamic Religious Education",
    "Hindu Religious Education", "Indigenous Language", "Arabic", "French", "German", "Mandarin",
  ],
  sss: [
    "English", "Kiswahili", "Core Mathematics", "Essential Mathematics", "Biology",
    "Chemistry", "Physics", "Agriculture", "Computer Studies", "Business Studies",
    "History and Citizenship", "Geography", "Christian Religious Education",
    "Literature in English", "Community Service Learning", "Physical Education",
  ],
};

// STRANDS[learningArea][grade] = [{ strand, subStrands: [] }]
export const STRANDS = {
  // Pre-primary: the 2017 PP1 and PP2 designs for now.
  "Language Activities": { PP1: byStrand(PP1.LANGUAGE), PP2: byStrand(PP2.LANGUAGE) },
  "Mathematical Activities": { PP1: byStrand(PP1.MATHS), PP2: byStrand(PP2.MATHS), 1: byStrand(MATH1L), 2: byStrand(MATH2L), 3: byStrand(MATH3L) },
  "Religious Education Activities (CRE)": { 1: byStrand(CRE1L), 2: byStrand(CRE2L), 3: byStrand(CRE3L) },
  "Religious Education Activities (IRE)": { 3: byStrand(IRE3L) },
  "Creative Activities": { PP1: byStrand(PP1.CREATIVE), PP2: byStrand(PP2.CREATIVE), 1: byStrand(CRA1), 2: byStrand(CRA2), 3: byStrand(CRA3) },
  "Environmental Activities": { PP1: byStrand(PP1.ENVIRONMENTAL), PP2: byStrand(PP2.ENVIRONMENTAL), 1: byStrand(ENV1), 2: byStrand(ENV2), 3: byStrand(ENV3) },
  // Optional foreign languages. Grades 7 and 8 are loaded so far.
  Arabic: { 7: byStrand(AR7), 8: byStrand(AR8) },
  French: { 7: byStrand(FR7), 8: byStrand(FR8), 9: byStrand(FR9) },
  German: { 7: byStrand(DE7), 8: byStrand(DE8), 9: byStrand(DE9) },
  Mandarin: { 7: byStrand(ZH7), 8: byStrand(ZH8), 9: byStrand(ZH9) },
  // Hindu Religious Education: Grades 7 and 8 are loaded so far.
  "Hindu Religious Education": { PP1: byStrand(PP1.HRE), PP2: byStrand(PP2.HRE), 7: byStrand(HRE7), 8: byStrand(HRE8), 9: byStrand(HRE9) },
  // Islamic Religious Education: Grades 7 and 8 are loaded so far.
  "Islamic Religious Education": { PP1: byStrand(PP1.IRE), PP2: byStrand(PP2.IRE), 4: byStrand(IRE4), 5: byStrand(IRE5), 7: byStrand(IRE7), 8: byStrand(IRE8), 9: byStrand(IRE9) },
  // Indigenous Language: one design for every language; the teacher picks the language. Grades 7 and 8 so far.
  "Indigenous Language": { 4: byStrand(IL4), 5: byStrand(IL5), 6: byStrand(IL6), 7: byStrand(IL7), 8: byStrand(IL8), 9: byStrand(IL9) },
  English: {
    4: byStrand(ENG4),
    5: byStrand(ENG5),
    6: byStrand(ENG6),
    7: englishStrands(ENG7),
    8: englishStrands(ENG8),
    9: englishStrands(ENG9),
  },
  Mathematics: {
    4: byStrand(MATH4),
    5: byStrand(MATH5),
    6: byStrand(MATH6),
    7: byStrand(MATH7),
    8: byStrand(MATH8),
    9: byStrand(MATH9),
  },
  "Integrated Science": {
    7: byStrand(SCI7),
    8: byStrand(SCI8),
    9: byStrand(SCI9),
  },
  "Pre-Technical Studies": {
    7: byStrand(PTS7),
    8: byStrand(PTS8),
    9: byStrand(PTS9),
  },
  "Creative Arts": { 4: byStrand(CA4), 5: byStrand(CA5), 6: byStrand(CA6) },
  "Creative Arts and Sports": {
    7: byStrand(CAS7),
    8: byStrand(CAS8),
    9: byStrand(CAS9),
  },
  "Social Studies": {
    4: byStrand(SST4),
    5: byStrand(SST5),
    6: byStrand(SST6),
    7: byStrand(SST7),
    8: byStrand(SST8),
    9: byStrand(SST9),
  },
  "Science and Technology": { 4: byStrand(SCI4), 5: byStrand(SCI5), 6: byStrand(SCI6) },
  "Agriculture and Nutrition": { 4: byStrand(AGRI4), 5: byStrand(AGRI5), 6: byStrand(AGRI6) },
  Agriculture: {
    7: byStrand(AGRI7),
    8: byStrand(AGRI8),
    9: byStrand(AGRI9),
  },
  "English Activities": { 1: byStrand(ENG1L), 2: byStrand(ENG2L), 3: byStrand(ENG3L) },
  "Indigenous Language Activities": { 1: byStrand(IL1L) },
  "Kiswahili Activities": {
    1: byStrand(KIS1L),
    2: byStrand(KIS2L),
    3: byStrand(KIS3L),
  },
  Kiswahili: {
    4: byStrand(KIS4),
    5: byStrand(KIS5),
    6: byStrand(KIS6),
    7: byStrand(KIS7),
    8: byStrand(KIS8),
    9: byStrand(KIS9),
  },
  "Christian Religious Education": {
    PP1: byStrand(PP1.CRE),
    PP2: byStrand(PP2.CRE),
    4: byStrand(CRE4),
    5: byStrand(CRE5),
    6: byStrand(CRE6),
    7: byStrand(CRE7),
    8: byStrand(CRE8),
    9: byStrand(CRE9),
  },
};

export const CORE_COMPETENCIES = [
  "Communication and Collaboration",
  "Critical Thinking and Problem Solving",
  "Imagination and Creativity",
  "Citizenship",
  "Digital Literacy",
  "Learning to Learn",
  "Self-Efficacy",
];

export const CORE_VALUES = [
  "Love", "Responsibility", "Respect", "Unity", "Peace", "Patriotism", "Social Justice", "Integrity",
];

export const BLOOMS = [
  { id: "Remembering", hint: "recall facts" },
  { id: "Understanding", hint: "explain ideas" },
  { id: "Applying", hint: "use in new situations" },
  { id: "Analysing", hint: "draw connections" },
  { id: "Evaluating", hint: "justify a stand" },
  { id: "Creating", hint: "produce original work" },
];

// Difficulty index p = proportion of learners expected to answer correctly.
export const DIFFICULTY = [
  { id: "easy", label: "Easy", p: "0.70 – 0.90" },
  { id: "moderate", label: "Moderate", p: "0.40 – 0.70" },
  { id: "difficult", label: "Difficult", p: "0.20 – 0.40" },
  { id: "balanced", label: "Balanced mix", p: "30% easy · 50% moderate · 20% difficult" },
];

export function stageOfGrade(grade) {
  const key = isPrePrimary(grade) ? String(grade).toUpperCase() : Number(grade);
  return STAGES.find((s) => s.grades.includes(key)) || STAGES[3];
}

export function strandsFor(area, grade) {
  return STRANDS[area]?.[grade] || [];
}

// The sub-strands taught by the end of a term, for a full paper (Fredrick, Dec 2026). The designs do not say which
// term a sub-strand belongs to, so the year is taken in teaching order: Term 1 is about the first third, Term 2 the
// first two thirds, Term 3 the whole year. Language designs go theme by theme (each theme has a sub-strand in every
// strand), so for them whole themes are counted.
export function topicsUpTo(area, grade, term) {
  const all = strandsFor(area, grade).flatMap((s) => s.subStrands.map((subStrand) => ({ grade, strand: s.strand, subStrand })));
  const t = Math.min(3, Math.max(1, Number(term) || 3));
  if (t === 3 || !all.length) return all;
  const codeOf = (x) => String(x || "").match(/^(\d+(?:\.\d+)+)\s/)?.[1];
  const d = OUTCOMES[area]?.[grade];
  if (d?.themes?.length && d.list.some((r) => r.theme)) {
    const maxTheme = Math.ceil((d.themes.length * t) / 3);
    const keep = new Set(d.list.filter((r) => r.theme <= maxTheme).map((r) => r.code));
    const out = all.filter((x) => keep.has(codeOf(x.subStrand)));
    if (out.length) return out;
  }
  const order = d ? new Map(d.list.map((r, i) => [r.code, i])) : null;
  const sorted = order ? [...all].sort((a, b) => (order.get(codeOf(a.subStrand)) ?? 1e9) - (order.get(codeOf(b.subStrand)) ?? 1e9)) : all;
  return sorted.slice(0, Math.max(1, Math.ceil((sorted.length * t) / 3)));
}

// Indigenous Language: the teacher picks which Kenyan language the paper is in.
export const INDIGENOUS = "Indigenous Language";
// Grades 1-3 call it "Indigenous Language Activities"; both get the language box and are written in that language.
export const isIndigenous = (area) => area === INDIGENOUS || area === "Indigenous Language Activities";
export const INDIGENOUS_LANGUAGES = LANGUAGES;
export const cleanLanguage = (s) => String(s || "").replace(/[^\p{L}\s()'’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
// The subject as shown on the paper, e.g. "Indigenous Language (Ekegusii)".
export function areaLabel(c) {
  const lang = isIndigenous(c?.learningArea) ? cleanLanguage(c.language) : "";
  return lang ? `${c.learningArea} (${lang})` : c?.learningArea || "";
}
