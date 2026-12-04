// Sample questions used when no ANTHROPIC_API_KEY is set (demo mode),
// so the whole app can be tried without spending API credit.
const MCQ_BANK = [
  { stem: "In the figure below, triangle ABC is right-angled at B. What is the length of side AC?", figure: { type: "triangle", lengths: { AB: 6, BC: 8, CA: 10 }, sideLabels: { AB: "6 cm", BC: "8 cm", CA: "x" }, rightAngle: "B" }, options: ["10 cm", "14 cm", "12 cm", "7 cm"], answer: "A", explanation: "By Pythagoras: x² = 6² + 8² = 100, so x = 10 cm." },
  { stem: "The bar graph below shows bags of maize harvested on Mzee Kamau's farm. In which year was the harvest highest?", figure: { type: "bar_chart", title: "Bags of maize harvested", categories: ["2021", "2022", "2023", "2024"], values: [12, 18, 9, 22], xLabel: "Year", yLabel: "Bags" }, options: ["2021", "2022", "2023", "2024"], answer: "D", explanation: "The tallest bar is 2024 (22 bags)." },
  { stem: "Which of the following words is spelt correctly in British English?", options: ["Color", "Colour", "Colur", "Collor"], answer: "B", explanation: "British English uses the -our ending: colour." },
  { stem: "Wanjiru ___ to school every morning before the bell rings.", options: ["walk", "walking", "walks", "walked to"], answer: "C", explanation: "A singular subject in the simple present takes -s: walks." },
  { stem: "Choose the word that is a noun in this sentence: 'The farmer sold his maize at Kakamega market.'", options: ["sold", "his", "farmer", "at"], answer: "C", explanation: "'Farmer' names a person, so it is a noun." },
  { stem: "Which punctuation mark should end this sentence: 'What time does the matatu leave'", options: ["Full stop", "Question mark", "Comma", "Exclamation mark"], answer: "B", explanation: "It is a direct question." },
  { stem: "Otieno saved Ksh 450 in March and Ksh 375 in April. How much did he save altogether?", options: ["Ksh 725", "Ksh 825", "Ksh 815", "Ksh 925"], answer: "B", explanation: "450 + 375 = 825." },
  { stem: "Which of these shows respect when listening to a speaker in class?", options: ["Interrupting to give your view", "Looking away and chatting", "Maintaining eye contact and waiting for your turn", "Laughing at mistakes"], answer: "C", explanation: "Good listeners keep eye contact and take turns." },
];

const STRUCTURED_BANK = [
  {
    stem: "The table below shows the cost of buying exercise books at a school shop.",
    figure: { type: "table", headers: ["Number of books", "1", "2", "3", "4"], rows: [["Cost (Ksh)", "40", "80", "120", "160"]] },
    parts: [
      { text: "What is the cost of one exercise book?", marks: 1, answer: "Ksh 40 (1)." },
      { text: "On the grid provided, plot the points from the table and join them with a straight line. Use the number of books on the x-axis.", marks: 4, answer: "Suitable scale on both axes (1); all four points plotted correctly (2); straight line drawn through the points (1).", answerSpace: "grid", spaceSize: "m", answerFigure: { type: "coordinate_grid", xMin: 0, xMax: 5, yMin: 0, yMax: 8, xLabel: "Books", yLabel: "Cost (×20 Ksh)", points: [{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 6 }, { x: 4, y: 8 }], lines: [{ m: 2, c: 0 }] } },
      { text: "Use your graph to find the cost of 5 books.", marks: 2, answer: "Ksh 200 — reading from extended line (1), correct value (1)." },
      { text: "Sketch a cuboid-shaped box that could hold the books and label its length, width and height.", marks: 3, answer: "Cuboid drawn with hidden edges or clear 3D form (1); three dimensions labelled (1); realistic proportions (1).", answerSpace: "dots", spaceSize: "s" },
    ],
  },
  {
    stem: "Read the passage below and answer the questions that follow.\n\nAmani's school started a tree-planting club. Every Friday, members water the seedlings and record how tall they have grown. Last term, the club planted 120 seedlings, and 96 of them survived.",
    parts: [
      { text: "What does the tree-planting club do every Friday?", marks: 2, answer: "Water the seedlings (1) and record how tall they have grown (1)." },
      { text: "How many seedlings did not survive?", marks: 2, answer: "120 − 96 = 24 seedlings (working 1, answer 1)." },
      { text: "Give two reasons why planting trees is important to a community.", marks: 2, answer: "Any two: provide shade; prevent soil erosion; attract rain; provide fruit/timber; clean air (1 mark each)." },
      { text: "Suggest one way the club can increase the number of seedlings that survive.", marks: 2, answer: "Any one well explained: mulching; regular watering; fencing; planting at the start of the rains (2 marks for a clear, explained point)." },
      { text: "Which core value is shown by the club members? Explain.", marks: 2, answer: "Responsibility (1) — they care for the environment / look after the seedlings (1). Accept Unity with a valid explanation." },
    ],
  },
  {
    stem: "Your class wants to write to the head teacher asking for permission to hold a reading day.",
    parts: [
      { text: "Name the type of letter you would write.", marks: 1, answer: "Formal / official letter (1)." },
      { text: "State two features that must appear in this type of letter.", marks: 2, answer: "Any two: writer's address; date; recipient's address; salutation 'Dear Sir/Madam'; subject/heading; formal closing 'Yours faithfully' (1 each)." },
      { text: "Write a suitable heading for the letter.", marks: 2, answer: "e.g. 'RE: REQUEST TO HOLD A READING DAY' — relevant (1), correctly formatted in capitals/underlined (1)." },
      { text: "Write two sentences explaining why a reading day would help learners.", marks: 5, answer: "Content (2), grammar and punctuation (2), British spelling (1)." },
    ],
  },
];

export function mockQuestions(kind, count, marks, config) {
  const topics = config?.topics?.length ? config.topics : [{ strand: "General", subStrand: "General" }];
  const bank = kind === "mcq" ? MCQ_BANK : STRUCTURED_BANK;
  const diffs = ["easy", "moderate", "difficult"];
  return Array.from({ length: count }, (_, i) => {
    const t = topics[i % topics.length];
    const q = JSON.parse(JSON.stringify(bank[i % bank.length]));
    return {
      ...q,
      strand: t.strand,
      subStrand: t.subStrand,
      bloom: ["Remembering", "Understanding", "Applying"][i % 3],
      competency: config?.competencies?.[i % (config.competencies.length || 1)] || "Critical Thinking and Problem Solving",
      value: config?.values?.[0] || "",
      difficulty: diffs[i % 3],
    };
  });
}
