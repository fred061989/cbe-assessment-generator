// The small curriculum lists the page needs at once: stages, learning areas, levels and language names.
// The full designs (strands, sub-strands, outcomes) stay in curriculum.js, which only the server loads.
import { isPrePrimary } from "./grades.js";
export { isPrePrimary, gradeName, gradeChip } from "./grades.js";

export const STAGES = [
  { id: "pp", name: "Pre-Primary", grades: ["PP1", "PP2"] },
  { id: "lower", name: "Lower Primary", grades: [1, 2, 3] },
  { id: "upper", name: "Upper Primary", grades: [4, 5, 6] },
  { id: "jss", name: "Junior School", grades: [7, 8, 9] },
  { id: "sss", name: "Senior School", grades: [10, 11, 12] },
];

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

// Indigenous Language: the teacher picks which Kenyan language the paper is in.
export const INDIGENOUS = "Indigenous Language";
// Grades 1-3 call it "Indigenous Language Activities"; both get the language box and are written in that language.
export const isIndigenous = (area) => area === INDIGENOUS || area === "Indigenous Language Activities";

export const cleanLanguage = (s) => String(s || "").replace(/[^\p{L}\s()'’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
// The subject as shown on the paper, e.g. "Indigenous Language (Ekegusii)".
export function areaLabel(c) {
  const lang = isIndigenous(c?.learningArea) ? cleanLanguage(c.language) : "";
  return lang ? `${c.learningArea} (${lang})` : c?.learningArea || "";
}
