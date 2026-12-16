// Rules by class level and subject group ("departments"), Fredrick, Dec 2026: a Grade 4 English paper and a Grade 9
// English paper need different approaches, while Grade 8 English and Grade 8 Kiswahili are set much the same way.
// A paper's rules come in three layers: the rules for every paper (generate.js), the rules for its level and group
// (here), then what is special to its subject (generate.js AREA_STYLE and the lower-grade guides).
// Every text here is fixed, so it stays in the cached part of the prompt.

import { isPrePrimary } from "./grades.js";

export function levelOf(grade) {
  if (isPrePrimary(grade)) return "pp";
  const g = Number(grade);
  if (g <= 3) return "lower";
  if (g <= 6) return "upper";
  if (g <= 9) return "junior";
  return "senior";
}

const GROUPS = [
  ["languages", /English|Kiswahili|Language|French|German|Arabic|Mandarin|Sign/i],
  ["maths", /Mathemat/i],
  ["sciences", /Science|Environmental|Agriculture/i],
  ["humanities", /Social Studies|Religious/i],
  ["technical", /Pre-Technical/i],
  ["creative", /Creative|Physical Education|Sports/i],
];
export function groupOf(area) {
  return GROUPS.find(([, re]) => re.test(String(area || "")))?.[0] || null;
}

const LEVEL_NAME = { pp: "PRE-PRIMARY", lower: "LOWER PRIMARY (GRADES 1 TO 3)", upper: "UPPER PRIMARY (GRADES 4 TO 6)", junior: "JUNIOR SCHOOL (GRADES 7 TO 9)", senior: "SENIOR SCHOOL (GRADES 10 TO 12)" };
const GROUP_NAME = { languages: "LANGUAGES", maths: "MATHEMATICS", sciences: "SCIENCES", humanities: "HUMANITIES", technical: "TECHNICAL STUDIES", creative: "CREATIVE ARTS" };

