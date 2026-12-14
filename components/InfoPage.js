// The frame for the Terms and Privacy pages: a plain page with a way back and a way to reach us.
import { BASE } from "@/lib/base";
import { CONTACT, UPDATED } from "@/lib/contact";
// Until the contact is filled in (lib/contact.js), the Contact us part is left out.

export function ContactLine() {
  const wa = CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp}` : "";
  if (!wa && !CONTACT.email) return null;
  return (
    <p>
      Reach us {wa && <>on <a href={wa}>WhatsApp (+{CONTACT.whatsapp})</a></>}
      {wa && CONTACT.email && " or "}
      {CONTACT.email && <>by email at <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></>}.
    </p>
  );
}

export default function InfoPage({ title, children }) {
  return (
    <main className="info">
      <a className="info-back" href={`${BASE}/`}>‹ Back to Elimu AI</a>
      <h1>{title}</h1>
      <p className="muted">Last updated: {UPDATED}</p>
      {children}
      {(CONTACT.whatsapp || CONTACT.email) && <><h2>Contact us</h2><ContactLine /></>}
      <p className="info-links"><a href={`${BASE}/terms`}>Terms of use</a> · <a href={`${BASE}/privacy`}>Privacy</a></p>
    </main>
  );
}
