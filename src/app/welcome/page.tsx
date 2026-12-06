import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/site/logo';
import { OnboardingForm } from '@/components/auth/auth-forms';
import { getCurrentUser, safeNext } from '@/lib/auth';

export const metadata: Metadata = { title: 'Welcome', robots: { index: false } };

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`);
  if (user.termsAcceptedAt) redirect(safeNext(next));
  const isTutor = user.role === 'helper';

  return (
    <div className="min-h-screen bg-secondary/30">
      <div className="container py-8"><Logo /></div>
      <div className="container max-w-lg pb-20">
        <div className="rounded-2xl border bg-card p-8 shadow-lift">
          <p className="eyebrow">One last step</p>
          <h1 className="mt-2 text-3xl sm:text-4xl">{isTutor ? 'Welcome to the team' : 'Welcome!'}</h1>
          <p className="mb-7 mt-2 text-muted-foreground">
            {isTutor
              ? 'Confirm a few details, then complete your tutor profile.'
              : 'Tell us where you study so we can quote in your currency and show deadlines in your time zone.'}
          </p>
          <OnboardingForm
            next={next}
            defaults={{ name: user.name, country: user.country, currency: user.currency, institution: user.institution, isTutor }}
          />
          <p className="mt-6 text-center text-xs text-muted-foreground">Signed in as {user.email}</p>
        </div>
      </div>
    </div>
  );
}
