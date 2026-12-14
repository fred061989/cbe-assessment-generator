// PayHero calls this when a payment finishes. Its message is not trusted: we only use it to know which payment
// to check, then ask PayHero ourselves (lib/payments.js confirmPayment).
import { db, json } from "@/lib/server";
import { confirmPayment } from "@/lib/payments";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const r = body?.response || body || {};
  const id = String(r.ExternalReference || r.external_reference || "");
  const supa = db();
  if (supa && /^[0-9a-f-]{36}$/i.test(id)) {
    const { data: row } = await supa.from("payments").select("*").eq("id", id).maybeSingle();
    await confirmPayment(row).catch((e) => console.error("pay callback", e.message));
  }
  return json({ ok: true });
}
