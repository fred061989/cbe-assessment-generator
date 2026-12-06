// CBE (Competency Based Education) reference data for Kenya.
// Strands and sub-strands follow the rationalised KICD curriculum designs as closely
// as possible. CHECK AND EDIT THIS FILE against the designs you teach from — the
// generator relies on these names. Teachers can also type extra sub-strands in the app.

import { SUB_STRANDS as ENG7, THEMES as ENG7_THEMES } from "./kicd/english7.js";
import { SUB_STRANDS as AGRI7 } from "./kicd/agriculture7.js";
import { SUB_STRANDS as CAS7 } from "./kicd/creativearts7.js";
import { SUB_STRANDS as CRE7 } from "./kicd/cre7.js";
import { SUB_STRANDS as HRE7 } from "./kicd/hre7.js";
import { SUB_STRANDS as SCI7 } from "./kicd/science7.js";
import { SUB_STRANDS as IRE7 } from "./kicd/ire7.js";
import { SUB_STRANDS as IL7, THEMES as IL7_THEMES, LANGUAGES } from "./kicd/indigenous7.js";
import { SUB_STRANDS as AR7, THEMES as AR7_THEMES } from "./kicd/arabic7.js";
import { SUB_STRANDS as FR7, THEMES as FR7_THEMES } from "./kicd/french7.js";
import { SUB_STRANDS as DE7, THEMES as DE7_THEMES } from "./kicd/german7.js";

// Sub-strand labels start with the KICD code, e.g. "1.1.1 Conversational Skills: Polite Language".
function subLabel(r) {
  return `${r.code} ${r.name}${r.focus ? ` (${r.focus})` : ""}`;
}

// English Grade 7 by strand, as in the KICD design. Each theme has one sub-strand in each
// strand; reading comes twice (x.2.1 is Reading 1, x.4.1 is Reading 2).
const ENG7_STRANDS = [
  { strand: "Listening and Speaking", n: 1 },
  { strand: "Reading 1", n: 2 },
  { strand: "Reading 2", n: 4 },
  { strand: "Grammar in Use", n: 3 },
  { strand: "Writing", n: 5 },
];

function english7Strands() {
  return ENG7_STRANDS.map(({ strand, n }) => ({
    strand,
    subStrands: ENG7.filter((r) => r.code.split(".")[1] === String(n)).map(subLabel),
  }));
}

// Other designs: strands in the order they appear in the design.
function byStrand(list) {
  const strands = [...new Set(list.map((r) => r.strand))];
  return strands.map((strand) => ({ strand, subStrands: list.filter((r) => r.strand === strand).map(subLabel) }));
}

// Specific learning outcomes from the KICD designs we have transcribed, by area and grade.
const OUTCOMES = {
  English: { 7: { list: ENG7, themes: ENG7_THEMES } },
  Agriculture: { 7: { list: AGRI7 } },
  "Creative Arts and Sports": { 7: { list: CAS7 } },
  "Christian Religious Education": { 7: { list: CRE7 } },
  "Hindu Religious Education": { 7: { list: HRE7 } },
  "Integrated Science": { 7: { list: SCI7 } },
  "Islamic Religious Education": { 7: { list: IRE7 } },
  "Indigenous Language": { 7: { list: IL7, themes: IL7_THEMES } },
  Arabic: { 7: { list: AR7, themes: AR7_THEMES } },
  French: { 7: { list: FR7, themes: FR7_THEMES } },
  German: { 7: { list: DE7, themes: DE7_THEMES } },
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
  { id: "lower", name: "Lower Primary", grades: [1, 2, 3] },
  { id: "upper", name: "Upper Primary", grades: [4, 5, 6] },
  { id: "jss", name: "Junior School", grades: [7, 8, 9] },
  { id: "sss", name: "Senior School", grades: [10] },
];

