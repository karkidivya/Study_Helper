import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, CalendarClock, Globe2, GraduationCap, Mail, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Faq } from '@/components/site/faq';
import { APP_NAME, SUPPORT_EMAIL } from '@/lib/utils';

export const metadata: Metadata = { title: 'Join our tutor team', description: `Teach students in Nepal, Australia, New Zealand, the UK, Europe and the US as part of the ${APP_NAME} team.` };

const CAREERS_FAQ: [string, string][] = [
  ['Who are you looking for?', 'Graduates, postgraduates, teachers and working professionals with strong expertise in their subject and excellent written and spoken English.'],
  ['How does work reach me?', 'Our team prices each request and assigns it to the tutor who best fits the subject, level and time zone. You don’t bid or chase students.'],
  ['What kind of work will I do?', 'Live tutoring, concept explanations, worked examples, feedback on students’ own drafts, project guidance and code reviews. We never write assessed work for submission.'],
  ['How do I sign in once I join?', 'We register your Google account email, and you sign in with Google — no separate password.'],
];

export default function CareersPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
        <div className="container relative max-w-3xl py-20">
          <p className="eyebrow !text-accent">Careers</p>
          <h1 className="mt-4 text-balance text-5xl sm:text-6xl">Teach students around the world, from wherever you are.</h1>
          <p className="mt-5 max-w-xl text-lg text-primary-foreground/75">
            Join a small team of specialist tutors. We find the students and agree the price — you focus on teaching.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="accent"><Link href="/contact">Apply via our contact form</Link></Button>
            <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10">
              <a href={`mailto:${SUPPORT_EMAIL}?subject=Tutor%20application`}><Mail className="h-4 w-4" /> Email your CV</a>
            </Button>
          </div>
        </div>
      </section>

      <section className="container py-20">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            [Users, 'Students come to you', 'Our team handles quotes and matching. Every job you get is already priced and agreed.'],
            [Globe2, 'Work across time zones', 'Students in Nepal, Australia, New Zealand, the UK, Europe and North America — deadlines are shown in your local time.'],
            [CalendarClock, 'Flexible hours', 'Tell us your availability; we only assign work that fits.'],
            [GraduationCap, 'Teach, don’t ghost-write', 'Real tutoring: explanations, live sessions and feedback that help students learn.'],
            [BadgeCheck, 'Build a public profile', 'Students’ reviews appear on your tutor profile and help us match you to more work.'],
            [Mail, 'Simple tools', 'One workspace per student for chat, files and progress — nothing to install.'],
          ].map(([Icon, t, b]) => {
            const I = Icon as typeof Users;
            return (
              <div key={t as string} className="rounded-2xl border bg-card p-6 shadow-soft">
                <I className="h-6 w-6 text-primary" />
                <h3 className="mt-4 text-xl">{t as string}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b as string}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="container max-w-3xl pb-6">
        <h2 className="mb-8 text-center text-4xl">Questions from tutors</h2>
        <Faq items={CAREERS_FAQ} />
      </section>
    </>
  );
}
