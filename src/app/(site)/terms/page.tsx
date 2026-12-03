import type { Metadata } from 'next';
import { ProsePage } from '@/components/site/prose-page';
import { APP_NAME, MAX_REVISIONS_TEXT } from './text';

export const metadata: Metadata = { title: 'Terms of service' };

export default function TermsPage() {
  return (
    <ProsePage eyebrow="Legal" title="Terms of service" updated="December 2026">
      <p>These terms govern your use of {APP_NAME}. By creating an account you agree to them.</p>
      <h2>1. The service</h2>
      <p>{APP_NAME} is a marketplace that connects students (“Students”) with independent subject experts (“Helpers”) for learning support. Helpers are independent and are not employees of {APP_NAME}.</p>
      <h2>2. Accounts</h2>
      <ul>
        <li>You must give accurate information and keep your password secure.</li>
        <li>Helpers must be verified before sending offers. We may approve, reject or remove helper profiles at our discretion.</li>
        <li>We may suspend accounts that break these terms or our Academic Integrity Policy.</li>
      </ul>
      <h2>3. Payments and escrow</h2>
      <ul>
        <li>Students pay the helper’s offer price plus a service fee when hiring. Funds are held until the Student approves the delivery.</li>
        <li>{MAX_REVISIONS_TEXT}</li>
        <li>Approved funds are paid out to the Helper, normally within 2 working days.</li>
        <li>Either party may open a dispute on a paid job. Our decision on disputes, including full or partial refunds, is final.</li>
      </ul>
      <h2>4. Acceptable use</h2>
      <p>You may not use {APP_NAME} for academic misconduct, harassment, fraud, or to move payments off-platform. Keep all communication within the workspace.</p>
      <h2>5. Liability</h2>
      <p>{APP_NAME} provides the platform “as is”. We are not responsible for the grades or academic outcomes of any Student.</p>
      <h2>6. Changes</h2>
      <p>We may update these terms. Continued use after changes means you accept the updated terms.</p>
    </ProsePage>
  );
}
