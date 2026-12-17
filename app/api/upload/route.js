// Stores a teacher's figure image in Supabase Storage (bucket "figures") and returns its public URL.
// Up to UPLOAD_LIMIT pictures a day per network (default 60), so strangers cannot fill the storage.
// Past the limit the page keeps the picture inside the paper itself, so the teacher loses nothing.
import { dailyCap, db, getUser, json, shortId } from "@/lib/server";

export async function POST(req) {
  const supa = db();
  if (!supa) return json({ error: "Storage not set up" }, 503);
  const { dataUrl } = await req.json().catch(() => ({}));
  const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(dataUrl || "");
  if (!m) return json({ error: "Please upload a PNG, JPG or WebP image." }, 400);
  const bytes = Buffer.from(m[2], "base64");
  if (bytes.length > 2 * 1024 * 1024) return json({ error: "Image is too large (max 2 MB)." }, 413);
  const cap = await dailyCap(req, await getUser(req).catch(() => null), "upload", Number(process.env.UPLOAD_LIMIT || 60));
  if (!cap.ok) return json({ error: "Too many pictures today. Try again tomorrow." }, 429);
  const ext = m[1] === "jpeg" ? "jpg" : m[1];
  const path = `${new Date().toISOString().slice(0, 7)}/${shortId(12)}.${ext}`;
  const { error } = await supa.storage.from("figures").upload(path, bytes, { contentType: `image/${m[1]}`, upsert: false });
  if (error) return json({ error: error.message }, 500);
  await cap.log().catch(() => {});
  const { data } = supa.storage.from("figures").getPublicUrl(path);
  return json({ url: data.publicUrl });
}
