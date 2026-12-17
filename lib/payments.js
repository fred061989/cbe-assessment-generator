// Paying for papers by M-Pesa through PayHero (server only).
// The teacher types a phone number; PayHero sends the M-Pesa prompt to that phone; the teacher enters the PIN.
// A payment only counts once PayHero itself says it succeeded (we ask PayHero; a callback alone is never trusted).
// Each paid payment holds papers (1 for now). A paper is taken when setting starts and given back if setting fails,
// so a teacher who paid can try again until the paper is made.
// Teachers do not have to sign in: a payment belongs to the device it was made on (the same scrambled device code
// as the free papers), and also to the account when signed in. Only the last 3 digits of the phone number are kept.
// Vercel settings: PAYHERO_AUTH (the Basic Auth Token), PAYHERO_CHANNEL_ID, PAPER_PRICE (shillings, default 40),
// BUNDLE_PRICE (shillings for 5 papers, default 150). The 5-paper bundle needs sign-in: it belongs to the account.
import { db, hashOf } from "./server";

const API = (process.env.PAYHERO_BASE || "https://backend.payhero.co.ke/api/v2").replace(/\/$/, "");
export const PRICE = Math.max(1, Math.round(Number(process.env.PAPER_PRICE) || 40));
export const BUNDLE = { price: Math.max(1, Math.round(Number(process.env.BUNDLE_PRICE) || 150)), papers: 5 };
export const payOn = () => Boolean((process.env.PAYHERO_AUTH || "").trim() && (process.env.PAYHERO_CHANNEL_ID || "").trim());

function auth() {
  const t = (process.env.PAYHERO_AUTH || "").trim();
  return /^basic\s/i.test(t) ? t : `Basic ${t}`;
}

