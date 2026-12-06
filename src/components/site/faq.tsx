import { ChevronDown } from 'lucide-react';

export const FAQS: [string, string][] = [
  [
    'Is this allowed by my university?',
    'We provide learning support: our tutors explain concepts, teach you live, give feedback on your own drafts and guide your projects. We don’t write assessed work for you to submit — that would break your university’s rules and our Academic Integrity Policy. Use what you learn to produce your own work.',
  ],
  [
    'How does pricing work?',
    'Every price is negotiable. Send us your problem with what you’d like to offer, in USD, AUD, NZD, GBP, EUR, NPR or INR. We accept your offer or reply with a quote, and you can counter up to three times. Nothing starts, and nothing is owed, until we both agree.',
  ],
  [
    'What kinds of assignments can you help with?',
    'Mostly coding (debugging, code reviews, algorithms), essays and reports (planning, structure, argument and feedback on your draft), maths and problem sets, lab reports and projects. Browse our Solved problems to see how our tutors explain things.',
  ],
  [
    'Who will my tutor be?',
    'A member of our team who specialises in your subject and level. Once the price is agreed we assign the best match and they join your private workspace. You can request a specific tutor from their profile, subject to availability.',
  ],
  [
    'How quickly will you reply to my offer?',
    'Usually within a few hours. Our tutors cover Nepal, Australian, New Zealand, UK, European and US time zones, and every deadline is shown in your own local time.',
  ],
  [
    'How do I sign in?',
    'With your Google account — one click, no passwords. We only receive your name, email address and profile photo from Google.',
  ],
  [
    'What if I’m not happy?',
    'Every job includes up to two follow-ups. If something still isn’t right, open a dispute from your workspace and our support team will review the conversation and help put it right.',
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
