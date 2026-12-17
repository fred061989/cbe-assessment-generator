// The question library: checked questions from earlier papers, used again to make papers cheaper and faster.
// - Only questions set from the curriculum (not from a teacher's notes or past paper) are saved, and only
//   after the checker finished and found nothing wrong with them.
// - A story is saved with all its questions, and used again whole.
// - A new paper takes at most half of each part from the library; the AI writes the rest.
// - A signed-in teacher never gets the same library question twice (bank_served). Nothing is stored about
//   teachers who are not signed in.
// - A library question that teachers remake is marked down (bad) and stops being used after two.
// If the tables are missing or Supabase is down, papers are written as before: every step fails open.
import crypto from "node:crypto";
import { db } from "./server";
import { questionFault } from "./guard.js";
import { cleanLanguage, isIndigenous } from "./curriculum";

// The language of an Indigenous Language paper; empty for every other learning area.
export const langOf = (area, language) => (isIndigenous(area) ? cleanLanguage(language) || "" : "");

const WAIT = 4000; // ms: a slow library never holds up a paper
const SIMILAR = 0.8; // word overlap above which a new question counts as a near-copy of a saved one

// Where each new question came from (set when it is written, read when the paper is saved).
export const ORIGIN = new WeakMap();

const within = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), WAIT))]);
const words = (s) => String(s || "").toLowerCase().normalize("NFKC").split(/[^\p{L}]+/u).filter((w) => w.length > 2);

// The words of a question or story, without numbers, to find near-copies.
export function fingerprint(unit) {
  const text = [unit.passage?.text, ...unit.questions.map((q) => [q.stem, ...(q.options || []), ...(q.parts || []).map((p) => p.text)].join(" "))].join(" ");
  return [...new Set(words(text))].sort().slice(0, 400).join(" ");
}
export function similar(a, b) {
  const A = new Set(a.split(" ")), B = new Set(b.split(" "));
  if (!A.size || !B.size) return 0;
  let both = 0;
  for (const w of A) if (B.has(w)) both++;
  return both / (A.size + B.size - both);
}

// What the library can hold for a paper: questions set from the curriculum only.
export function bankFor(c, m, userId) {
  if (c.source !== "curriculum" || String(c.customTopics || "").trim() || !process.env.ANTHROPIC_API_KEY || !db()) return null;
  // Library questions in the teacher's last papers for this class (sent from their device) are not used again.
  // Their stems too: questions their own last papers added to the library carry no library id on their device
  // (Dec 2026: a second Grade 8 English paper got ten of the first paper's questions back).
  return { userId: userId || null, taken: new Set((m?.recent || []).map((r) => r.b).filter((b) => b != null)),
    seen: new Set((m?.recent || []).map((r) => stemKey(r.t)).filter(Boolean)) };
}
const stemKey = (t) => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 120);

const subsOf = (topics) => [...new Set((topics || []).map((t) => t.subStrand).filter(Boolean))];

