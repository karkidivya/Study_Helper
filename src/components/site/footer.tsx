import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Logo } from './logo';
import { APP_NAME, SUPPORT_EMAIL } from '@/lib/utils';

const COLS = [
  {
    title: 'For students',
    links: [
      ['Get help with a problem', '/post'],
      ['Solved problems', '/solved'],
      ['Our tutors', '/experts'],
      ['Subjects', '/subjects'],
      ['Pricing', '/pricing'],
      ['How it works', '/how-it-works'],
    ],
  },
  {
    title: 'Tutors',
    links: [
      ['Join our team', '/careers'],
      ['Tutor sign-in', '/login'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['Help & FAQ', '/faq'],
      ['Contact us', '/contact'],
      ['Academic integrity', '/integrity'],
      ['Terms of service', '/terms'],
      ['Privacy policy', '/privacy'],
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-24 bg-primary text-primary-foreground">
      <div className="container grid gap-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo light />
          <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/70">
            Specialist tutors for university students in Nepal, Australia, New Zealand, the UK, Europe and the US —
            explanations, live tutoring and feedback, at a price you agree to.
          </p>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" /> Learning support only — see our integrity policy
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/50">{c.title}</h4>
            <ul className="space-y-2.5 text-sm">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-primary-foreground/80 hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container flex flex-col gap-2 py-6 text-xs text-primary-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>
          <p>
            Questions? <a href={`mailto:${SUPPORT_EMAIL}`} className="underline underline-offset-2 hover:text-white">{SUPPORT_EMAIL}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
