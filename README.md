# Elimu AI — CBE Assessment Generator

A one-page app that lets Kenyan teachers set CBE/CBC assessments with a marking scheme, download them as PDF or Word, share them on WhatsApp, and give them online with automatic marking. No login needed; signing in (free, by email link) keeps past papers on any device.

## What a teacher can do
1. **Choose the class**: Grade 1–10 grouped by stage, learning area, and optionally content from earlier grades (e.g. a Grade 9 paper that also covers Grade 7–8).
2. **Pick strands and sub-strands**, or type their own topics. Or **set from my notes**: type or paste notes, or add photos of notes, the board or a textbook page (or a PDF), and every question comes only from what was taught. Notes are not saved.
3. **Set what to measure**: difficulty index (Easy, Moderate, Difficult or a balanced mix, with p-values), core competencies, core values, and optionally Bloom's levels.
4. **Choose the format**: all multiple choice, or Section A (MCQ) + Section B (structured). Set the number of questions and marks per question; the total updates live. Options for KICD alignment and British English spelling.
5. **Fill in the cover page**: school name, title, term, year and time, plus spaces for the learner's name, admission number, class and date.
6. **Generate**, then:
   - switch between the paper, the marking scheme, and **Edit** mode (change any text, options, answer or marks; get a new version of one question; reorder, delete or add questions)
   - download a **PDF** or **Word** file: paper + marking scheme (scheme starts on a new page), paper only, or scheme only
   - share on **WhatsApp**: on phones the PDF goes straight into the WhatsApp share sheet; on computers it downloads and opens WhatsApp
   - **Give test online**: get a link for learners (timer, auto-submit when time runs out, MCQs marked exactly, structured answers marked by AI against the scheme) and a private results link (class list, mean, CSV download, and item analysis showing the actual difficulty index for each question)
7. **Diagrams and drawing questions** (see below).
8. **My papers**: the last 30 papers are saved on the device; signed-in teachers get them saved to their account.

## Diagrams and drawing questions
- **Drawn from data.** The AI describes a diagram as a small JSON spec and `lib/figures.js` draws it exactly, so the numbers always match the question and marking scheme. Available types: triangle, polygon (rectangles, trapeziums, L-shapes), circle/sector, angles at a point or on a line, parallel lines with a transversal, coordinate grid (points, lines, shapes), number line, bar chart, line graph, pie chart, Venn diagram (2–3 sets), table, cuboid, cylinder, cone, triangular prism. Drawings are black and white so they photocopy cleanly.
- **Which diagrams per subject**: all types for Mathematics; shapes and solids for Pre-Technical Studies; tables and charts for Science, Agriculture and Social Studies (`DIAGRAM_AREAS` in `lib/generate.js`). Teachers can switch diagrams off in step 4.
- **Drawing tasks.** Structured parts can have a blank box, square grid or isometric dot space instead of lines, with a marking rubric and, where possible, a model answer drawn in the marking scheme.
- **Teacher control.** In Edit mode, each question can upload a photo or image (compressed on the phone, stored in Supabase Storage), edit the diagram's data, add a caption, remove the figure, or change a part's answer space and size.
- **Online tests.** Learners see the diagrams; drawing parts tell them to draw on paper. These marks show as "to mark" on the results page, where the teacher sets the mark. The teacher can also change any written-answer mark the AI gave.
- **Not yet:** pictures of real things (lab apparatus, organisms, maps, tools). The AI is told not to set these. They come in step 2 with a ready-drawn diagram library.

## Run it locally
```bash
npm install
cp .env.example .env.local   # then fill in the keys
npm run dev                  # open http://localhost:3000
```
With **no keys at all** the app runs in demo mode with sample questions, so you can try the whole flow first.

## Keys
| Variable | What it enables |
|---|---|
| `ANTHROPIC_API_KEY` | Real question generation and AI marking of structured answers (console.anthropic.com) |
| `ANTHROPIC_MODEL` | Default `claude-sonnet-5-5` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Sign-in, saved papers, online tests, results, rate limits |
| `DAILY_LIMIT_ANON`, `DAILY_LIMIT_SIGNED_IN` | Free papers per 24 hours (default 5 without sign-in, 20 signed in) |

## Supabase setup (about 5 minutes)
1. Create a project at supabase.com.
2. SQL Editor → paste `supabase/schema.sql` → Run. (If you ran the earlier version, just run it again — it also creates the public `figures` storage bucket.)
3. Authentication → URL Configuration: set **Site URL** to your Vercel URL and add it to Redirect URLs (also `http://localhost:3000` for testing).
4. Project Settings → API: copy the URL, the anon key and the service_role key into your env vars. Keep the service_role key server-side only; never put it in a `NEXT_PUBLIC_` variable.

All tables have Row Level Security on with no public policies. Every read and write goes through the API routes, which check the owner key or the signed-in user, and learners never receive the marking scheme.

## Deploy to Vercel
Push to GitHub → import the repo in Vercel → add the env vars → Deploy. Generation can take 30–90 seconds for long papers; the routes set `maxDuration` to allow for this.

## Where things live
```
app/page.js                 one page with three views: generator, ?take=<id>, ?results=<id>&key=<k>
components/Generator.js     form, toolbar, My papers, sign-in, publish modal
components/PaperView.js     paper preview + edit mode
components/TakeTest.js      learner view with timer
components/Results.js       teacher results + item analysis
lib/curriculum.js           stages, learning areas, strands/sub-strands, competencies, values  ← check against KICD designs
lib/generate.js             prompts + Anthropic calls (sections run in parallel)
lib/figures.js              diagram renderer + drawing spaces
lib/rasterize.js            turns figures into images for PDF/Word, compresses uploads
components/Figure.js        shows a figure in the page
lib/marking.js              automatic marking
lib/exportPdf.js / exportDocx.js   downloads
app/api/*                   generate, papers, submit, results (+ teacher marking), upload
supabase/schema.sql         database
```

## Next: payments
The natural hooks are already there: `checkRateLimit` in `lib/server.js` (swap the daily limit for credits or plans) and the `user_id` on every saved paper. M-Pesa via IntaSend or Daraja can top up credits for each user.
