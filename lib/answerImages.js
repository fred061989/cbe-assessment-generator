// Learners' drawing answers (drawn on screen or a photo of paper) in online tests.
// Kept in the private Supabase Storage bucket "answers", so only the test's teacher sees them
// (through links that expire). Deleted after KEEP_DAYS by the daily clean-up (/api/cleanup).
import { isDrawing } from "./figures";
import { shortId } from "./server";

export const BUCKET = "answers";
export const KEEP_DAYS = 60;
const MAX_IMAGES = 12;
const MAX_BYTES = 1_500_000;
const DATA_URL = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/;

// The answer keys ("3.1") of drawing parts, in paper order.
export function drawingKeys(paper) {
  const keys = new Set();
  let n = 0;
  for (const s of paper?.sections || []) for (const q of s.questions || []) {
    n += 1;
    if (q.type !== "mcq") (q.parts || []).forEach((p, i) => isDrawing(p.answerSpace) && keys.add(`${n}.${i}`));
  }
  return keys;
}

// Keeps only valid pictures, and only for drawing parts. Everything else must be text.
// Returns { answers, images: { key: { mediaType, data, how } } }.
export function readAnswers(paper, raw) {
  const keys = drawingKeys(paper);
  const answers = {};
  const images = {};
  for (const [k, v] of Object.entries(raw || {})) {
    if (typeof v === "string") { answers[k] = v.slice(0, 5000); continue; }
    if (!v || typeof v !== "object" || !keys.has(k) || Object.keys(images).length >= MAX_IMAGES) continue;
    const m = DATA_URL.exec(String(v.image || ""));
    if (!m) continue;
    if (Buffer.byteLength(m[2], "base64") > MAX_BYTES) continue;
    images[k] = { mediaType: `image/${m[1]}`, data: m[2], how: v.how === "photo" ? "photo" : "draw" };
  }
  return { answers, images };
}

async function ensureBucket(supa) {
  const { error } = await supa.storage.getBucket(BUCKET);
  if (error) await supa.storage.createBucket(BUCKET, { public: false });
}

// Uploads the pictures and returns what goes in the submission: { key: { image: path, how } }.
// A picture that fails to upload is kept as { image: null, how, lost: true }, so the teacher knows.
export async function storeImages(supa, assessmentId, images) {
  const entries = Object.entries(images);
  if (!entries.length) return {};
  const day = new Date().toISOString().slice(0, 10);
  const folder = `${day}/${String(assessmentId).replace(/[^A-Za-z0-9_-]/g, "")}/${shortId(10)}`;
  const upload = (path, img) => supa.storage.from(BUCKET).upload(path, Buffer.from(img.data, "base64"), { contentType: img.mediaType, upsert: false });
  const out = {};
  let checked = false;
  for (const [k, img] of entries) {
    const path = `${folder}/${k.replace(".", "-")}.${img.mediaType === "image/png" ? "png" : "jpg"}`;
    let { error } = await upload(path, img);
    if (error && !checked) { checked = true; await ensureBucket(supa).catch(() => {}); ({ error } = await upload(path, img)); }
    out[k] = error ? { image: null, how: img.how, lost: true } : { image: path, how: img.how };
  }
  return out;
}

// Adds a short-lived link ("url") to each stored picture, for the teacher's results page.
export async function signImages(supa, subs) {
  const paths = [];
  for (const s of subs) for (const v of Object.values(s.answers || {})) if (v && typeof v === "object" && v.image) paths.push(v.image);
  if (!paths.length) return subs;
  const { data } = await supa.storage.from(BUCKET).createSignedUrls(paths, 60 * 60);
  const urls = new Map((data || []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
  return subs.map((s) => ({
    ...s,
    answers: Object.fromEntries(Object.entries(s.answers || {}).map(([k, v]) => (v && typeof v === "object" && v.image ? [k, { ...v, url: urls.get(v.image) || null }] : [k, v]))),
  }));
}

// Deletes every day folder older than KEEP_DAYS. Folders are named by upload date (YYYY-MM-DD).
export async function deleteOldImages(supa, now = new Date()) {
  const cutoff = new Date(now.getTime() - KEEP_DAYS * 86400_000).toISOString().slice(0, 10);
  const store = supa.storage.from(BUCKET);
  const { data: days, error } = await store.list("", { limit: 1000 });
  if (error) return { deleted: 0, error: error.message };
  let deleted = 0;
  for (const d of days || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.name) || d.name >= cutoff) continue;
    const files = await listAll(store, d.name);
    for (let i = 0; i < files.length; i += 500) {
      const { error: e } = await store.remove(files.slice(i, i + 500));
      if (!e) deleted += Math.min(500, files.length - i);
    }
  }
  return { deleted, cutoff };
}

async function listAll(store, prefix) {
  const out = [];
  const { data } = await store.list(prefix, { limit: 1000 });
  for (const e of data || []) {
    const path = `${prefix}/${e.name}`;
    if (e.id) out.push(path); // a file
    else out.push(...(await listAll(store, path))); // a folder
  }
  return out;
}
