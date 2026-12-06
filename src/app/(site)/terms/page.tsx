import type { Metadata } from 'next';
import { ProsePage } from '@/components/site/prose-page';
import { APP_NAME, MAX_COUNTERS_TEXT, MAX_REVISIONS_TEXT } from './text';

export const metadata: Metadata = { title: 'Terms of service' };

export default function TermsPage() {
  return (
    <ProsePage eyebrow="Legal" title="Terms of service" updated="December 2026">
      <p>These terms govern your use of {APP_NAME}. By signing in you agree to them.</p>
      <h2>1. The service</h2>
      <p>{APP_NAME} provides learning support — tutoring, explanations, feedback on your own drafts and project guidance — delivered by tutors on our team. We are a tutoring service, not a writing service.</p>
      <h2>2. Accounts</h2>
      <ul>
        <li>You sign in with a Google account and must give accurate details when you join.</li>
        <li>Tutor accounts are created by {APP_NAME}; tutors sign in with the Google account we register for them.</li>
        <li>We may suspend accounts that break these terms or our Academic Integrity Policy.</li>
      </ul>
      <h2>3. Quotes and prices</h2>
      <ul>
        <li>Submitting a request is free. We send a quote in the currency you choose. {MAX_COUNTERS_TEXT}</li>
        <li>A price is agreed only when you accept our quote or we accept your counter-offer. Nothing is owed before then.</li>
        <li>{MAX_REVISIONS_TEXT}</li>
        <li>We may decline any request, including requests that would breach our Academic Integrity Policy.</li>
      </ul>
      <h2>4. Acceptable use</h2>
      <p>You may not use {APP_NAME} for academic misconduct, harassment or fraud. Keep communication with your tutor within the workspace.</p>
      <h2>5. Disputes</h2>
      <p>If something goes wrong, open a dispute from your workspace. Our support team will review the conversation and files and decide a fair outcome.</p>
      <h2>6. Liability</h2>
      <p>{APP_NAME} provides the service “as is”. We are not responsible for the grades or academic outcomes of any student.</p>
      <h2>7. Changes</h2>
      <p>We may update these terms. Continued use after changes means you accept the updated terms.</p>
    </ProsePage>
  );
}
