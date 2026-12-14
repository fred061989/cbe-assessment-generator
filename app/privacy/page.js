// Privacy: what Elimu AI keeps and why. It must match what the code does (lib/server.js, app/api/*).
import InfoPage from "@/components/InfoPage";

export const metadata = { title: "Privacy — Elimu AI" };

export default function Privacy() {
  return (
    <InfoPage title="Privacy">
      <p>This page explains what Elimu AI keeps about you and your learners, and why. We follow the Data Protection Act, 2019 of Kenya.</p>

      <h2>If you are not signed in</h2>
      <ul>
        <li>We keep no personal data about you: no name, no email and no phone number. (If you pay, see "When you pay" below.)</li>
        <li>To count free papers and stop misuse, we keep a random code on your device (a cookie) and a scrambled form of your internet address. Neither can tell us who you are.</li>
        <li>Your choices on the form, and your recent papers, are saved on your own phone or computer, not on our servers.</li>
      </ul>

      <h2>If you sign in</h2>
      <ul>
        <li>We keep your email address. If you sign in with Google, we also get the name and photo on your Google account.</li>
        <li>We keep the papers you save, so you can open them again on any device.</li>
      </ul>

      <h2>When you pay</h2>
      <p>Payments go through PayHero by M-Pesa. You do not need to sign in to pay. We keep a short record of each payment: the amount, the date, the M-Pesa code and only the last 3 digits of the phone number. We need this record to give you your paper and to help you if something goes wrong. We never see your M-Pesa PIN. PayHero keeps its own record of the payment, as every M-Pesa payment service must.</p>

      <h2>Your notes, photos and past papers</h2>
      <p>Notes, photos and past papers you add are used only to set that one paper. We do not keep them.</p>

      <h2>The questions</h2>
      <p>When a paper is made, its new questions may be kept in our question library, without your name or any details about you. Checked questions from the library may then appear in other teachers' papers.</p>

      <h2>Learners and online tests</h2>
      <ul>
        <li>When learners take a test online, we keep their name, admission number, answers and marks, so their teacher can see the results.</li>
        <li>Pictures that learners draw in a test are deleted after 60 days.</li>
        <li>Photos of printed scripts that a teacher marks with the camera are used only for marking. We do not keep the photos, only the marks the teacher saves.</li>
        <li>Only the teacher who set the test can see the results.</li>
      </ul>

      <h2>Who else handles the data</h2>
      <p>We use trusted companies to run Elimu AI. Some of their computers are outside Kenya.</p>
      <ul>
        <li><b>Anthropic</b> (United States) runs the AI that writes, checks and marks papers. It receives the paper details, and any notes or photos you add. Under its business terms, it does not use them to train its AI.</li>
        <li><b>Supabase</b> stores accounts, saved papers and test results.</li>
        <li><b>Vercel</b> hosts the website.</li>
        <li><b>PayHero</b> handles M-Pesa payments.</li>
      </ul>
      <p>We do not sell your data, and we do not show adverts.</p>

      <h2>Your rights</h2>
      <p>You can ask us to show you the data we keep about you, to correct it, or to delete it and your account. Just contact us. If you are not happy with how we handle your data, you can complain to the Office of the Data Protection Commissioner (ODPC).</p>
    </InfoPage>
  );
}
