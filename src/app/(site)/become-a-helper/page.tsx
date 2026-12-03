import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, CalendarClock, CheckCircle2, HandCoins, ShieldCheck, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Faq } from '@/components/site/faq';
import { getSiteStats } from '@/lib/queries';

export const metadata: Metadata = { title: 'Become a helper', description: 'Share your expertise, help students learn, and earn on your own schedule.' };

const HELPER_FAQ: [string, string][] = [
  ['Who can become a helper?', 'Graduates, postgraduates, teachers and working professionals with demonstrable expertise in their subjects. You’ll need to describe your qualifications and teaching experience.'],
  ['How much can I earn?', 'You set your price on every offer, and you keep 100% of it — the service fee is paid by the student. Top helpers on the platform earn a meaningful second income.'],
  ['When do I get paid?', 'Payment is secured in escrow before you start. Once the student approves your delivery, the payout is sent to your eSewa/Khalti number within 2 working days.'],
  ['What kind of work is allowed?', 'Tutoring, explanations, worked examples, feedback on drafts, proofreading, project guidance and research direction. Writing graded work for students to submit as their own is not allowed and leads to removal.'],
];

export default async function BecomeHelperPage() {
  const stats = await getSiteStats();
  return (
    <>
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
        <div className="container relative grid gap-12 py-20 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow !text-accent">For tutors & subject experts</p>
            <h1 className="mt-4 text-balance text-5xl sm:text-6xl">Turn what you know into income — on your schedule.</h1>
            <p className="mt-5 max-w-xl text-lg text-primary-foreground/75">Help students understand difficult topics, choose the work you want, and get paid securely through escrow.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="accent"><Link href="/signup?role=helper">Apply as a helper</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10"><Link href="/requests">See open requests</Link></Button>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            {[
              [`${stats.helpers}+`, 'verified helpers'],
              [`${stats.completed}+`, 'jobs completed'],
              ['100%', 'of your price is yours'],
              ['2 days', 'typical payout time'],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/[0.07] p-6 ring-1 ring-white/10">
                <dd className="font-serif text-4xl text-accent">{v}</dd>
                <dt className="mt-1 text-sm text-primary-foreground/70">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container py-20">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            [CalendarClock, 'Total flexibility', 'No minimum hours. Send offers only when you have time.'],
            [HandCoins, 'Set your own rates', 'Price each offer based on the scope and deadline.'],
            [ShieldCheck, 'Guaranteed payment', 'Students pay into escrow before you start any work.'],
            [Users, 'Students who need you', 'A steady flow of requests across school and university levels.'],
          ].map(([Icon, t, b]) => {
            const I = Icon as typeof Users;
            return (
              <div key={t as string} className="rounded-2xl border bg-card p-6 shadow-soft">
                <I className="h-6 w-6 text-primary" />
                <h3 className="mt-4 text-xl">{t as string}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{b as string}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-y bg-secondary/40">
        <div className="container grid gap-12 py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl">How to get started</h2>
            <ol className="mt-8 space-y-6">
              {[
                ['Create your account', 'Sign up as a helper — it’s free.'],
                ['Build your profile', 'Add your headline, qualifications, subjects, experience and a guide rate.'],
                ['Get verified', 'Our team reviews your profile, usually within 24 hours.'],
                ['Start sending offers', 'Pick requests in your subjects and explain how you’ll help.'],
              ].map(([t, b], i) => (
                <li key={t} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">{i + 1}</span>
                  <div><p className="font-semibold">{t}</p><p className="text-muted-foreground">{b}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl border bg-card p-8 shadow-soft">
            <h3 className="text-2xl">What we look for</h3>
            <ul className="mt-5 space-y-3">
              {[
                'A bachelor’s degree or higher in the subjects you teach (or equivalent professional experience)',
                'Clear, patient communication in English and/or Nepali',
                'A genuine interest in helping students learn',
                'Commitment to our Academic Integrity Policy',
              ].map((t) => (
                <li key={t} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" /> {t}</li>
              ))}
            </ul>
            <p className="mt-6 flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm"><BadgeCheck className="h-4 w-4 text-primary" /> Verified helpers get a badge on every offer and profile.</p>
          </div>
        </div>
      </section>

      <section className="container max-w-3xl py-20">
        <h2 className="mb-8 text-center text-4xl">Helper FAQ</h2>
        <Faq items={HELPER_FAQ} />
        <div className="mt-12 text-center"><Button asChild size="lg" variant="accent"><Link href="/signup?role=helper">Apply now — it’s free</Link></Button></div>
      </section>
    </>
  );
}