// Units from the library for one part of a paper: { id, n, unit: { questions, passage? } }.
// story: true for a passage with its questions, false for single questions.
export async function draw(bank, c, { kind, marks, part = "", story = false, max = 1, upTo = 99 }) {
  if (!bank || max < 1) return [];
  try {
    const supa = db();
    // Questions Fredrick sent and we checked (curated) come before the ones the AI saved earlier.
    const ask = (noSamples, curated = true) => {
      let q = supa.from("question_bank").select(curated ? "id, n, unit, uses, sub_strand, curated" : "id, n, unit, uses, sub_strand")
        .eq("area", c.learningArea).eq("grade", String(c.grade)).eq("lang", langOf(c.learningArea, c.language))
        .eq("kind", kind).eq("marks", Number(marks)).eq("part", part).eq("story", story)
        .lte("n", upTo).lt("bad", 2);
      if (curated) q = q.order("curated", { ascending: false });
      q = q.order("uses", { ascending: true }).limit(60);
      // Sample questions are shown free to everyone, so they never go into a paper.
      if (noSamples) q = q.eq("sample", false);
      const subs = subsOf(c.topics);
      if (subs.length) q = q.in("sub_strand", subs);
      return within(q);
    };
    let res = await ask(true);
    if (res?.error) res = await ask(true, false); // the curated column is not in the database yet
    if (res?.error) res = await ask(false, false); // nor the sample column
    // Not a question this teacher had in their last papers, and not one that breaks today's rules (a library
    // question saved before a rule was added, such as "Which pair of words are abstract nouns?").
    const had = (r) => r.unit?.questions?.some((q) => bank.seen?.has(stemKey(q.stem || q.parts?.[0]?.text)));
    let rows = (res?.data || []).filter((r) => !bank.taken.has(r.id) && !had(r) && !r.unit?.questions?.some((q) => questionFault(q, c)));
    if (!rows.length) return [];
    if (bank.userId) {
      const seen = await within(supa.from("bank_served").select("bank_id").eq("user_id", bank.userId).in("bank_id", rows.map((r) => r.id)));
      if (!seen || seen.error) return [];
      const had = new Set((seen.data || []).map((s) => s.bank_id));
      rows = rows.filter((r) => !had.has(r.id));
    }
    // Parts of one paper draw at the same time: what another part took meanwhile is left out here.
    rows = rows.filter((r) => !bank.taken.has(r.id));
    // Least used first, mixed within the same count, and spread over the sub-strands.
    rows.sort((a, b) => Number(!!b.curated) - Number(!!a.curated) || a.uses - b.uses || Math.random() - 0.5);
    const out = [], bySub = new Map();
    for (const r of rows) bySub.set(r.sub_strand, [...(bySub.get(r.sub_strand) || []), r]);
    const lists = [...bySub.values()];
    for (let k = 0; out.length < max && lists.some((l) => l.length); k++) {
      const l = lists[k % lists.length];
      if (l.length) out.push(l.shift());
    }
    for (const r of out) bank.taken.add(r.id);
    if (out.length) {
      // Fire and forget: counting uses and what this teacher has had must not hold up the paper.
      Promise.allSettled([
        ...out.map((r) => supa.from("question_bank").update({ uses: r.uses + 1 }).eq("id", r.id)),
        ...(bank.userId ? [supa.from("bank_served").upsert(out.map((r) => ({ user_id: bank.userId, bank_id: r.id })), { onConflict: "user_id,bank_id", ignoreDuplicates: true })] : []),
      ]).catch(() => {});
    }
    return out.map((r) => ({ id: r.id, n: r.n, unit: r.unit }));
  } catch {
    return [];
  }
}

// A library question as it goes into a paper: a fresh copy, marked with its library id.
export function fromBank(q, id) {
  const copy = structuredClone(q);
  delete copy.check;
  delete copy.no;
  copy.meta = { ...(copy.meta || {}), bankId: id };
  return copy;
}

