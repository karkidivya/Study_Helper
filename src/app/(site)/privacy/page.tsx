import type { Metadata } from 'next';
import { ProsePage } from '@/components/site/prose-page';
import { APP_NAME, SUPPORT_EMAIL } from '@/lib/utils';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return (
    <ProsePage eyebrow="Legal" title="Privacy policy" updated="December 2026">
      <p>This policy explains what {APP_NAME} collects and why.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: name, email, password (stored only as a secure hash), and optional phone and institution.</li>
        <li>Content you create: requests, offers, messages, files and reviews.</li>
        <li>Payment references from eSewa or Khalti. We never see or store your wallet PIN or card details.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To run the marketplace: show requests to helpers, deliver messages, process payments and payouts.</li>
        <li>To keep the platform safe: verify helpers, resolve disputes, and prevent fraud and misconduct.</li>
        <li>To send service notifications about your account and jobs.</li>
      </ul>
      <h2>Who can see what</h2>
      <ul>
        <li>Requests (title, description, budget) are visible publicly; attachments only to verified helpers.</li>
        <li>Offer details are visible only to the Student who posted the request.</li>
        <li>Workspace messages are visible only to the two parties and, in a dispute, our support team.</li>
      </ul>
      <h2>Your rights</h2>
      <p>You can update your details in Settings, or email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> to request a copy or deletion of your data.</p>
    </ProsePage>
  );
}
