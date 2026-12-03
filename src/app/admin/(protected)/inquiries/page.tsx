import { desc } from 'drizzle-orm';
import { Inbox } from 'lucide-react';
import { db } from '@/lib/db';
import { inquiries } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { SubmitButton } from '@/components/ui/submit-button';
import { timeAgo } from '@/lib/utils';
import { resolveInquiry } from '../../actions';

export default async function AdminInquiries() {
  const rows = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(200);
  return (
    <>
      <h1 className="text-3xl">Inquiries</h1>
      <div className="mt-6 space-y-3">
        {rows.length === 0 && <EmptyState icon={Inbox} title="No messages yet" />}
        {rows.map((i) => (
          <article key={i.id} className={`rounded-xl border bg-card p-5 shadow-soft ${i.isResolved ? 'opacity-60' : ''}`}>
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-semibold">{i.name}</p>
              <a href={`mailto:${i.email}`} className="text-sm text-primary">{i.email}</a>
              <Badge>{i.topic}</Badge>
              <span className="ml-auto text-xs text-muted-foreground">{timeAgo(i.createdAt)}</span>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm">{i.message}</p>
            {!i.isResolved && <form action={resolveInquiry} className="mt-3"><input type="hidden" name="id" value={i.id} /><SubmitButton size="sm" variant="outline">Mark resolved</SubmitButton></form>}
          </article>
        ))}
      </div>
    </>
  );
}
