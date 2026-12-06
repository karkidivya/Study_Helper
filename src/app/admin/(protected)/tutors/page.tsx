import Link from 'next/link';
import { desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { helperSubjects, subjects, users } from '@/lib/db/schema';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { getSubjects } from '@/lib/queries';
import { formatDate } from '@/lib/utils';
import { createTutor, toggleTutorListed } from '../../actions';

const ERRORS: Record<string, string> = {
  invalid: 'Please fill in every field and choose at least one subject (headline 10+ characters).',
  exists: 'An account with that email already exists.',
};

export default async function TutorsPage({ searchParams }: { searchParams: Promise<{ error?: string; created?: string }> }) {
  const { error, created } = await searchParams;
  const [tutors, allSubjects] = await Promise.all([
    db.select().from(users).where(eq(users.role, 'helper')).orderBy(desc(users.createdAt)),
    getSubjects(),
  ]);
  const links = tutors.length
    ? await db.select({ helperId: helperSubjects.helperId, name: subjects.name }).from(helperSubjects)
        .innerJoin(subjects, eq(subjects.id, helperSubjects.subjectId)).where(inArray(helperSubjects.helperId, tutors.map((t) => t.id)))
    : [];

  return (
    <>
      <h1 className="text-3xl">Tutors</h1>
      <p className="mt-1 text-muted-foreground">Tutor accounts are created here. The tutor signs in with Google using the email you enter.</p>

      <form action={createTutor} className="mt-6 space-y-4 rounded-xl border bg-card p-6 shadow-soft">
        <p className="font-semibold">Add a tutor</p>
        {error && ERRORS[error] && <p className="text-sm text-destructive">{ERRORS[error]}</p>}
        {created && <p className="text-sm text-success">Tutor added. They can now sign in with Google.</p>}
        <div className="grid gap-3 md:grid-cols-3">
          <Input name="name" placeholder="Full name" required />
          <Input name="email" type="email" placeholder="Google account email" required />
          <Input name="headline" placeholder="Headline, e.g. PhD Chemistry · 10 yrs teaching" required minLength={10} />
        </div>
        <div className="flex flex-wrap gap-2">
          {allSubjects.map((s) => (
            <label key={s.id} className="cursor-pointer rounded-full border px-3 py-1 text-xs has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground">
              <input type="checkbox" name="subjectIds" value={s.id} className="sr-only" /> {s.name}
            </label>
          ))}
        </div>
        <SubmitButton>Add tutor</SubmitButton>
      </form>

      <ul className="mt-6 divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
        {tutors.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5 text-sm">
            <Avatar name={t.name} src={t.avatarUrl} size={38} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {t.helperStatus === 'approved' ? <Link href={`/experts/${t.id}`} target="_blank" className="hover:text-primary">{t.name}</Link> : t.name}
                <span className="font-normal text-muted-foreground"> · {t.email}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {t.headline ?? 'No headline'} · {links.filter((l) => l.helperId === t.id).map((l) => l.name).join(', ') || 'no subjects'} · {t.completedCount} completed
                {t.ratingCount ? ` · ${t.ratingAvg.toFixed(1)}★` : ''} · added {formatDate(t.createdAt)}
              </p>
            </div>
            {!t.googleId && <Badge tone="muted">Hasn’t signed in yet</Badge>}
            <Badge tone={t.helperStatus === 'approved' ? 'success' : 'muted'}>{t.helperStatus === 'approved' ? 'Listed' : 'Hidden'}</Badge>
            <form action={toggleTutorListed}><input type="hidden" name="id" value={t.id} /><SubmitButton size="sm" variant="ghost">{t.helperStatus === 'approved' ? 'Hide' : 'List'}</SubmitButton></form>
          </li>
        ))}
      </ul>
    </>
  );
}
