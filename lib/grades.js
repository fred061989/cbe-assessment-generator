// Grade names. Pre-primary classes are "PP1" and "PP2"; the others are numbers 1–12.
// Kept apart from curriculum.js so pages that only print a grade don't load the curriculum data.
export const isPrePrimary = (g) => /^PP[12]$/i.test(String(g));
// "PP1" or "Grade 7", for the paper, file names and messages.
export const gradeName = (g) => (isPrePrimary(g) ? String(g).toUpperCase() : `Grade ${g}`);
// Short label for the grade buttons: "PP1" or "G7".
export const gradeChip = (g) => (isPrePrimary(g) ? String(g).toUpperCase() : `G${g}`);
