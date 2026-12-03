import type { Metadata } from 'next';
import Link from 'next/link';
import { Faq, FAQS } from '@/components/site/faq';

export const metadata: Metadata = { title: 'Help & FAQ' };

const MORE: [string, string][] = [
  ['Can I talk to a helper before hiring?', 'Each offer includes the helper’s approach and timeline. Once you hire, the private workspace opens for chat and file sharing. Keep all communication on the platform — it’s what protects you in a dispute.'],
  ['Can I cancel after hiring?', 'If you haven’t paid yet, you can cancel and choose another offer. After payment, talk to your helper first; if you can’t resolve it, open a dispute and our team will decide on a fair refund.'],
  ['Is my information private?', 'Your full name and contact details are never shown to helpers before you hire. Attachments on requests are visible only to verified helpers.'],
  ['How do helpers receive payouts?', 'Once a delivery is approved, the payout is sent to the helper’s eSewa/Khalti number within 2 working days.'],
];

export default function FaqPage() {
  return (
    <div className="container max-w-3xl py-16">
      <p className="eyebrow">Help centre</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">Frequently asked questions</h1>
      <p className="mt-3 text-muted-foreground">Still stuck? <Link href="/contact" className="text-primary underline underline-offset-2">Contact us</Link> — we reply within one working day.</p>
      <div className="mt-10"><Faq items={[...FAQS, ...MORE]} /></div>
    </div>
  );
}
