import { ChevronDown } from 'lucide-react';

export const FAQS: [string, string][] = [
  [
    'Is this allowed by my school or university?',
    'We are a learning platform: helpers explain concepts, tutor you live, give feedback on your drafts, proofread, and guide your projects. Submitting someone else’s work as your own breaks most academic codes — and our Academic Integrity Policy. Use what you learn to produce your own work.',
  ],
  [
    'How much does it cost?',
    'Posting a request is free. You set a budget range, helpers send offers, and you choose. A small service fee is added at checkout, and that’s it — no subscriptions.',
  ],
  [
    'When does the helper get paid?',
    'Your payment is held in escrow when you hire. The helper is paid only after you approve their delivery. If something goes wrong, you can request a revision or open a dispute and our team will step in.',
  ],
  [
    'How are helpers verified?',
    'Every helper submits their education, subjects and experience. Our team reviews each profile before they can send offers, and ratings from completed jobs keep quality visible.',
  ],
  [
    'How do I pay?',
    'We accept eSewa and Khalti. Payment details are processed by the gateway — we never see or store your wallet credentials.',
  ],
  [
    'What if I’m not happy with the work?',
    'You can request up to two revisions per job. If you still can’t agree, open a dispute from the job workspace and we’ll review the conversation and deliverables to reach a fair outcome, including refunds.',
  ],
];

export function Faq({ items = FAQS }: { items?: [string, string][] }) {
  return (
    <div className="divide-y rounded-xl border bg-card shadow-soft">
      {items.map(([q, a]) => (
        <details key={q} className="group px-6 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold">
            {q}
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <p className="-mt-1 pb-5 pr-8 text-[15px] leading-relaxed text-muted-foreground">{a}</p>
        </details>
      ))}
    </div>
  );
}
