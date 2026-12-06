import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { subjects, users } from '@/lib/db/schema';

/** Subjects and tutors for the solved-problem editor's selects. */
export async function getEditorOptions() {
  const [subjectRows, tutorRows] = await Promise.all([
    db.select({ id: subjects.id, name: subjects.name }).from(subjects).orderBy(asc(subjects.sortOrder), asc(subjects.name)),
    db.select({ id: users.id, name: users.name }).from(users).where(eq(users.role, 'helper')).orderBy(asc(users.name)),
  ]);
  return { subjects: subjectRows, tutors: tutorRows };
}
