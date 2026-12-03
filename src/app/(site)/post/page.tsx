import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { CheckCircle2, Lightbulb, LogIn, UserRoundCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { getCurrentUser } from '@/lib/auth';
import { getSubjects } from '@/lib/queries';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { PostForm } from './post-form';

export const metadata: Metadata = { title: 'Post a request', description: 'Describe what you need help with and get offers from verified experts.' };

type SP = { title?: string; subject?: string; helper?: string };

export default async function PostPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const nextUrl = `/post?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])}`;

  if (!user) {
    return (
      <div className="container max-w-xl py-24 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-secondary"><LogIn className="h-6 w-6 text-primary" /></span>
        <h1 className="mt-6 text-4xl">Create a free account to post</h1>
        <p className="mt-3 text-muted-foreground">It takes 30 seconds. We use your account to send you offers and keep your payments protected.</p>
        {sp.title && <p className="mx-auto mt-6 max-w-md rounded-xl border bg-card px-4 py-3 text-sm italic">“{sp.title}”</p>}
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild size="lg" variant="accent"><Link href={`/signup?next=${encodeURIComponent(nextUrl)}`}>Sign up free</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href={`/login?next=${encodeURIComponent(nextUrl)}`}>Log in</Link></Button>
        </div>
      </div>
    );
  }

  if (user.role === 'helper') {
    return (
      <div className="container max-w-xl py-24 text-center">
        <h1 className="text-4xl">You’re signed in as a helper</h1>
        <p className="mt-3 text-muted-foreground">Helper accounts send offers rather than post requests. Browse open requests to find work.</p>
        <Button asChild size="lg" className="mt-8"><Link href="/requests">Browse open requests</Link></Button>
      </div>
    );
  }

  const subjects = await getSubjects();
  let invite: { id: string; name: string; avatarUrl: string | null } | undefined;
  if (sp.helper && /^[0-9a-f-]{36}$/i.test(sp.helper)) {
    const [h] = await db.select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl, s: users.helperStatus }).from(users).where(eq(users.id, sp.helper));
    if (h?.s === 'approved') invite = h;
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
                <b>{invite.name}</b> will be invited to send you an offer. Other experts can still send offers too.
              </p>
            </div>
          )}
          <PostForm subjects={subjects} defaults={{ title: sp.title, subject: sp.subject }} invite={invite} />
        </div>
        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border bg-card p-6 shadow-soft">
            <p className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4 text-accent" /> Tips for great offers</p>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {[
                'Be specific about what you don’t understand.',
                'Attach the brief or rubric so helpers can scope it.',
                'Mention your referencing style (APA, Harvard…).',
                'A realistic budget attracts the best experts.',
              ].map((t) => (
                <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border bg-primary p-6 text-primary-foreground shadow-soft">
            <p className="font-semibold">What happens next?</p>
            <ol className="mt-3 space-y-2 text-sm text-primary-foreground/75">
              <li>1. Verified experts review your request</li>
              <li>2. You receive offers — usually within the hour</li>
              <li>3. Chat, compare, and hire the best fit</li>
              <li>4. Pay into escrow; release when satisfied</li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
