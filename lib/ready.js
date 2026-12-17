// A paper takes 3 to 5 minutes. If the phone loses its internet while it waits, the paper (often paid for)
// would be lost. So the finished paper is kept for a day under a ticket: a random code the teacher's page made
// and kept. The page asks for it again with the ticket. Only the paper is kept: no name, phone or email.
// Kept in the private Supabase Storage bucket "ready"; /api/cleanup deletes tickets older than a day.

export const READY_BUCKET = "ready";
const KEEP_HOURS = 24;

export const cleanTicket = (t) => (/^[a-z0-9]{16,48}$/.test(String(t || "")) ? String(t) : "");

export async function keepReady(supa, ticket, answer) {
  if (!supa || !cleanTicket(ticket)) return;
  const store = supa.storage.from(READY_BUCKET);
  const body = Buffer.from(JSON.stringify(answer));
  const put = () => store.upload(`${ticket}.json`, body, { contentType: "application/json", upsert: true });
  let { error } = await put();
  if (error) {
    const { error: missing } = await supa.storage.getBucket(READY_BUCKET);
    if (missing) await supa.storage.createBucket(READY_BUCKET, { public: false }).catch(() => {});
    ({ error } = await put());
  }
  if (error) console.error("ready: keep failed", error.message);
}

// The kept answer, or null while it is not there (still being made, failed, or older than a day).
export async function takeReady(supa, ticket) {
  if (!supa || !cleanTicket(ticket)) return null;
  const { data, error } = await supa.storage.from(READY_BUCKET).download(`${ticket}.json`);
  if (error || !data) return null;
  try { return JSON.parse(await data.text()); } catch { return null; }
}

export async function deleteOldReady(supa, now = new Date()) {
  const store = supa.storage.from(READY_BUCKET);
  const { data, error } = await store.list("", { limit: 1000, sortBy: { column: "created_at", order: "asc" } });
  if (error) return { deleted: 0, error: error.message };
  const cutoff = now.getTime() - KEEP_HOURS * 3600_000;
  const old = (data || []).filter((f) => f.id && new Date(f.created_at || f.updated_at || 0).getTime() < cutoff).map((f) => f.name);
  if (old.length) await store.remove(old);
  return { deleted: old.length };
}
