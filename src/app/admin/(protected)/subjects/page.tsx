import { asc } from 'drizzle-orm';
import { db } from '@/lib/db';
import { subjects } from '@/lib/db/schema';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SubmitButton } from '@/components/ui/submit-button';
import { SubjectIcon, SUBJECT_ICONS } from '@/components/site/subject-icon';
import { saveSubject, toggleSubject } from '../../actions';

export default async function AdminSubjects() {
  const rows = await db.select().from(subjects).orderBy(asc(subjects.sortOrder), asc(subjects.name));
  const icons = Object.keys(SUBJECT_ICONS);
  return (
    <>
      <h1 className="text-3xl">Subjects</h1>
      <form action={saveSubject} className="mt-6 grid gap-3 rounded-xl border bg-card p-5 shadow-soft sm:grid-cols-[1fr_1fr_160px_80px_auto]">
        <Input name="name" placeholder="Subject name" required />
        <Input name="group" placeholder="Group (e.g. Sciences)" required />
        <Select name="icon" defaultValue="BookOpen">{icons.map((i) => <option key={i}>{i}</option>)}</Select>
        <Input name="sortOrder" type="number" defaultValue={0} />
        <SubmitButton>Add</SubmitButton>
        <Input name="description" placeholder="Short description" className="sm:col-span-5" />
      </form>
      <ul className="mt-6 divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
        {rows.map((s) => (
          <li key={s.id} className={`px-5 py-3 ${s.isActive ? '' : 'opacity-50'}`}>
            <form action={saveSubject} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={s.id} />
              <SubjectIcon name={s.icon} className="h-5 w-5 text-primary" />
              <Input name="name" defaultValue={s.name} className="h-9 w-44" />
              <Input name="group" defaultValue={s.group} className="h-9 w-36" />
              <Select name="icon" defaultValue={s.icon} className="h-9 w-36">{icons.map((i) => <option key={i}>{i}</option>)}</Select>
              <Input name="sortOrder" type="number" defaultValue={s.sortOrder} className="h-9 w-20" />
              <Input name="description" defaultValue={s.description ?? ''} className="h-9 min-w-48 flex-1" />
              <SubmitButton size="sm" variant="outline">Save</SubmitButton>
              <SubmitButton size="sm" variant="ghost" formAction={toggleSubject}>{s.isActive ? 'Hide' : 'Show'}</SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
