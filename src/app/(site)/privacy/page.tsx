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
        <li>From Google sign-in: your name, email address, profile photo and a Google account identifier. We never see your Google password.</li>
        <li>Details you give us: country, preferred currency, time zone, and optionally your university and phone number.</li>
        <li>Content you create: requests, quotes and counter-offers, messages, files and reviews.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To run the service: price your requests, assign a tutor, deliver messages and show deadlines in your time zone.</li>
        <li>To keep the service safe: resolve disputes and prevent fraud and academic misconduct.</li>
        <li>To send notifications about your requests and sessions.</li>
      </ul>
      <h2>Who can see what</h2>
      <ul>
        <li>Requests are never public. Our team sees them in order to quote and assign a tutor.</li>
        <li>Your assigned tutor sees your request, files and workspace messages, and your first name and photo.</li>
        <li>Reviews you leave appear on the tutor’s public profile with your first name only.</li>
      </ul>
      <h2>Your rights</h2>
      <p>You can update your details in Settings, or email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> to request a copy or deletion of your data.</p>
    </ProsePage>
  );
}