// After the check: saves the paper's new, clean questions and stories.
export async function savePaper(paper, bank) {
  if (!bank || paper.demo || !paper.check?.complete) return 0;
  const units = [];
  for (const s of paper.sections) {
    const groups = new Map();
    for (const q of s.questions) {
      const key = q.passageId || Symbol();
      groups.set(key, [...(groups.get(key) || []), q]);
    }
    for (const [key, qs] of groups) {
      const os = qs.map((q) => ORIGIN.get(q)), o = os[0];
      if (os.some((x) => !x || x.part !== o.part)) continue;
      // A question the checker did not finish (it was busy) is not saved either.
      if (qs.some((q) => q.meta?.bankId || q.check?.status === "flag" || q.check?.unchecked || q.figureWarning)) continue;
      const passage = typeof key === "string" ? s.passages?.[key] : null;
      if (typeof key === "string" && !passage) continue;
      // Saved: single questions, comprehension stories and puzzles. Oral, cloze and other passages are always written fresh.
      if (passage ? !["comprehension", "puzzle"].includes(o.part) : o.part && o.part !== "grammar") continue;
      const clean = qs.map((q) => {
        const c = structuredClone(q);
        delete c.check; delete c.no; delete c.passageId; delete c.or;
        return c;
      });
      units.push({ o, unit: { questions: clean, ...(passage ? { passage: { kind: passage.kind, text: passage.text, ...(passage.lang ? { lang: passage.lang } : {}) } } : {}) } });
    }
  }
  if (!units.length) return 0;
  try {
    const supa = db();
    let saved = 0;
    const byKey = new Map();
    for (const u of units) {
      const m = u.unit.questions[0].meta || {};
      const row = {
        area: u.o.area, grade: String(u.o.grade), lang: u.o.lang, kind: u.o.kind, marks: u.o.marks, part: u.o.part || "",
        story: !!u.unit.passage, strand: m.strand || "", sub_strand: m.subStrand || "", difficulty: m.difficulty || "",
        n: u.unit.questions.length, unit: u.unit,
      };
      row.fp = fingerprint(u.unit);
      row.fp_hash = crypto.createHash("sha1").update(row.fp).digest("hex");
      const k = [row.area, row.grade, row.kind, row.sub_strand].join("|");
      byKey.set(k, [...(byKey.get(k) || []), row]);
    }
    for (const rows of byKey.values()) {
      const r0 = rows[0];
      const old = await within(supa.from("question_bank").select("fp").eq("area", r0.area).eq("grade", r0.grade).eq("kind", r0.kind).eq("sub_strand", r0.sub_strand).limit(500));
      if (!old || old.error) return saved;
      const have = (old.data || []).map((x) => x.fp);
      const keep = [];
      for (const r of rows) {
        if (have.some((f) => similar(f, r.fp) >= SIMILAR)) continue;
        have.push(r.fp);
        keep.push(r);
      }
      if (!keep.length) continue;
      const ins = await within(supa.from("question_bank").upsert(keep, { onConflict: "area,grade,kind,fp_hash", ignoreDuplicates: true }).select("id"));
      if (ins && !ins.error) saved += keep.length;
      // The teacher who wrote them has had them: never served back to them.
      const ids = (ins?.data || []).map((x) => x.id).filter(Boolean);
      if (bank.userId && ids.length) await within(supa.from("bank_served").upsert(ids.map((id) => ({ user_id: bank.userId, bank_id: id })), { onConflict: "user_id,bank_id", ignoreDuplicates: true }));
    }
    console.log(JSON.stringify({ event: "bank_save", units: units.length, saved }));
    return saved;
  } catch {
    return 0;
  }
}

// A teacher remade a library question, or the checker found a problem in it: mark it down, so weak questions
// drop out (a question with bad >= 2 is no longer used).
export async function markDown(bankId, by = 1) {
  const supa = db();
  if (!supa || !/^[0-9a-f-]{36}$/i.test(String(bankId || ""))) return;
  try {
    const r = await within(supa.from("question_bank").select("bad").eq("id", bankId).maybeSingle());
    if (r?.data) await within(supa.from("question_bank").update({ bad: r.data.bad + by }).eq("id", bankId));
  } catch {}
}

// Free sample questions for a class and learning area (at most 5), shown before a teacher pays.
// The same questions are shown each time and are kept out of papers. When fewer than 5 are marked as
// samples, single questions from the library are marked to fill the gap.
export const SAMPLE_COUNT = 5;
export async function samplesFor(area, grade, language = "") {
  const lang = langOf(area, language);
  const supa = db();
  if (!supa || !area || !grade) return [];
  try {
    const base = () => supa.from("question_bank").select("id, kind, unit").eq("area", area).eq("grade", String(grade)).eq("lang", String(lang)).eq("story", false).lt("bad", 2);
    const have = await within(base().eq("sample", true).order("created_at").limit(SAMPLE_COUNT));
    if (!have || have.error) return [];
    let rows = have.data || [];
    if (rows.length < SAMPLE_COUNT) {
      const more = await within(base().eq("sample", false).eq("bad", 0).order("uses").limit(30));
      const pool = (more?.data || []).sort(() => Math.random() - 0.5);
      // Mostly multiple choice, with a written question or two when there are any.
      const want = SAMPLE_COUNT - rows.length;
      const mcq = pool.filter((r) => r.kind === "mcq"), str = pool.filter((r) => r.kind !== "mcq");
      const pick = [...str.slice(0, Math.min(2, want)), ...mcq].slice(0, want);
      if (pick.length < want) pick.push(...str.slice(2, 2 + want - pick.length));
      if (pick.length) await within(supa.from("question_bank").update({ sample: true }).in("id", pick.map((r) => r.id)));
      rows = rows.concat(pick);
    }
    return rows.sort((a, b) => (a.id < b.id ? -1 : 1)).map((r) => {
      const q = structuredClone(r.unit.questions[0]);
      delete q.check; delete q.no;
      if (q.meta) delete q.meta.bankId;
      return q;
    }).sort((a, b) => (a.type === "mcq" ? 0 : 1) - (b.type === "mcq" ? 0 : 1));
  } catch {
    return [];
  }
}

