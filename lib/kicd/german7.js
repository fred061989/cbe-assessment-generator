// German Grade 7, from the KICD curriculum design (July 2024).
// Transcribed by hand from the design: check against your copy and correct any slip here.
// The strands are Listening and Speaking, Reading and Writing. Each theme (a topic, not a strand)
// has one sub-strand in each strand. "focus" shows what that sub-strand covers in Grade 7 (from its
// theme, the words in brackets after it, and the bullets under the sub-strand name).

export const THEMES = [
  "1.0 Greetings and Introduction",
  "2.0 Family",
  "3.0 My Surroundings",
  "4.0 Time",
  "5.0 Fun and Enjoyment",
  "6.0 Food and Drinks",
  "7.0 My Body",
  "8.0 Weather and Environment",
  "9.0 Getting Around"
];

export const SUB_STRANDS = [
  {"code": "1.1", "theme": 1, "strand": "1.0 Listening and Speaking", "name": "Active Listening, Oral Expression", "focus": "basic greetings and introducing yourself", "outcomes": ["identify listening markers in a text for communication", "listen actively for comprehension", "use acquired vocabulary to communicate in varied contexts", "appreciate the role of vocabulary in foreign language learning"]},
  {"code": "1.2", "theme": 2, "strand": "1.0 Listening and Speaking", "name": "Listening for Information, Interactive Speaking", "focus": "the nuclear family: names, ages and jobs", "outcomes": ["listen to texts for information", "interact with peers on varied topics", "value the role of listening texts in language acquisition"]},
  {"code": "1.3", "theme": 3, "strand": "1.0 Listening and Speaking", "name": "Active Listening, Oral Expression", "focus": "market places and shopping", "outcomes": ["identify vocabulary related to the given context for learning", "listen actively to varied speakers for communication", "value the role vocabulary plays in language acquisition"]},
  {"code": "1.4", "theme": 4, "strand": "1.0 Listening and Speaking", "name": "Listening for Information, Interactive Speaking", "focus": "important dates in Kenya and Germany", "outcomes": ["identify required information from listening texts", "speak interactively on given topics", "appreciate the role listening texts play in language acquisition"]},
  {"code": "1.5", "theme": 5, "strand": "1.0 Listening and Speaking", "name": "Active Listening, Oral Expression", "focus": "weekends and holidays", "outcomes": ["identify appropriate vocabulary in given texts", "listen to texts for comprehension", "value the role active listening plays in communication"]},
  {"code": "1.6", "theme": 6, "strand": "1.0 Listening and Speaking", "name": "Listening for Information, Interactive Speaking", "focus": "shopping for food", "outcomes": ["identify required information from listening texts", "speak interactively on given topics", "value the role vocabulary plays in social interactions"]},
  {"code": "1.7", "theme": 7, "strand": "1.0 Listening and Speaking", "name": "Active Listening, Oral Expression", "focus": "describing physical appearance", "outcomes": ["identify required vocabulary in given listening texts for comprehension", "listen actively to varied speakers for comprehension", "appreciate the role of adjectives in communication"]},
  {"code": "1.8", "theme": 8, "strand": "1.0 Listening and Speaking", "name": "Listening for Information, Interactive Speaking", "focus": "the four seasons and weather", "outcomes": ["identify required information from listening texts", "speak interactively on given topics", "value the role of listening to texts in learning"]},
  {"code": "1.9", "theme": 9, "strand": "1.0 Listening and Speaking", "name": "Active Listening, Oral Expression", "focus": "directions in the neighbourhood", "outcomes": ["identify necessary vocabulary for learning", "listen actively to texts for learning", "appreciate the role of vocabulary in a language"]},
  {"code": "2.1", "theme": 1, "strand": "2.0 Reading", "name": "Reading Aloud (Articulation)", "focus": "greetings and introductions", "outcomes": ["identify German sound patterns in reading texts", "read texts aloud for articulation", "appreciate the role reading aloud plays in learning"]},
  {"code": "2.2", "theme": 2, "strand": "2.0 Reading", "name": "Reading Comprehension (Vocabulary)", "focus": "the nuclear family: names, ages and jobs", "outcomes": ["identify appropriate expressions from reading texts", "read texts for comprehension", "value the role of reading comprehension in learning"]},
  {"code": "2.3", "theme": 3, "strand": "2.0 Reading", "name": "Reading Aloud (Articulation)", "focus": "market places", "outcomes": ["identify required vocabulary from reading texts", "read aloud texts for articulation", "value the role of reading aloud in building articulation"]},
  {"code": "2.4", "theme": 4, "strand": "2.0 Reading", "name": "Reading Comprehension", "focus": "important dates and holidays", "outcomes": ["identify essential information from a reading text", "read simple texts on varied topics for comprehension", "appreciate the role of reading comprehension in languages"]},
  {"code": "2.5", "theme": 5, "strand": "2.0 Reading", "name": "Reading Aloud (Fluency)", "focus": "weekends and holidays", "outcomes": ["identify sound patterns in reading", "read texts aloud for fluency", "appreciate the role reading aloud plays in fluency"]},
  {"code": "2.6", "theme": 6, "strand": "2.0 Reading", "name": "Reading Comprehension", "focus": "shopping for food", "outcomes": ["identify required vocabulary from reading texts", "read simple texts for comprehension", "value the role of reading in everyday life"]},
  {"code": "2.7", "theme": 7, "strand": "2.0 Reading", "name": "Reading Aloud (Fluency)", "focus": "describing physical appearance", "outcomes": ["identify sound patterns in reading for fluency", "read texts aloud for fluency", "appreciate the role of reading aloud in fluency"]},
  {"code": "2.8", "theme": 8, "strand": "2.0 Reading", "name": "Reading Comprehension", "focus": "seasons and weather in Kenya and Germany", "outcomes": ["identify key information from reading texts for comprehension", "read texts for comprehension", "recognise the role of reading comprehension in language"]},
  {"code": "2.9", "theme": 9, "strand": "2.0 Reading", "name": "Reading Aloud", "focus": "directions in the neighbourhood: sentence melody", "outcomes": ["identify sentence melody in reading for fluency", "read texts aloud for fluency", "recognise the value of reading aloud for building fluency"]},
  {"code": "3.1", "theme": 1, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "vocabulary: greetings and introductions", "outcomes": ["identify various steps of writing a text", "write a logical text using the provided guidelines", "appreciate the role of writing in learning"]},
  {"code": "3.2", "theme": 2, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "spelling rules (orthography): the family", "outcomes": ["identify rules of orthography in writing", "write texts observing rules of German orthography", "value the role of orthography in writing"]},
  {"code": "3.3", "theme": 3, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "shopping lists", "outcomes": ["identify appropriate vocabulary for writing various texts", "write texts using the appropriate format for communication", "value the role of writing in various contexts of communication"]},
  {"code": "3.4", "theme": 4, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "writing numbers and dates", "outcomes": ["identify rules governing writing numbers in German", "use numbers in varied writing contexts", "value the role of writing in everyday life"]},
  {"code": "3.5", "theme": 5, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "describing weekends and holidays", "outcomes": ["identify appropriate vocabulary and phrases in writing", "write short texts using appropriate expressions", "recognise the role of vocabulary in writing"]},
  {"code": "3.6", "theme": 6, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "dialogues and shopping lists for food", "outcomes": ["identify key information for writing", "write short texts using acquired language structures and vocabulary", "appreciate the role of writing in everyday life"]},
  {"code": "3.7", "theme": 7, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "describing people", "outcomes": ["identify descriptive words in writing", "write descriptive texts for communication", "value the role of descriptive writing in communication"]},
  {"code": "3.8", "theme": 8, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "the four seasons: spelling rules", "outcomes": ["identify essential information for detailed writing", "write texts for comprehension", "recognise the role of orthography in language"]},
  {"code": "3.9", "theme": 9, "strand": "3.0 Writing", "name": "Guided Writing", "focus": "dialogues giving directions", "outcomes": ["identify the theme in a text", "write short texts using acquired language structures", "appreciate the role of writing in everyday life"]},
];
