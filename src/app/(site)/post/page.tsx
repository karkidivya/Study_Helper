import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { CheckCircle2, Lightbulb, LogIn, UserRoundCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { getCurrentUser } from '@/lib/auth';
import { getSubjects } from '@/lib/queries';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { HELP_TYPES, type HelpType } from '@/lib/constants';
import { PostForm } from './post-form';

export const metadata: Metadata = { title: 'Get a quote', description: 'Tell us what you need help with and get a quote from our tutoring team.' };

type SP = { title?: string; subject?: string; tutor?: string; type?: string };

export default async function PostPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const nextUrl = `/post?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])}`;

  if (!user) {
    return (
      <div className="container max-w-xl py-24 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-secondary"><LogIn className="h-6 w-6 text-primary" /></span>
        <h1 className="mt-6 text-4xl">Sign in to get a quote</h1>
        <p className="mt-3 text-muted-foreground">One click with Google. We use your account to send you quotes and keep your conversation with your tutor in one place.</p>
        {sp.title && <p className="mx-auto mt-6 max-w-md rounded-xl border bg-card px-4 py-3 text-sm italic">“{sp.title}”</p>}
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild size="lg" variant="accent"><Link href={`/login?next=${encodeURIComponent(nextUrl)}`}>Continue</Link></Button>
        </div>
      </div>
    );
  }

  if (!user.termsAcceptedAt) redirect(`/welcome?next=${encodeURIComponent(nextUrl)}`);

  if (user.role === 'helper') {
    return (
      <div className="container max-w-xl py-24 text-center">
        <h1 className="text-4xl">You’re signed in as a tutor</h1>
        <p className="mt-3 text-muted-foreground">Requests come from students. Your assigned jobs are in your dashboard.</p>
        <Button asChild size="lg" className="mt-8"><Link href="/dashboard/contracts">My jobs</Link></Button>
      </div>
    );
  }

  const subjects = await getSubjects();
  let invite: { id: string; name: string; avatarUrl: string | null } | undefined;
  if (sp.tutor && /^[0-9a-f-]{36}$/i.test(sp.tutor)) {
    const [h] = await db.select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl, s: users.helperStatus }).from(users).where(eq(users.id, sp.tutor));
    if (h?.s === 'approved') invite = { id: h.id, name: h.name, avatarUrl: h.avatarUrl };
  }

  return (
    <div className="border-t bg-secondary/30">
      <div className="container grid gap-8 py-12 lg:grid-cols-[1fr_320px]">
        <div>
          <p className="eyebrow">New request</p>
          <h1 className="mb-8 mt-2 text-4xl sm:text-5xl">Tell us what you’re stuck on</h1>
          {invite && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-4">
              <Avatar name={invite.name} src={invite.avatarUrl} size={40} />
              <p className="text-sm">
                <UserRoundCheck className="mr-1 inline h-4 w-4 text-primary" />
                We’ll try to assign <b>{invite.name}</b> to your request, subject to availability.
              </p>
            </div>
          )}
          <PostForm subjects={subjects} defaults={{ title: sp.title, subject: sp.subject, type: sp.type && sp.type in HELP_TYPES ? (sp.type as HelpType) : undefined, currency: user.currency }} invite={invite} />
        </div>
        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border bg-card p-6 shadow-soft">
            <p className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4 text-accent" /> Tips for a quick reply</p>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {[
                'Paste the exact problem, error message or essay question.',
                'Upload the brief or rubric, and your code or draft so far.',
                'For essays, mention the word count and referencing style (APA, Harvard…).',
                'Offer what feels fair. It’s a starting point, not a final price.',
              ].map((t) => (
                <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border bg-primary p-6 text-primary-foreground shadow-soft">
            <p className="font-semibold">What happens next?</p>
            <ol className="mt-3 space-y-2 text-sm text-primary-foreground/75">
              <li>1. Our team reviews your problem and your offer</li>
              <li>2. We accept your offer, or reply with a quote, usually within a few hours</li>
              <li>3. Accept our quote, or counter it</li>
              <li>4. We assign a tutor and you work through it together</li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
