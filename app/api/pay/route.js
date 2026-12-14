// M-Pesa payments for papers (see lib/payments.js).
//   GET                → { on, price, left }        is paying on, the price, papers already paid for
//   POST { phone }     → { id }                     sends the M-Pesa prompt to the phone
//   GET  ?id=<id>      → { status, left }           pending | paid | failed (asks PayHero while pending)
import { getUser, json } from "@/lib/server";
import { PRICE, cleanPhone, confirmPayment, papersLeft, payOn, paymentFor, startPayment } from "@/lib/payments";

export const maxDuration = 30;

export async function GET(req) {
  const user = await getUser(req);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return json({ on: payOn(), price: PRICE, left: user ? await papersLeft(user) : 0 });
  if (!user) return json({ error: "Sign in first." }, 401);
  const row = await confirmPayment(await paymentFor(user, id));
  if (!row) return json({ error: "Payment not found." }, 404);
  return json({ status: row.status, left: await papersLeft(user) });
}

export async function POST(req) {
  if (!payOn()) return json({ error: "Paying by M-Pesa is coming soon." }, 503);
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in first, so your paper is kept on your account.", signIn: true }, 401);
  const { phone: raw } = await req.json().catch(() => ({}));
  const phone = cleanPhone(raw);
  if (!phone) return json({ error: "Type a Safaricom M-Pesa number, like 0712 345 678." }, 400);
  try {
    return json({ id: await startPayment(user, phone, new URL(req.url).origin) });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}