// Filled in level by level. A level and group with no text yet uses the subject rules alone.
const RULES = {
  pp: {
    creative: `Children are 4 to 6 years old. Most cannot read yet: the teacher reads every instruction aloud, and the child answers by colouring, drawing, tracing, pointing, circling or doing.
- Test early art, music and movement by doing: colour a picture, draw a simple thing in a box, trace or copy lines and patterns (straight, curved, zigzag), circle the instrument that is shaken, blown or hit, circle the child who is jumping or hopping, and say or sing (oral) a short rhyme the teacher reads.
- Share the tasks among art, music and movement. Each picture is used once, and no kind of task more than twice.
- Every picture comes from the picture list and has one clear everyday name. A drawing or colouring task gives a box and says what to draw or which colour to use.
- A task the child does aloud ends with "(oral)". At least two tasks are done by the child on the paper.
- The marking scheme says what a correct answer, drawing or colouring shows, and what the teacher looks for in an oral task.`,
    humanities: `Children are 4 to 6 years old. Most cannot read yet: the teacher reads every instruction aloud, and the child answers by pointing, saying, circling, colouring, drawing or matching.
- Test what children know about God's creation, the simple stories of their faith, prayer, and being kind, thankful and obedient at home, at school and in their place of worship.
- Use only the Bible, Qur'an, Hadith or scripture stories named for each sub-strand, told in a few easy words and told correctly. Never invent a story or a verse.
- Tasks: name or circle the right picture, match, colour, draw something God made, or say (oral) a short prayer, greeting or what a child should do. Use pictures from the picture list. Never draw God or the Prophet Muhammad (S.A.W.).
- Treat every faith and family with respect. Each part has one right answer, or for a drawing or oral task, says what the teacher looks for.
- A task the child says aloud ends with "(oral)". At least two tasks are done by the child on the paper.`,
    sciences: `Children are 4 to 6 years old. Most cannot read yet: the teacher reads every instruction aloud, and the child answers by pointing, saying, circling, colouring, drawing or matching.
- Test what children know about their world by doing: name the pictures, circle or colour the right one, match a thing to where it belongs or what it is used for, sort things (clean and dirty, safe and not safe, plants and animals), and say or draw what they do (washing hands, brushing teeth).
- Use only things a young Kenyan child sees every day: their body, family and home, food, water, plants, animals, the weather, and keeping safe. Each picture has one clear everyday name.
- Every answer is true for Kenyan children, and each part has one right answer.
- A task the child says aloud ends with "(oral)". At least two tasks are done by the child on the paper.
- The marking scheme gives the answer for each part and, for drawing, colouring and oral tasks, what the teacher looks for.`,
    maths: `Children are 4 to 6 years old. Most cannot read yet: the teacher reads every instruction aloud, and the child answers by pointing, circling, colouring, drawing, matching or writing a number.
- Numbers stay up to 10 in PP1 and up to 20 in PP2, with only the activities the chosen sub-strands name.
- Test early maths by doing: sorting and grouping (by colour, size or shape), matching and pairing, ordering (smallest to biggest), patterns to continue, counting things in a picture, matching a number to a group, the missing number, putting together and taking away with pictures (PP2), simple shapes, and comparing (bigger, longer, heavier, more, fewer).
- Draw what the child counts: the number of things drawn is exactly the number asked about, and each thing is a clear everyday picture.
- Work out every answer yourself twice. Each part has one right answer.
- A task the child says aloud ends with "(oral)". At least two tasks are written by the child on the paper.
- The marking scheme gives the answer for each part and, for drawing, colouring and oral tasks, what the teacher looks for.`,
    languages: `Children are 4 to 6 years old. Most cannot read yet: the teacher reads every instruction aloud, and the child answers by pointing, saying, circling, colouring, drawing or writing a letter.
- Test early language by doing: listening (the teacher says a word or sound and the child marks the picture), sounds (the first sound of a picture, the letter for a sound), letters (the missing letter; in PP2, matching capital and small letters), getting ready to read (the same picture, the odd one out), getting ready to write (patterns and tracing), naming pictures and, in PP2, reading short words and sentences aloud.
- Use only the sounds and letters the chosen sub-strands name. PP1 is mostly getting ready to read and write, with a few sounds and letters. PP2 adds more sounds, short words such as "cat", "bus" and "pen", and short sentences.
- Never use grammar words or hard words. Every picture has one clear everyday name a child would say (a "cat", not a "kitten"; a "cup", not a "mug"), so a sound or naming task has only one right answer.
- A task the child says aloud ends with "(oral)", and the teacher ticks each part. At least two tasks are written by the child on the paper.
- The marking scheme gives the answer for each part and, for oral, drawing and colouring tasks, what the teacher looks for.`,
  },
  lower: {
    creative: `Learners are 6 to 9 years old. Creative Activities covers art and craft, music, and games and movement, tested on paper through simple tasks about what children make, sing, play and do. The teacher may read the questions aloud.
- Instructions are very short (about 5 words in Grade 1, about 10 in Grade 3), one task in each question.
- Share the questions fairly among art and craft, music, and games and movement, as the chosen sub-strands allow.
- Pictures more than words: name, circle, tick, match or colour pictures from the picture list (instruments, lines, shapes, children doing a movement). A drawing or colouring task gives a box and says what to draw.
- No kind of task, instrument, game or picture more than twice in the paper. Spread the paper across the sub-strands chosen.
- Music has no notation: ask about sounds (loud or soft, high or low, fast or slow), how an instrument is played, and keeping the beat. A song or chant is your own short lines, written in full.
- Each question has one right answer, or for a drawing task, says what a correct drawing shows. The marking scheme accepts every correct answer.`,
    humanities: `Learners are 6 to 9 years old. Religious Education Activities teach them about God's creation, the stories of their faith and how to live well at home, at school and in their place of worship. The teacher may read the questions aloud.
- Instructions are very short (about 5 words in Grade 1, about 10 in Grade 3), one task in each question.
- Ask simple who, what and where questions about the stories named for each sub-strand, put two or three events in order, or ask what a child should do in a short situation with a Kenyan name. Tasks are tick, circle, match, choose the right word, fill in one missing word, or draw.
- Use only the Bible, Qur'an or Hadith stories and passages named for each sub-strand, and tell them correctly. Never invent a story or a verse.
- Use pictures from the picture list where they help. Never draw God or the Prophet Muhammad (S.A.W.).
- No kind of task and no story more than twice in the paper. Spread the paper across the sub-strands chosen.
- Treat every faith and family with respect. Each question has one right answer.
- The marking scheme gives the answer for each question and accepts every correct answer.`,
    sciences: `Learners are 6 to 9 years old. They learn about their body, health, plants, animals, weather, water and safety from what they see at home, at school and around them. The teacher may read the questions aloud.
- Instructions are very short (about 5 words in Grade 1, about 10 in Grade 3), one task in each question.
- Pictures more than words: name, circle, tick, match, sort or colour things in pictures from the picture list. Never ask for a definition or a list.
- Each picture and each kind of task is used at most twice in the paper. Spread the paper across the sub-strands chosen.
- Ask about what children really do and see: washing hands, brushing teeth, caring for plants and animals, keeping safe on the road and near water, the weather today. Every answer is true for Kenyan children.
- Each question has one right answer, and wrong choices are mistakes a young child might make, never silly ones.
- The marking scheme gives the answer for each question and accepts every correct answer.`,
    maths: `Learners are 6 to 9 years old. The teacher may read the questions aloud. Children count, add and take away with things they can see.
- Numbers stay within the class range: up to 50 in Grade 1, up to 100 in Grade 2 and up to 1000 in Grade 3, and only the operations the chosen sub-strands name.
- Instructions are very short (about 5 words in Grade 1, about 10 in Grade 3), one task in each question.
- Pictures more than words: draw the things to count, add, take away, group or share, and the number drawn is exactly the number in the question.
- No kind of task more than twice in the paper. Spread the paper across numbers, measuring, shapes and the sub-strands chosen.
- Work out every answer yourself twice before you save it. Each question has one right answer, and wrong choices are mistakes a young child might make (counting one too many, adding instead of taking away).
- Give each sum its own line and a big space for the answer.
- The marking scheme gives the answer for each question and accepts every correct answer.`,
    languages: `Learners are 6 to 9 years old. Grade 1 learners are only starting to read; Grade 3 learners read short stories. The teacher may read the questions aloud.
- Instructions are very short: about 5 words in Grade 1, about 10 words in Grade 3. One task in each question.
- Never use grammar words (noun, verb, adjective, plural, tense, pronoun, syllable). Children show what they know by doing: fill the gap, choose the right word, match a word to a picture, put words in order, write one and many, copy neatly.
- Use pictures more than words wherever the task allows, and only pictures from the picture list.
- No kind of task more than twice in the paper. Spread the paper across listening, letters and sounds, reading and writing, and across the sub-strands chosen.
- A text the teacher reads out is headed "(Teacher reads aloud)". Every text a question uses is printed in full in that question. At most ONE short rhyme, poem or song in the paper.
- Each question has one right answer. Wrong choices are mistakes a young child might make, never silly ones.
- Leave space a young child's handwriting needs: a box or a long line for each answer.
- The marking scheme gives the answer for each question and accepts every correct answer.`,
  },
  upper: {
    creative: `Learners are 9 to 12 years old. Creative Arts has three fields: sports and physical education, music, and art and craft. Most outcomes are practical, so test them on paper through simple situations, steps, rules, safety and what learners make or perform.
- Use simple words and short sentences. Share the questions fairly among the fields the chosen sub-strands cover; no field takes most of the paper.
- Each skill, game, instrument or artwork is used in ONE question only. Spread the paper across the sub-strands chosen.
- Music: simple rhythms with the music figures, and everything a question asks about (beats, notes, rests) is printed in the figure. Songs are your own short lines, written in full. Use Kenyan instruments (drums, kayamba, shakers, horns).
- Sports: games and movements played in Kenyan schools; ask about the right way to do a skill, a simple rule, or keeping safe.
- Art and craft: Kenyan materials (clay, sisal, beads, banana fibres, old newspapers), the steps in order, the tools, and colours, lines and shapes. A drawing task gives a box and says what to draw.
- Never ask for a definition or a list on its own. The marking scheme lists the expected points, accepts every correct alternative, and asks for as many points as the marks pay for.`,
    humanities: `Learners are 9 to 12 years old. Social Studies and Religious Education start from their home, school, county and faith community.
- Use simple words and short sentences. Ask what a person should do in a real situation, why something matters, what a map, table, picture or story shows, or which things go together. Never ask for a definition or a list on its own.
- Each situation, story, map or picture is used in ONE question only. No two questions on the same idea. Spread the paper across the sub-strands chosen.
- Facts, names and places are correct and come from the chosen sub-strands. Never mix up communities, people or places. A question about "the county" names one Kenyan county or asks learners about their own county in an open question; one county's facts are never the only right answer for every learner.
- A map or labelled picture uses letters; the words never say what a letter shows when a part asks for it.
- Religious Education uses only the Bible, Qur'an, Hadith or scripture passages and stories named for each sub-strand, tells them correctly, and treats every faith and family with respect. Never draw God or the Prophet Muhammad (S.A.W.).
- The marking scheme lists the expected points, accepts every correct alternative, and asks for as many points as the marks pay for.`,
    sciences: `Learners are 9 to 12 years old. They learn science and farming from things they see and do at home, at school and on the farm.
- Use simple words and short sentences. Ask learners to name, sort, match, put steps in order, say what they would see in a simple activity, give a reason, or read a small table. Never ask for a definition or a list on its own.
- Each activity, situation or picture is used in ONE question only. No two questions on the same idea. Spread the paper across the sub-strands chosen.
- An activity is described in one or two short sentences, is safe for children, and gives the result that really happens.
- Keep to the lesson topics and outcomes of the chosen sub-strands; do not bring in work from higher grades.
- A labelled picture uses letters; the words never say what a letter shows when a part asks for it.
- Check every fact. The marking scheme lists the expected points, accepts every correct alternative, and asks for as many points as the marks pay for.`,
    maths: `Learners are 9 to 12 years old. They work by hand, and long word problems slow them down.
- Keep to the number sizes, operations and units the chosen sub-strands name. Choose numbers that give tidy answers and can be worked in a few lines.
- Use simple words and short sentences. A word problem is one or two short sentences set at home, at school, on the farm or at the market (shopping and change in Kenya shillings, sharing, time, measuring), gives every number needed and says what to find and in which units.
- Each question tests one skill. No skill (for example adding fractions or finding change) in more than two questions. Spread the paper across the sub-strands chosen.
- Work out every answer yourself twice before you save it. A multiple-choice question has exactly one correct option; the wrong options are the answers from real mistakes (adding instead of subtracting, forgetting to carry, mixing units), and numerical options go from smallest to largest.
- Use pictures, number lines, shapes, clocks, money and tables where they help. A figure agrees with every number in the question; learners measure only from a figure drawn to scale.
- The marking scheme shows short working, gives the units and accepts equivalent answers (1/2 and 0.5 where the question allows).`,
    languages: `Learners are 9 to 12 years old. They read short texts and write short paragraphs, but long or hard words still slow them down.
- Use simple words and short sentences in every instruction, passage and option. Set questions at home, at school, on the farm, at the market and in the village or town.
- Test language in USE. Never ask what kind of word something is or for a grammar label: no "Which word is an adjective?", "Name the type of noun", "Which word is a verb?". Grammar is tested by choosing the right word for a gap, writing the right form of the word in brackets, joining two short sentences with a given word, or changing a short sentence as instructed (one to many, now to yesterday, yes to no).
- One grammar point is tested in at most two questions. Spread the paper across reading, grammar, vocabulary, spelling and punctuation, and writing, and across the sub-strands chosen.
- A gap in a multiple-choice question has exactly one right option: put each option into the sentence and read it. Wrong options are words a learner of this age might really choose, never silly ones.
- Every text a question uses (story, passage, poem, dialogue, notice or sentences) is printed in full in that question. Reading passages are 120 to 200 words; a cloze passage is about 80 words with 5 to 10 gaps. At most ONE short poem or song (2 or 3 stanzas) in the whole paper. Prose passages have no title.
- Reading questions ask mostly what the text says (who, what, where, when, why), then one or two on the meaning of a word in the text and the lesson. Every answer can be found or worked out from the text.
- Writing tasks are short and guided: a composition of 60 to 100 words, a short letter, a notice, an SMS or a dialogue, with the purpose, the reader and two or three hints on what to write. The scheme gives marks for content, organisation and language.
- The words of the instruction match the task: "Choose" only when choices are printed. The marking scheme accepts every correct answer.
- Give one answer line for each short answer, and more lines only for sentences and paragraphs.`,
  },
  junior: {
    // Mistakes in a Grade 8 English paper (Dec 2026): "Which pair of words are abstract nouns?", "Write down two
    // comparative adjectives", "Identify two collective nouns", two options right in a gap, the simple past tested
    // three times, a song and a poem in one paper, a scheme that accepted one answer only.
    // Mistakes in Grade 7 and Grade 9 Creative Arts and Sports samples (Dec 2026): most questions on music, the jump
    // shot and the spin pass asked three times, a dynamic ("mf") asked about but not printed in the music.
    creative: `Learners are 12 to 15 years old. Creative Arts and Sports has three fields: sports and physical education, music, and art and craft. Most outcomes are practical, so test them on paper through situations, steps, rules, techniques, safety and judging a performance or a piece of work.
- Share the questions fairly among the fields the chosen sub-strands cover (sports, music, art), in both sections. No field takes most of the paper.
- Each skill, game, technique, instrument or artwork is used in ONE question only (never the jump shot or the spin pass twice). Spread the paper across the sub-strands chosen.
- Music: write rhythms and melodies with the music figures, and everything a question asks about (time signature, dynamics such as mf, notes, rests) must be printed in the figure. Songs and chants are your own short lines, written in full.
- Sports: give the game, the position or the situation, and ask about the correct technique, rule, safety or tactic. Use games played in Kenyan schools.
- Art and craft: Kenyan materials and crafts (sisal, clay, beads, kiondo, banana fibres), the steps, tools, elements and principles of art, and how to judge or improve a piece of work. A drawing task gives a box and says what to draw.
- Never ask for a definition or a list on its own. The marking scheme lists the expected points, accepts every correct alternative, and asks for as many points as the marks pay for.
- Sub-strands from an earlier grade are tested at the level of that grade, in fresh situations.`,
    // Mistakes in a Grade 7 Pre-Technical paper (Dec 2026): the same nails and sufuria pictures in two questions,
    // "aluminium (item C)" in one part and "name the metal of item C" in another, two safety-threat questions, a
    // scheme with "turn off the gas" for a charcoal stove, and "why nails rather than bricks to fix a frame".
    technical: `Learners are 12 to 15 years old. Pre-Technical Studies covers safety, drawing, materials, tools, computers and small business, tested through real tasks in a workshop, a jua kali shed, a home, an office or a small business.
- Test understanding and use: which tool, material or method suits a task and why, the right steps in order, what went wrong and how to put it right, how to keep safe, what a drawing or a table shows. Never ask for a definition or a list on its own.
- Each situation and each picture is used in ONE question only, and each question on a sub-strand tests a different learning outcome. Spread the paper across the sub-strands chosen.
- Every comparison or choice is one a real worker would make (a tenon saw or a panel saw for a cut, steel or aluminium for a pot), never a strange one.
- A labelled picture or drawing uses letters, and no part of the question says what a letter shows when another part asks for it.
- Technical drawing tasks give the instruments, the scale and a box or grid to draw in, and use correct lines, symbols and abbreviations.
- The marking scheme talks only about what the question describes, lists the expected points, accepts every correct alternative, and asks for as many points as the marks pay for.
- Sub-strands from an earlier grade are tested at the level of that grade, in fresh situations.`,
    // Mistakes in Grade 9 and Grade 5 Social Studies samples (Dec 2026): a map question that said which letter was
    // which, three items asked for two marks, a stem that mixed up two communities.
    humanities: `Learners are 12 to 15 years old. Social Studies and Religious Education ask them to understand, explain and apply, as citizens and believers in Kenya.
- Test understanding and use: what a person should do in a real situation, why something happens or matters, how a problem can be solved, what a text, map, table or story shows. Never ask for a definition or a list on its own.
- Each situation, story, map or picture is used in ONE question only. No two questions on the same idea. Spread the paper across the sub-strands chosen.
- Facts, dates, names and places are correct and come from the chosen sub-strands. Never mix up communities, people or places, and never make one county's or community's facts the only right answer for every learner.
- A map or labelled picture uses letters; the words never say what a letter shows when a part asks for it.
- Religious Education uses only the Bible, Qur'an, Hadith or scripture passages and stories named for each sub-strand, quotes them correctly, and treats every faith and family with respect. Never draw God or the Prophet Muhammad (S.A.W.).
- The marking scheme lists the expected points, accepts every correct alternative, and asks for as many points as the marks pay for.
- Sub-strands from an earlier grade are tested at the level of that grade, in fresh situations.`,
    // Mistakes in Grade 9 science samples (Dec 2026): the same rusting-nails experiment in two questions.
    sciences: `Learners are 12 to 15 years old. They do simple experiments in a school laboratory or at home and on the farm.
- Test understanding and use: what learners would observe, why it happens, what to conclude, what to do in a real situation, how to improve or keep safe. Never ask for a definition or a list on its own.
- Each experiment, set-up, situation or picture is used in ONE question only. No two questions on the same idea (for example rusting of iron, or testing for starch). Spread the paper across the sub-strands chosen.
- An experiment is described clearly in two or three short sentences: what was used and what was done. Its results are what really happens, and it is safe for learners of this age.
- A labelled diagram uses letters; the words never say what a letter shows when a part asks for it.
- Calculations give the values needed with their units, use numbers that work by hand, and the scheme gives method and answer marks and the unit.
- Check every fact. The marking scheme lists the expected points, accepts every correct alternative, and asks for as many points as the marks pay for.
- Sub-strands from an earlier grade are tested at the level of that grade, in fresh situations.`,
    maths: `Learners are 12 to 15 years old. They work by hand: no calculators.
- Choose numbers that can be worked by hand in a minute or two and give tidy answers, unless the outcome tests rounding or approximation.
- Each question tests one skill. No skill (for example finding a percentage or solving a linear equation) in more than two questions. Spread the paper across the sub-strands chosen.
- Word problems use Kenyan life (shopping and change, M-Pesa, fares, farming, building, a school trip), give every number the learner needs and nothing extra, and say what to find and in which units.
- Work out every answer yourself twice before you save it. A multiple-choice question has exactly one correct option; the wrong options are the answers from real mistakes (wrong operation, units not converted, a sign error), and numerical options go from smallest to largest.
- Say which value of π to use (22/7 or 3.142) when it is needed.
- A figure agrees with every number in the question. Do not ask learners to measure from a figure unless it is drawn to scale; write "not drawn to scale" where it is not. A construction or graph task gives the instruments to use and a grid or box to work in.
- The marking scheme shows the working with method marks (M1) and answer marks (A1), accepts equivalent answers (3/4, 0.75 and 75% where the question allows), and gives the units.
- Sub-strands from an earlier grade are tested at the level of that grade, in fresh situations.`,
    languages: `Learners are 12 to 15 years old. In English, Kiswahili and the indigenous languages they read and write well enough for passages, letters and short compositions. French, German, Arabic and Mandarin are new to them: keep those papers at the beginner level their own rules below give, with shorter texts and tasks.
- Test language in USE. Never ask learners to name, find or sort words by their grammar label: no "Which word is an adjective?", "Which pair are abstract nouns?", "Is this adjective gradable?", "Identify two collective nouns", "Write down the comparative adjectives in the passage", "Write the subject and the verb". Instead ask learners to choose or write the correct form in a sentence, correct a mistake, rewrite a sentence as instructed (reported speech, passive voice, joining sentences, question tags, negatives), complete a dialogue, or use a word correctly in a sentence of their own.
- One grammar point is tested in at most two questions in the whole paper. Spread the questions across grammar, vocabulary, punctuation and spelling, reading and writing, and across the sub-strands chosen.
- A gap in a multiple-choice question has exactly one right option. Put each option into the sentence and read it: if a second option is also correct English (for example "play the guitar" and "play an acoustic guitar", "After" and "Because" joining two events), change the sentence or the options.
- The words of the instruction match the task: "Choose" only when choices are printed; "Write the correct form of the word in brackets" when one word is given in brackets.
- Rewriting and correcting: the marking scheme accepts every correct version ("the older sister" and "the oldest sister"; "give" and "will give" where both fit) and says what earns each mark.
- A gap for the correct form of a verb has a time word or context that allows only one tense ("Yesterday the children ___ (be) warned"); otherwise the scheme accepts every tense that fits ("are", "were", "have been"). Never write "accept … only" when another form is also correct English.
- Two questions on one grammar point test different uses of it: never the simple past twice with "Last Saturday, … ___".
- A listening text is about a different subject from the reading passages, and no question retells a passage already in the paper.
- English is not Mathematics: no question asks learners to add, subtract or multiply (no fines, totals or differences). A table or chart is read for facts and meaning.
- A part never says something the text does not show ("Juma first said: 'Give me the officer now'" when the conversation shows he greeted politely). Write such a sentence as a new situation: "A caller says: …".
- Use fresh examples. Avoid the ones every textbook uses: "sister-in-law", "a swarm of bees", "a pride of lions", a factory polluting a river.
- Nouns are tested in use: forming nouns from words (honest → honesty), using the right plural or noun in a gap. Never "write a sentence using a proper noun / common noun / abstract noun", and never ask learners to pick out kinds of nouns.
- Spelling tasks print the word spelt WRONGLY and ask for the correct spelling ("The (dangerus) road…"); never print the correct spelling in the question.
- The stem names only what the options test: "Which sentence is punctuated correctly?" when only the apostrophe changes, not "uses the apostrophe and capital letters correctly".
- In a letter question, only one option is the right closing for that kind of letter: "Your loving cousin" for a friendly letter has no other fitting option beside it, such as "Yours sincerely".
- A question built on a passage asks about that passage: what it says, its words and sentences as they are used there. Do not print a passage and then ask grammar that has nothing to do with it.
- Every text a question uses (passage, poem, song, dialogue, letter, notice or sentences) is printed in full in that question. At most ONE poem or song in the whole paper. Prose passages have no title.
- Writing tasks give the purpose, the reader and the length (for example "Write a letter of about 120 words to your headteacher asking for…"), and the scheme gives marks for content, organisation and language.
- Give one answer line for each short answer, and more lines only for sentences and paragraphs.
- Sub-strands from an earlier grade (for example Grade 7 work in a Grade 8 paper) are tested at the level of that grade's outcomes, in fresh situations.`,
  },
};

// The rules for this class level and subject group, or "" while none are written for it.
export function departmentRules(c) {
  const level = levelOf(c.grade), group = groupOf(c.learningArea);
  const text = RULES[level]?.[group];
  return text ? `${LEVEL_NAME[level]} ${GROUP_NAME[group]}: ${text}` : "";
}
