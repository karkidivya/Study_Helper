import { redirect } from 'next/navigation';
import { CheckCircle2, Quote } from 'lucide-react';
import { Logo } from '@/components/site/logo';
import { getCurrentUser } from '@/lib/auth';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect('/dashboard');
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,560px)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12">{children}</div>
      </div>
      <aside className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between p-12">
        <div className="absolute inset-0 opacity-[0.07] paper-grid" style={{ filter: 'invert(1)' }} />
        <div className="relative">
          <p className="eyebrow !text-accent">Why students choose us</p>
          <ul className="mt-6 space-y-5">
            {[
              ['Hand-picked tutors', 'Every tutor on our team is screened for subject knowledge and teaching ability.'],
              ['A price you agree to', 'Get a quote, make a counter-offer if you like, and only start once you’re happy with the price.'],
              ['Learn, don’t just submit', 'Explanations, walkthroughs and feedback that help you understand the material.'],
            ].map(([t, b]) => (
              <li key={t} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold">{t}</p>
                  <p className="text-sm text-primary-foreground/70">{b}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <figure className="relative rounded-2xl bg-white/[0.07] p-7 ring-1 ring-white/10">
          <Quote className="h-7 w-7 text-accent" />
          <blockquote className="mt-3 font-serif text-xl leading-snug">
            I was completely lost on my econometrics project. My tutor walked me through the regression step by step —
            I actually understood it by the end.
          </blockquote>
          <figcaption className="mt-4 text-sm text-primary-foreground/70">Olivia M. · Bachelor of Commerce, Melbourne</figcaption>
        </figure>
      </aside>
    </div>
  );
}
