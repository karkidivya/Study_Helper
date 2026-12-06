import type { Metadata } from 'next';
import { CheckCircle2, XCircle } from 'lucide-react';
import { ProsePage } from '@/components/site/prose-page';
import { APP_NAME } from '@/lib/utils';

export const metadata: Metadata = { title: 'Academic integrity policy' };

export default function IntegrityPage() {
  return (
    <ProsePage eyebrow="Our commitment" title="Academic integrity policy" updated="December 2026">
      <p className="text-lg">
        {APP_NAME} exists to help students <b>learn</b>. Our tutors explain, teach, give feedback and guide — so the
        work you submit is genuinely yours, and you understand it.
      </p>
      <div className="not-prose grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-success/30 bg-success/[0.04] p-5">
          <p className="font-semibold text-success">Encouraged</p>
          <ul className="mt-3 space-y-2 text-sm">
            {['Explaining concepts and methods', 'Worked examples on similar problems', 'Live tutoring and exam preparation', 'Feedback on your own drafts', 'Proofreading for language and clarity', 'Guidance on structure, research and referencing', 'Code reviews and debugging walkthroughs'].map((t) => (
              <li key={t} className="!ml-0 flex !list-none gap-2 !pl-0"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-destructive/30 bg-destructive/[0.04] p-5">
          <p className="font-semibold text-destructive">Not allowed</p>
          <ul className="mt-3 space-y-2 text-sm">
            {['Writing graded work for submission as your own', 'Taking exams, quizzes or tests on your behalf', 'Logging into your school or university systems', 'Sharing or reselling exam papers or answer keys', 'Plagiarised or AI-generated work presented as original'].map((t) => (
              <li key={t} className="!ml-0 flex !list-none gap-2 !pl-0"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /> {t}</li>
            ))}
          </ul>
        </div>
      </div>
      <h2>Your responsibility as a student</h2>
      <p>You are responsible for following your institution’s rules. Use what you learn from your tutor to produce your own work, and cite any sources appropriately.</p>
      <h2>How we enforce it</h2>
      <p>Our team reviews every request before quoting, and declines requests that ask for assessed work to be completed for submission. Our tutors focus on teaching and will not produce work for you to hand in. Tutors who break this policy are removed from the team.</p>
      <h2>Reporting</h2>
      <p>If you’re asked for, or offered, anything that breaks this policy, contact us through the <a href="/contact">contact page</a>. We review every report.</p>
    </ProsePage>
  );
}
