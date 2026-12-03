import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { AlertTriangle, ArrowRight, Bell, Briefcase, CheckCircle2, Clock, FileStack, MessageSquareText, PenSquare, Search, ShieldCheck, Star, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ContractRow } from '@/components/dashboard/contract-row';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { notifications } from '@/lib/db/schema';
import { getHelperEarnings, getHelperOffers, getStudentRequests, getUserContracts } from '@/lib/dashboard-queries';
import { formatPrice, isWithinHours, timeAgo, firstName } from '@/lib/utils';

export default async function DashboardHome() {
  const user = await requireUser();
  const first = firstName(user.name);
  const hour = new Date().getUTCHours() + 5.75; // Nepal time
  const greeting = hour % 24 < 12 ? 'Good morning' : hour % 24 < 17 ? 'Good afternoon' : 'Good evening';

  const [contracts, recent] = await Promise.all([
    getUserContracts(user.id, user.role),
    db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(5),
  ]);
  const active = contracts.filter((c) => ['awaiting_payment', 'active', 'delivered', 'revision', 'disputed'].includes(c.status));

  if (user.role === 'student') {
    const reqs = await getStudentRequests(user.id);
    const open = reqs.filter((r) => r.status === 'open');
    const attention = [
      ...contracts.filter((c) => c.status === 'awaiting_payment').map((c) => ({ href: `/dashboard/contracts/${c.id}/pay`, icon: Wallet, text: `Complete payment to start “${c.title}”` })),
      ...contracts.filter((c) => c.status === 'delivered').map((c) => ({ href: `/dashboard/contracts/${c.id}`, icon: CheckCircle2, text: `${c.otherName} delivered “${c.title}” — review it` })),
      ...open.filter((r) => r.offerCount > 0).map((r) => ({ href: `/requests/${r.id}#offers`, icon: MessageSquareText, text: `${r.offerCount} offer(s) waiting on “${r.title}”` })),
    ];
    return (
      <div className="space-y-6">
        <Greeting greeting={greeting} name={first} sub="Here’s what’s happening with your requests." action={<Button asChild variant="accent"><Link href="/post"><PenSquare className="h-4 w-4" /> New request</Link></Button>} />
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={FileStack} label="Open requests" value={open.length} href="/dashboard/requests" />
          <StatCard icon={Briefcase} label="Active jobs" value={active.length} href="/dashboard/contracts" />
          <StatCard icon={CheckCircle2} label="Completed" value={contracts.filter((c) => c.status === 'completed').length} href="/dashboard/contracts" />
        </div>
        <Attention items={attention} />
        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <Panel title="Active jobs" href="/dashboard/contracts">
            {active.length ? <div className="divide-y">{active.slice(0, 5).map((c) => <ContractRow key={c.id} c={c} />)}</div> : (
              <div className="p-5"><EmptyState icon={Briefcase} title="No active jobs" body="When you hire a helper, the job appears here." action={<Button asChild size="sm"><Link href="/post">Post a request</Link></Button>} /></div>
            )}
          </Panel>
          <Activity items={recent} />
        </div>
      </div>
    );
  }

  /* Helper */
  const [offers, earnings] = await Promise.all([getHelperOffers(user.id), getHelperEarnings(user.id)]);
  const pendingOffers = offers.filter((o) => o.status === 'pending');
  const attention = [
    ...contracts.filter((c) => c.status === 'revision').map((c) => ({ href: `/dashboard/contracts/${c.id}`, icon: AlertTriangle, text: `Revision requested on “${c.title}”` })),
    ...contracts
      .filter((c) => c.status === 'active' && isWithinHours(c.dueAt, 48))
      .map((c) => ({ href: `/dashboard/contracts/${c.id}`, icon: Clock, text: `“${c.title}” is due ${timeAgo(c.dueAt)}` })),
  ];

  return (
    <div className="space-y-6">
      <Greeting greeting={greeting} name={first} sub="Here’s your teaching business at a glance." action={<Button asChild><Link href="/requests"><Search className="h-4 w-4" /> Find work</Link></Button>} />

      {user.helperStatus !== 'approved' && (
        <div className="flex flex-col gap-4 rounded-2xl border border-accent/40 bg-accent/10 p-6 sm:flex-row sm:items-center">
          <ShieldCheck className="h-8 w-8 shrink-0 text-[hsl(30_80%_35%)]" />
          <div className="flex-1">
            <p className="font-semibold">
              {user.helperStatus === 'pending' ? 'Your profile is under review' : user.helperStatus === 'rejected' ? 'Your profile needs changes' : 'Get verified to start earning'}
            </p>
            <p className="text-sm text-foreground/75">
              {user.helperStatus === 'pending'
                ? 'Our team usually reviews profiles within 24 hours. We’ll notify you as soon as you’re approved.'
                : 'Add your subjects, education and experience, then submit your profile for verification.'}
            </p>
          </div>
          {user.helperStatus !== 'pending' && <Button asChild><Link href="/dashboard/settings">Complete profile</Link></Button>}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label="Earned (paid out)" value={formatPrice(earnings.released)} href="/dashboard/earnings" />
        <StatCard icon={Clock} label="In escrow" value={formatPrice(earnings.inEscrow)} href="/dashboard/earnings" />
        <StatCard icon={MessageSquareText} label="Pending offers" value={pendingOffers.length} href="/dashboard/offers" />
        <StatCard icon={Star} label="Rating" value={user.ratingCount ? `${user.ratingAvg.toFixed(1)} ★` : '—'} href={`/experts/${user.id}`} />
      </div>
      <Attention items={attention} />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Active jobs" href="/dashboard/contracts">
          {active.length ? <div className="divide-y">{active.slice(0, 5).map((c) => <ContractRow key={c.id} c={c} />)}</div> : (
            <div className="p-5"><EmptyState icon={Briefcase} title="No active jobs yet" body="Send thoughtful offers on open requests — students hire helpers who explain their approach." action={<Button asChild size="sm"><Link href="/requests">Browse requests</Link></Button>} /></div>
          )}
        </Panel>
        <Activity items={recent} />
      </div>
    </div>
  );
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

function StatCard({ icon: Icon, label, value, href }: { icon: typeof Wallet; label: string; value: string | number; href: string }) {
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

function Attention({ items }: { items: { href: string; icon: typeof Wallet; text: string }[] }) {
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