// ---------- Sample papers: a whole paper per class, shown free (read only) before a teacher pays ----------
// The first paper the owner sets from the curriculum for a class and paper becomes its sample. A sample paper
// takes nothing from the library and adds nothing to it, so paid papers never repeat what is shown free.
export const sampleKey = (c) => (c?.kind === "full" && c.paper ? String(c.paper).slice(0, 40) : "own");
const sampleWhere = (q, area, grade, language) => q.eq("area", area).eq("grade", String(grade)).eq("lang", langOf(area, language));

export async function hasSample(c) {
  const supa = db();
  if (!supa) return true;
  const r = await within(sampleWhere(supa.from("sample_papers").select("id"), c.learningArea, c.grade, c.language).eq("paper_key", sampleKey(c)).limit(1));
  return !r || !!r.error || !!r.data?.length; // when unsure, do not make a sample
}

export async function keepSample(c, paper, { replace = false, key = null } = {}) {
  const supa = db();
  if (!supa || paper.demo || !paper.check?.complete) return false;
  const clean = structuredClone(paper);
  delete clean.check;
  for (const s of clean.sections) for (const q of s.questions) { delete q.check; if (q.meta) delete q.meta.bankId; }
  const row = { area: c.learningArea, grade: String(c.grade), lang: langOf(c.learningArea, c.language), paper_key: key || sampleKey(c), config: c, paper: clean };
  // A new created_at on a redo gives the sample a new address, so no one is shown the old copy from a cache.
  if (replace) row.created_at = new Date().toISOString();
  const r = await within(supa.from("sample_papers").upsert(row, { onConflict: "area,grade,lang,paper_key", ignoreDuplicates: !replace }));
  return !!r && !r.error;
}

// Every sample paper saved so far (class and paper only), for the owner's "Sample papers" page.
export async function listSamples() {
  const supa = db();
  if (!supa) return [];
  const r = await within(supa.from("sample_papers").select("area, grade, lang, paper_key, created_at").limit(1000));
  if (!r || r.error) throw new Error("Could not read the sample papers. Please try again.");
  return r.data || [];
}

// Which classes have a sample paper (no paper bodies): the page loads this once, so it knows at once
// whether a class has a sample and fetches only the ones that exist. "v" changes when a sample is redone.
export async function sampleIndex() {
  const supa = db();
  if (!supa) return [];
  const r = await within(supa.from("sample_papers").select("area, grade, lang, paper_key, created_at").limit(1000));
  if (!r || r.error) return null;
  return (r.data || []).map((x) => ({ area: x.area, grade: x.grade, lang: x.lang, key: x.paper_key, v: String(x.created_at || "") }));
}

// One saved sample paper, to look at on the owner's page.
export async function oneSample(area, grade) {
  const supa = db();
  if (!supa) return null;
  const r = await within(sampleWhere(supa.from("sample_papers").select("config, paper"), area, grade, "").eq("paper_key", "own").limit(1));
  return r?.data?.[0] || null;
}

// The sample paper for a class: the same paper type first, else any sample for the class.
export async function samplePaper(area, grade, language, key) {
  const supa = db();
  if (!supa || !area || !grade) return null;
  try {
    const r = await within(sampleWhere(supa.from("sample_papers").select("paper_key, config, paper"), area, grade, language).order("created_at").limit(20));
    const rows = r?.data || [];
    return rows.find((x) => x.paper_key === key) || rows[0] || null;
  } catch {
    return null;
  }
}