async function payhero(path, body) {
  const res = await fetch(`${API}/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: auth(), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(25_000),
  });
  let data = {};
  try { data = await res.json(); } catch {}
  return { ok: res.ok, status: res.status, data };
}

// "0712 345 678", "+254712345678" or "712345678" → "254712345678". Null if it is not a Kenyan mobile number.
export function cleanPhone(s) {
  let d = String(s || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "254" + d.slice(1);
  else if (/^[71]\d{8}$/.test(d)) d = "254" + d;
  return /^254[71]\d{8}$/.test(d) ? d : null;
}

// Who is paying: the signed-in teacher (if any) and this device. Rows match either.
export const payer = (user, device) => ({ user: user || null, device: hashOf("device:" + device.id) });
const mine = (q, who) => (who.user ? q.or(`user_id.eq.${who.user.id},device.eq.${who.device}`) : q.eq("device", who.device));
const lastDigits = (phone) => "…" + phone.slice(-3);

// Sends the M-Pesa prompt. Returns the payment id to check, or throws an error a teacher can read.
export async function startPayment(who, phone, origin, plan = "one") {
  const supa = db();
  if (!supa) throw new Error("Payments are not set up yet.");
  const bundle = plan === "bundle";
  if (bundle && !who.user) throw new Error("Sign in first to buy 5 papers.");
  const amount = bundle ? BUNDLE.price : PRICE;
  const { data: row, error } = await supa.from("payments")
    .insert({ user_id: who.user?.id || null, device: who.device, phone: lastDigits(phone), amount, papers: bundle ? BUNDLE.papers : 1, status: "pending" }).select("id").single();
  if (error) { console.error("payments: insert failed", error.message); throw new Error("Payments are not set up yet."); }
  const site = (process.env.SITE_URL || origin).replace(/\/$/, "");
  const t0 = Date.now();
  const r = await payhero("payments", {
    amount,
    phone_number: phone,
    channel_id: Number(process.env.PAYHERO_CHANNEL_ID),
    provider: "m-pesa",
    external_reference: row.id,
    callback_url: `${site}/elimu/api/pay/callback`,
  }).catch((e) => ({ ok: false, data: { error: e.message } }));
  const ref = r.data?.reference;
  console.log(JSON.stringify({ event: "pay_start", id: row.id, ms: Date.now() - t0, ok: r.ok && !!ref, status: r.status, payhero: r.data?.status || r.data?.error_message || r.data?.error || "" }));
  if (!r.ok || !ref) {
    await supa.from("payments").update({ status: "failed", note: String(r.data?.error_message || r.data?.error || r.status || "").slice(0, 200) }).eq("id", row.id);
    throw new Error("We could not send the M-Pesa prompt. Check the number and try again.");
  }
  await supa.from("payments").update({ reference: ref, checkout_id: r.data?.CheckoutRequestID || null }).eq("id", row.id);
  return row.id;
}

// Asks PayHero how a payment went and saves the answer. Safe to call many times.
// A payment marked "expired" (no answer from PayHero in 10 minutes) is asked about again for a day, in case
// the M-Pesa payment went through late: the teacher's money is never lost.
const expired = (row) => row?.status === "failed" && row.note === "expired" && Date.now() - new Date(row.created_at).getTime() < 24 * 3600_000;
export async function confirmPayment(row) {
  if (!row || !row.reference || (row.status !== "pending" && !expired(row))) return row;
  const supa = db();
  const t0 = Date.now();
  const r = await payhero(`transaction-status?reference=${encodeURIComponent(row.reference)}`).catch(() => null);
  const d = r?.data || {};
  const status = String(d.status || d.Status || "").toUpperCase();
  const receipt = d.provider_reference || d.third_party_reference || d.MpesaReceiptNumber || d.mpesa_receipt_number || null;
  const amount = Number(d.amount ?? d.Amount);
  // The first real payments are logged in full (no secrets in it), to confirm PayHero's answer looks as expected.
  // ms: how long PayHero took to answer; since: seconds from the prompt to this check.
  console.log(JSON.stringify({ event: "pay_status", id: row.id, ms: Date.now() - t0, since: Math.round((Date.now() - new Date(row.created_at).getTime()) / 1000), http: r?.status, answer: d }));
  if (status === "SUCCESS" && (!Number.isFinite(amount) || amount >= row.amount)) {
    await supa.from("payments").update({ status: "paid", receipt, paid_at: new Date().toISOString(), note: null }).eq("id", row.id).eq("status", row.status);
    return { ...row, status: "paid", receipt };
  }
  if (status === "FAILED" || status === "CANCELLED" || status === "CANCELED") {
    await supa.from("payments").update({ status: "failed", note: String(d.result_desc || d.ResultDesc || status).slice(0, 200) }).eq("id", row.id).eq("status", row.status);
    return { ...row, status: "failed" };
  }
  // Still waiting. After 10 minutes a prompt has expired.
  if (row.status === "pending" && Date.now() - new Date(row.created_at).getTime() > 10 * 60_000) {
    await supa.from("payments").update({ status: "failed", note: "expired" }).eq("id", row.id).eq("status", "pending");
    return { ...row, status: "failed" };
  }
  return row;
}

export async function paymentFor(who, id) {
  const supa = db();
  if (!supa || !/^[0-9a-f-]{36}$/i.test(String(id))) return null;
  const { data } = await mine(supa.from("payments").select("*").eq("id", id), who).maybeSingle();
  return data;
}

// Payments of this teacher still waiting for PayHero's answer (the page was closed before it came, and the
// callback did not arrive), or expired in the last day: asked about again, so a paid paper is never missed.
async function settle(supa, who) {
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data } = await mine(supa.from("payments").select("*").in("status", ["pending", "failed"]).gte("created_at", since).not("reference", "is", null), who).order("created_at", { ascending: false }).limit(5);
  const open = (data || []).filter((r) => r.status === "pending" || expired(r));
  await Promise.all(open.slice(0, 3).map((r) => confirmPayment(r).catch(() => null)));
}

// Papers paid for and not used yet.
export async function papersLeft(who) {
  const supa = db();
  if (!supa) return 0;
  await settle(supa, who).catch(() => {});
  const { data } = await mine(supa.from("payments").select("papers, used").eq("status", "paid"), who);
  return (data || []).reduce((t, p) => t + Math.max(0, p.papers - p.used), 0);
}

// Takes one paid paper for a paper being set. Returns give(), to give it back if setting fails, or null if none is left.
export async function takePaper(who) {
  const supa = db();
  if (!supa) return null;
  await settle(supa, who).catch(() => {});
  for (let tries = 0; tries < 4; tries++) {
    const { data } = await mine(supa.from("payments").select("id, papers, used").eq("status", "paid"), who).order("paid_at", { ascending: true });
    const p = (data || []).find((x) => x.used < x.papers);
    if (!p) return null;
    // Only counts if nobody else took the same paper at the same moment.
    const { data: took } = await supa.from("payments").update({ used: p.used + 1 }).eq("id", p.id).eq("used", p.used).select("id");
    if (took?.length) {
      return async () => {
        for (let k = 0; k < 4; k++) {
          const { data: now } = await supa.from("payments").select("used").eq("id", p.id).single();
          if (!now || now.used < 1) return;
          const { data: back } = await supa.from("payments").update({ used: now.used - 1 }).eq("id", p.id).eq("used", now.used).select("id");
          if (back?.length) return;
        }
      };
    }
  }
  return null;
}
