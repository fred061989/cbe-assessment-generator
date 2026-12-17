// Terms of use, with the payment and refund rule. Plain English for teachers.
import InfoPage from "@/components/InfoPage";
import { BASE } from "@/lib/base";

export const metadata = { title: "Terms of use — Elimu AI" };

export default function Terms() {
  return (
    <InfoPage title="Terms of use">
      <p>These terms explain how you may use Elimu AI. By using Elimu AI, you agree to them. Please read them.</p>

      <h2>What Elimu AI does</h2>
      <p>Elimu AI helps teachers in Kenya set assessment papers and marking schemes for CBE classes. An AI writes the questions from the strands you choose, or from your own notes, and another AI checks them.</p>
      <p>Elimu AI is a private service. It is not part of the Government or of any exam body.</p>

      <h2>Always read the paper before you use it</h2>
      <p>AI can make mistakes, even after checking. A question can be unclear, or an answer in the marking scheme can be wrong. Read every paper and its marking scheme before you give it to learners, and correct anything that is wrong. You are responsible for the papers you give your learners.</p>

      <h2>Your account</h2>
      <ul>
        <li>You can sign in with your email or your Google account. Keep your email and Google account safe.</li>
        <li>One account is for one teacher. Do not share it.</li>
      </ul>

      <h2>Paying for papers</h2>
      <ul>
        <li>You can look at sample papers for free. You can build and edit your own paper for free. You pay for a paper when you first print, download, share or put it online.</li>
        <li>After you pay, you can print the same paper again for free. You can also add or swap up to 10 questions. If you change more than 10, it counts as a new paper.</li>
        <li>You can make up to 3 whole papers with AI each day for free, to read and edit. Adding questions one by one has no such limit.</li>
        <li>You pay by M-Pesa. The price in Kenya shillings is shown before you pay. You confirm the payment with your M-Pesa PIN on your own phone.</li>
        <li>You can pay for one paper without signing in. It is kept on the phone or computer you paid on (and on your account too, if you are signed in). Print it on the same phone or computer.</li>
        <li>To buy 5 papers at once, sign in first. The papers are kept on your account, so you can use them on any phone or computer.</li>
        <li>Putting a test online for learners needs sign-in, so their results stay in your account.</li>
        <li>Prices may change. A change never affects papers you have already paid for.</li>
      </ul>

      <h2>If something goes wrong (refunds)</h2>
      <ul>
        <li><b>A paper is only counted when you first print, download or share it.</b> If that fails, try again: you do not pay twice for the same paper.</li>
        <li>Once a paper has been printed or downloaded, it counts as used, and we do not give the money back.</li>
        <li>If you paid by M-Pesa but the papers did not appear in your account, contact us with your M-Pesa message (the code at the start). We will check and add your papers.</li>
      </ul>

      <h2>Using the papers</h2>
      <ul>
        <li>You may print, share and use the papers you make, in your school and with your learners.</li>
        <li>If you add your own notes, photos or past papers, make sure you are allowed to use them.</li>
        <li>New questions are written fresh. They are not copied from exam papers or books.</li>
      </ul>

      <h2>Online tests</h2>
      <p>If you give a test online, share the link only with your own learners. Learners give only their name and admission number. See our <a href={`${BASE}/privacy`}>Privacy page</a> for how we look after them.</p>

      <h2>Fair use</h2>
      <p>Do not try to break Elimu AI, overload it, or use it for anything unlawful. We may stop an account that does this.</p>

      <h2>Changes to the service and these terms</h2>
      <p>We keep improving Elimu AI, so some parts may change. If we change these terms, we will update the date at the top of this page.</p>

      <h2>The law</h2>
      <p>These terms are under the laws of Kenya.</p>
    </InfoPage>
  );
}
