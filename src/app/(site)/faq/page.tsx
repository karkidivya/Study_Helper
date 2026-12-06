import type { Metadata } from 'next';
import Link from 'next/link';
import { Faq, FAQS } from '@/components/site/faq';

export const metadata: Metadata = { title: 'Help & FAQ' };

const MORE: [string, string][] = [
  ['Can I talk to my tutor before agreeing a price?', 'Your quote comes from our team, with a note on how we’d approach your request. Once you accept, your private workspace opens and your tutor joins as soon as they’re assigned. You can share notes and files straight away.'],
  ['Can I cancel?', 'Yes — while your request is still being priced you can cancel at any time, and nothing is owed. After a price is agreed, message us in the workspace or open a dispute if something has gone wrong.'],
  ['Is my information private?', 'Requests are never public. Only our team and the tutor assigned to you can see your request, files and messages.'],
  ['Do you write assignments or essays for submission?', 'No. We teach, explain and give feedback so you can complete your own work. Requests to complete assessed work are declined — see our Academic Integrity Policy.'],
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
