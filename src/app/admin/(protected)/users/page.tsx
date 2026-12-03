import { desc, ilike, or } from 'drizzle-orm';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { formatDate } from '@/lib/utils';
import { toggleSuspend } from '../../actions';

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, helperStatus: users.helperStatus, isSuspended: users.isSuspended, createdAt: users.createdAt, avatarUrl: users.avatarUrl, completedCount: users.completedCount })
    .from(users)
    .where(q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`)) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(200);
  return (
    <>
      <h1 className="text-3xl">Users</h1>
      <form className="mt-5 max-w-sm"><Input name="q" defaultValue={q} placeholder="Search name or email…" /></form>
      <ul className="mt-5 divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
        {rows.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-4 px-5 py-3 text-sm">
            <Avatar name={u.name} src={u.avatarUrl} size={34} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{u.name}</p>
              <p className="text-xs text-muted-foreground">{u.email} · joined {formatDate(u.createdAt)}</p>
            </div>
            <Badge tone={u.role === 'helper' ? 'primary' : 'default'}>{u.role}{u.role === 'helper' ? ` · ${u.helperStatus}` : ''}</Badge>
            {u.isSuspended && <Badge tone="destructive">Suspended</Badge>}
            <form action={toggleSuspend}><input type="hidden" name="id" value={u.id} /><SubmitButton size="sm" variant="ghost">{u.isSuspended ? 'Reinstate' : 'Suspend'}</SubmitButton></form>
          </li>
        ))}
      </ul>
    </>
  );
}
