import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { AlertTriangle, ArrowRight, Bell, Briefcase, CheckCircle2, Clock, FileStack, MessageSquareText, PenSquare, Star, UserRoundCog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ContractRow } from '@/components/dashboard/contract-row';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { notifications } from '@/lib/db/schema';
import { getStudentRequests, getUserContracts } from '@/lib/dashboard-queries';
import { NEGOTIATING, OPEN_CONTRACT } from '@/lib/constants';
import { isWithinHours, timeAgo, firstName } from '@/lib/utils';

export default async function DashboardHome() {
  const user = await requireUser();
  const first = firstName(user.name);
  const greeting = greet(user.timezone);

  const [contracts, recent] = await Promise.all([
    getUserContracts(user.id, user.role),
    db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(5),
  ]);
  const active = contracts.filter((c) => OPEN_CONTRACT.includes(c.status));

  if (user.role === 'student') {
    const reqs = await getStudentRequests(user.id);
    const pricing = reqs.filter((r) => NEGOTIATING.includes(r.status));
    const attention = [
      ...reqs.filter((r) => r.status === 'quoted').map((r) => ({ href: `/dashboard/requests/${r.id}`, icon: MessageSquareText, text: `Your quote for “${r.title}” is ready` })),
      ...contracts.filter((c) => c.status === 'delivered').map((c) => ({ href: `/dashboard/contracts/${c.id}`, icon: CheckCircle2, text: `${c.otherName ?? 'Your tutor'} shared work on “${c.title}” — take a look` })),
    ];
    return (
      <div className="space-y-6">
        <Greeting greeting={greeting} name={first} sub="Here’s what’s happening with your requests." action={<Button asChild variant="accent"><Link href="/post"><PenSquare className="h-4 w-4" /> New request</Link></Button>} />
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={FileStack} label="Being priced" value={pricing.length} href="/dashboard/requests" />
          <StatCard icon={Briefcase} label="Active sessions" value={active.length} href="/dashboard/contracts" />
          <StatCard icon={CheckCircle2} label="Completed" value={contracts.filter((c) => c.status === 'completed').length} href="/dashboard/contracts" />
        </div>
        <Attention items={attention} />
        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <Panel title="Active sessions" href="/dashboard/contracts">
            {active.length ? <div className="divide-y">{active.slice(0, 5).map((c) => <ContractRow key={c.id} c={c} />)}</div> : (
              <div className="p-5"><EmptyState icon={Briefcase} title="Nothing in progress" body="Once you accept a quote, your session with your tutor appears here." action={<Button asChild size="sm"><Link href="/post">Get a quote</Link></Button>} /></div>
            )}
          </Panel>
          <Activity items={recent} />
        </div>
      </div>
    );
  }

  /* Tutor */
  const profileIncomplete = !user.bio || !user.education;
  const attention = [
    ...contracts.filter((c) => c.status === 'revision').map((c) => ({ href: `/dashboard/contracts/${c.id}`, icon: AlertTriangle, text: `Follow-up requested on “${c.title}”` })),
    ...contracts
      .filter((c) => c.status === 'active' && isWithinHours(c.dueAt, 48))
      .map((c) => ({ href: `/dashboard/contracts/${c.id}`, icon: Clock, text: `“${c.title}” is due ${timeAgo(c.dueAt)}` })),
  ];

  return (
    <div className="space-y-6">
      <Greeting greeting={greeting} name={first} sub="Your assigned jobs at a glance." action={<Button asChild><Link href="/dashboard/contracts"><Briefcase className="h-4 w-4" /> My jobs</Link></Button>} />

      {profileIncomplete && (
        <div className="flex flex-col gap-4 rounded-2xl border border-accent/40 bg-accent/10 p-6 sm:flex-row sm:items-center">
          <UserRoundCog className="h-8 w-8 shrink-0 text-[hsl(30_80%_35%)]" />
          <div className="flex-1">
            <p className="font-semibold">Complete your tutor profile</p>
            <p className="text-sm text-foreground/75">Add your bio and qualifications — students see them when you’re assigned.</p>
          </div>
          <Button asChild><Link href="/dashboard/settings">Edit profile</Link></Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Briefcase} label="Active jobs" value={active.length} href="/dashboard/contracts" />
        <StatCard icon={CheckCircle2} label="Completed" value={contracts.filter((c) => c.status === 'completed').length} href="/dashboard/contracts?tab=completed" />
        <StatCard icon={Star} label="Rating" value={user.ratingCount ? `${user.ratingAvg.toFixed(1)} ★` : '—'} href={`/experts/${user.id}`} />
      </div>
      <Attention items={attention} />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Active jobs" href="/dashboard/contracts">
          {active.length ? <div className="divide-y">{active.slice(0, 5).map((c) => <ContractRow key={c.id} c={c} hidePrice />)}</div> : (
            <div className="p-5"><EmptyState icon={Briefcase} title="No active jobs" body="When our team assigns you to a student, the job appears here and you’ll get a notification." /></div>
          )}
        </Panel>
        <Activity items={recent} />
      </div>
    </div>
  );
}

/** Time-of-day greeting in the user's own time zone. */
function greet(timeZone: string | null) {
  let hour = new Date().getUTCHours();
  try {
    if (timeZone) hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(new Date()));
  } catch {
    /* unknown zone: fall back to UTC */
  }
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

function Greeting({ greeting, name, sub, action }: { greeting: string; name: string; sub: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl sm:text-4xl">{greeting}, {name}</h1>
        <p className="mt-1 text-muted-foreground">{sub}</p>
      </div>
      {action}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, href }: { icon: typeof Star; label: string; value: string | number; href: string }) {
  return (
    <Link href={href} className="group rounded-xl border bg-card p-5 shadow-soft transition-all hover:border-primary/25 hover:shadow-lift">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 font-serif text-3xl text-primary">{value}</p>
    </Link>
  );
}

function Attention({ items }: { items: { href: string; icon: typeof Star; text: string }[] }) {
  if (!items.length) return null;
  return (
    <div className="rounded-xl border border-primary/15 bg-card shadow-soft">
      <p className="border-b px-5 py-3 text-sm font-semibold">Needs your attention</p>
      <ul className="divide-y">
        {items.slice(0, 6).map((i) => (
          <li key={i.href + i.text}>
            <Link href={i.href} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-secondary/50">
              <i.icon className="h-4 w-4 shrink-0 text-accent" />
              <span className="flex-1">{i.text}</span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Panel({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-soft">
      <div className="flex items-center justify-between border-b px-5 py-3">
        <h2 className="font-sans text-sm font-semibold">{title}</h2>
        <Link href={href} className="text-xs font-semibold text-primary hover:underline">View all</Link>
      </div>
      {children}
    </section>
  );
}

function Activity({ items }: { items: (typeof notifications.$inferSelect)[] }) {
  return (
    <Panel title="Recent activity" href="/dashboard/notifications">
      {items.length ? (
        <ul className="divide-y">
          {items.map((n) => (
            <li key={n.id}>
              <Link href={n.href ?? '/dashboard/notifications'} className="flex gap-3 px-5 py-3.5 hover:bg-secondary/50">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? 'bg-muted' : 'bg-accent'}`} />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 px-5 py-8 text-sm text-muted-foreground"><Bell className="h-4 w-4" /> Nothing yet.</p>
      )}
    </Panel>
  );
}