export const LEARNING_AREAS = {
  lower: [
    "English Activities", "Kiswahili Activities", "Mathematical Activities",
    "Environmental Activities", "Creative Activities", "Religious Education Activities (CRE)",
    "Religious Education Activities (IRE)", "Indigenous Language Activities",
  ],
  upper: [
    "English", "Kiswahili", "Mathematics", "Science and Technology",
    "Agriculture and Nutrition", "Social Studies", "Creative Arts",
    "Christian Religious Education", "Islamic Religious Education",
  ],
  jss: [
    "English", "Kiswahili", "Mathematics", "Integrated Science",
    "Pre-Technical Studies", "Agriculture", "Social Studies",
    "Creative Arts and Sports", "Christian Religious Education", "Islamic Religious Education",
    "Hindu Religious Education", "Indigenous Language", "Arabic", "French", "German",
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
  // Optional foreign languages. Only Grade 7 is loaded so far.
  Arabic: { 7: byStrand(AR7) },
  French: { 7: byStrand(FR7) },
  German: { 7: byStrand(DE7) },
  // Hindu Religious Education: only Grade 7 is loaded so far.
  "Hindu Religious Education": { 7: byStrand(HRE7) },
  // Islamic Religious Education: only Grade 7 is loaded so far.
  "Islamic Religious Education": { 7: byStrand(IRE7) },
  // Indigenous Language: one design for every language; the teacher picks the language. Only Grade 7 so far.
  "Indigenous Language": { 7: byStrand(IL7) },
  English: {
    7: english7Strands(),
    8: [
      { strand: "Listening and Speaking", subStrands: ["Pronunciation and Vocabulary", "Listening Comprehension", "Oral Literature", "Speaking Fluency", "Debating"] },
      { strand: "Reading", subStrands: ["Intensive Reading: Poems", "Intensive Reading: Short Stories", "Extensive Reading", "Reading Comprehension", "Note Making"] },
      { strand: "Grammar in Use", subStrands: ["Word Classes", "Phrases", "Tense and Aspect", "Active and Passive Voice", "Direct and Reported Speech", "Clauses"] },
      { strand: "Writing", subStrands: ["Functional Writing: Letters", "Functional Writing: Notices and Memos", "Creative Writing", "Summary Writing", "Punctuation"] },
    ],
    9: [
      { strand: "Listening and Speaking", subStrands: ["Pronunciation and Vocabulary", "Listening Comprehension", "Oral Literature: Genres", "Interviews", "Public Speaking"] },
      { strand: "Reading", subStrands: ["Intensive Reading: Plays", "Intensive Reading: Poems", "Extensive Reading", "Reading for Information and Critical Analysis", "Summary"] },
      { strand: "Grammar in Use", subStrands: ["Word Formation", "Phrases and Clauses", "Sentence Structure", "Conditionals", "Question Tags", "Concord"] },
      { strand: "Writing", subStrands: ["Functional Writing: Reports and Minutes", "Functional Writing: CV and Application Letters", "Creative Writing", "Argumentative Composition", "Editing"] },
    ],
  },
  Mathematics: {
    7: [
      { strand: "Numbers", subStrands: ["Whole Numbers", "Factors", "Fractions", "Decimals", "Squares and Square Roots"] },
      { strand: "Algebra", subStrands: ["Algebraic Expressions", "Linear Equations"] },
      { strand: "Measurements", subStrands: ["Pythagorean Relationship", "Length", "Area", "Volume and Capacity", "Time, Distance and Speed", "Temperature", "Money"] },
      { strand: "Geometry", subStrands: ["Angles", "Geometrical Constructions"] },
      { strand: "Data Handling", subStrands: ["Data Presentation and Interpretation"] },
    ],
    8: [
      { strand: "Numbers", subStrands: ["Integers", "Fractions", "Decimals", "Squares and Square Roots", "Rates, Ratio, Proportions and Percentages"] },
      { strand: "Algebra", subStrands: ["Algebraic Expressions", "Linear Equations", "Linear Inequalities"] },
      { strand: "Measurements", subStrands: ["Circles", "Area", "Money", "Volume and Capacity", "Time, Distance and Speed"] },
      { strand: "Geometry", subStrands: ["Geometrical Constructions", "Coordinates and Graphs", "Scale Drawing", "Common Solids"] },
      { strand: "Data Handling and Probability", subStrands: ["Data Interpretation", "Probability"] },
    ],
    9: [
      { strand: "Numbers", subStrands: ["Integers", "Cubes and Cube Roots", "Indices and Logarithms", "Compound Proportions and Rates of Work"] },
      { strand: "Algebra", subStrands: ["Matrices", "Equations of Straight Lines", "Linear Inequalities"] },
      { strand: "Measurements", subStrands: ["Area", "Volume of Solids", "Mass, Volume, Weight and Density", "Time, Distance and Speed", "Money"] },
      { strand: "Geometry", subStrands: ["Coordinates and Graphs", "Scale Drawing", "Similarity and Enlargement", "Trigonometry"] },
      { strand: "Data Handling and Probability", subStrands: ["Data Interpretation", "Probability"] },
    ],
  },
  "Integrated Science": {
    7: byStrand(SCI7),
    8: [
      { strand: "Mixtures, Elements and Compounds", subStrands: ["Structure of the Atom", "Metals and Alloys", "Water Hardness"] },
      { strand: "Living Things and their Environment", subStrands: ["The Cell", "Movement of Materials In and Out of the Cell", "Reproduction in Human Beings"] },
      { strand: "Force and Energy", subStrands: ["Curved Mirrors", "Waves"] },
    ],
    9: [
      { strand: "Scientific Investigation", subStrands: ["Integrated Science as a Career Pathway"] },
      { strand: "Mixtures, Elements and Compounds", subStrands: ["Classification of Elements", "Salts"] },
      { strand: "Living Things and their Environment", subStrands: ["Nutrition in Plants", "Nutrition in Animals", "Reproduction in Plants", "The Interdependence of Life"] },
      { strand: "Force and Energy", subStrands: ["Work, Energy and Power", "Heat Transfer"] },
    ],
  },
  "Pre-Technical Studies": {
    7: [
      { strand: "Foundations of Pre-Technical Studies", subStrands: ["Safety on Raised Platforms", "Handling Hazardous Substances", "Self-Exploration and Career Development"] },
      { strand: "Communication in Pre-Technical Studies", subStrands: ["Geometrical Constructions", "Visual Programming"] },
      { strand: "Materials for Production", subStrands: ["Wood", "Handling Waste Materials"] },
      { strand: "Tools and Production", subStrands: ["Holding Tools", "Driving Tools", "Project"] },
      { strand: "Entrepreneurship", subStrands: ["Financial Services", "Government and Business"] },
    ],
    8: [
      { strand: "Foundations of Pre-Technical Studies", subStrands: ["Safety in the Workshop", "Accidents and First Aid", "Career Pathways"] },
      { strand: "Communication in Pre-Technical Studies", subStrands: ["Plane Geometry", "Oblique Projection", "Visual Programming"] },
      { strand: "Materials for Production", subStrands: ["Metals", "Plastics"] },
      { strand: "Tools and Production", subStrands: ["Measuring and Marking Tools", "Cutting Tools", "Project"] },
      { strand: "Entrepreneurship", subStrands: ["Business Plan", "Savings and Investment"] },
    ],
    9: [
      { strand: "Foundations of Pre-Technical Studies", subStrands: ["Safety Signs and Symbols", "Fire Safety", "Career Planning"] },
      { strand: "Communication in Pre-Technical Studies", subStrands: ["Orthographic Projection", "Isometric Drawing", "Visual Programming"] },
      { strand: "Materials for Production", subStrands: ["Ceramics", "Composite Materials"] },
      { strand: "Tools and Production", subStrands: ["Production Processes", "Maintenance of Tools", "Project"] },
      { strand: "Entrepreneurship", subStrands: ["Marketing", "Book Keeping", "Taxation"] },
    ],
  },
  "Creative Arts and Sports": {
    7: byStrand(CAS7),
    8: [
      { strand: "Foundations of Creative Arts and Sports", subStrands: ["Careers in Creative Arts and Sports", "Safety in Creative Arts and Sports"] },
      { strand: "Creating and Performing", subStrands: ["Drawing and Painting", "Weaving and Pottery", "Kenyan Folk Songs", "Musical Instruments", "Athletics", "Ball Games", "Rhythmic Activities"] },
      { strand: "Appreciation in Creative Arts and Sports", subStrands: ["Analysis of Performance", "Kenyan Cultural Heritage"] },
    ],
    9: [
      { strand: "Foundations of Creative Arts and Sports", subStrands: ["Creative Arts and Sports as Career Pathways"] },
      { strand: "Creating and Performing", subStrands: ["Graphic Design", "Sculpture", "Music Composition", "Dance", "Athletics", "Ball Games", "Martial Arts"] },
      { strand: "Appreciation in Creative Arts and Sports", subStrands: ["Critique of Artworks and Performances", "Entrepreneurship in the Arts"] },
    ],
  },
  "Social Studies": {
    7: [
      { strand: "Social Studies and Personal Development", subStrands: ["Introduction to Social Studies", "Pathways in Social Studies"] },
      { strand: "People, Population and Relationships", subStrands: ["Human Origin", "Human Diversity", "Peace and Conflict Resolution"] },
      { strand: "Natural and Historic Built Environments", subStrands: ["Map Reading and Interpretation", "Weather and Climate", "Vegetation", "Historic Sites and Monuments"] },
      { strand: "Political Development and Governance", subStrands: ["Early Forms of Government", "Citizenship", "Human Rights"] },
    ],
    8: [
      { strand: "Social Studies and Personal Development", subStrands: ["Career Pathways in Social Studies", "Self-Awareness"] },
      { strand: "People, Population and Relationships", subStrands: ["Population Growth", "Migration", "Cultural Heritage"] },
      { strand: "Natural and Historic Built Environments", subStrands: ["The Earth and the Solar System", "Minerals and Mining", "Trade in Africa"] },
      { strand: "Political Development and Governance", subStrands: ["Colonialism in Africa", "African Nationalism", "The Constitution of Kenya"] },
    ],
    9: [
      { strand: "Social Studies and Personal Development", subStrands: ["Leadership", "Career Choices"] },
      { strand: "People, Population and Relationships", subStrands: ["Urbanisation", "Social Integration"] },
      { strand: "Natural and Historic Built Environments", subStrands: ["Industrialisation", "Transport and Communication", "Environmental Conservation"] },
      { strand: "Political Development and Governance", subStrands: ["Democracy", "Devolution", "International Relations"] },
    ],
  },
  Agriculture: {
    7: byStrand(AGRI7),
    8: [
      { strand: "Conserving our Environment", subStrands: ["Water Harvesting", "Waste Management"] },
      { strand: "Food Production Processes", subStrands: ["Crop Propagation", "Poultry Keeping", "Food Nutrients"] },
      { strand: "Hygiene Practices", subStrands: ["Food Hygiene", "Home Care"] },
      { strand: "Production Techniques", subStrands: ["Meal Planning", "Value Addition"] },
    ],
    9: [
      { strand: "Conserving our Environment", subStrands: ["Climate Change and Agriculture", "Organic Farming"] },
      { strand: "Food Production Processes", subStrands: ["Crop Protection", "Livestock Rearing", "Balanced Diet"] },
      { strand: "Hygiene Practices", subStrands: ["Consumer Education", "Garment Care"] },
      { strand: "Production Techniques", subStrands: ["Agricultural Marketing", "Food Processing"] },
    ],
  },
  Kiswahili: {
    7: [
      { strand: "Kusikiliza na Kuzungumza", subStrands: ["Matamshi Bora", "Maamkizi na Mazungumzo", "Fasihi Simulizi"] },
      { strand: "Kusoma", subStrands: ["Kusoma kwa Ufahamu", "Kusoma kwa Mapana", "Kusoma kwa Kina"] },
      { strand: "Kuandika", subStrands: ["Insha za Kiuamilifu", "Insha za Kubuni", "Imla"] },
      { strand: "Sarufi", subStrands: ["Aina za Maneno", "Ngeli za Nomino", "Nyakati", "Umoja na Wingi"] },
    ],
    8: [
      { strand: "Kusikiliza na Kuzungumza", subStrands: ["Matamshi Bora", "Mjadala", "Fasihi Simulizi"] },
      { strand: "Kusoma", subStrands: ["Kusoma kwa Ufahamu", "Kusoma kwa Mapana", "Ushairi"] },
      { strand: "Kuandika", subStrands: ["Barua Rasmi", "Insha za Kubuni", "Muhtasari"] },
      { strand: "Sarufi", subStrands: ["Aina za Maneno", "Viambishi", "Kauli za Vitenzi", "Uakifishaji"] },
    ],
    9: [
      { strand: "Kusikiliza na Kuzungumza", subStrands: ["Mahojiano", "Hotuba", "Fasihi Simulizi"] },
      { strand: "Kusoma", subStrands: ["Kusoma kwa Ufahamu", "Riwaya na Hadithi Fupi", "Ushairi"] },
      { strand: "Kuandika", subStrands: ["Kumbukumbu", "Ripoti", "Insha za Kubuni"] },
      { strand: "Sarufi", subStrands: ["Aina za Sentensi", "Uchanganuzi wa Sentensi", "Usemi Halisi na Taarifa"] },
    ],
  },
  "Christian Religious Education": {
    7: byStrand(CRE7),
    8: [
      { strand: "The Bible", subStrands: ["Old Testament Leaders", "Prophets"] },
      { strand: "The Life and Ministry of Jesus Christ", subStrands: ["Miracles of Jesus", "Parables of Jesus"] },
      { strand: "The Church", subStrands: ["Gifts of the Holy Spirit", "Christian Living"] },
    ],
    9: [
      { strand: "The Bible", subStrands: ["Covenant", "Prophets and their Messages"] },
      { strand: "The Life and Ministry of Jesus Christ", subStrands: ["Passion, Death and Resurrection", "Teachings of Jesus"] },
      { strand: "The Church", subStrands: ["Christian Ethics", "Church in Society"] },
    ],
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
  return STAGES.find((s) => s.grades.includes(Number(grade)));
}

export function strandsFor(area, grade) {
  return STRANDS[area]?.[grade] || [];
}

// Indigenous Language: the teacher picks which Kenyan language the paper is in.
export const INDIGENOUS = "Indigenous Language";
export const INDIGENOUS_LANGUAGES = LANGUAGES;
export const cleanLanguage = (s) => String(s || "").replace(/[^\p{L}\s()'’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
// The subject as shown on the paper, e.g. "Indigenous Language (Ekegusii)".
export function areaLabel(c) {
  const lang = c?.learningArea === INDIGENOUS ? cleanLanguage(c.language) : "";
  return lang ? `${c.learningArea} (${lang})` : c?.learningArea || "";
}
