import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { AlertCircle, ArrowLeft, BadgeCheck, RotateCcw, ShieldCheck } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { RatingInline } from '@/components/ui/stars';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { contracts, offers, requests, users } from '@/lib/db/schema';
import { availableMethods } from '@/lib/payments/escrow';
import { feePercent, formatPrice, plural } from '@/lib/utils';
import { PayOptions } from './pay-options';

export default async function PayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ failed?: string }> }) {
  const { id } = await params;
  const { failed } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`/dashboard/contracts/${id}/pay`);
  const [c] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!c || c.studentId !== user.id) notFound();
  if (c.paymentStatus === 'paid' || c.status !== 'awaiting_payment') redirect(`/dashboard/contracts/${c.id}`);

  const [[req], [helper], [offer]] = await Promise.all([
    db.select().from(requests).where(eq(requests.id, c.requestId)),
    db.select().from(users).where(eq(users.id, c.helperId)),
    db.select().from(offers).where(eq(offers.id, c.offerId)),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/requests/${req.id}#offers`} className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to offers
      </Link>
      <h1 className="text-3xl sm:text-4xl">Secure your hire</h1>
      <p className="mt-1.5 text-muted-foreground">Your payment is held in escrow and released only when you approve the work.</p>

      {failed && (
        <p role="alert" className="mt-5 flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" /> The payment wasn’t completed. No money was taken — please try again.
        </p>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_340px]">
        <section className="rounded-2xl border bg-card p-6 shadow-soft">
          <h2 className="mb-4 font-sans text-sm font-semibold uppercase tracking-wider text-muted-foreground">Payment method</h2>
          <PayOptions contractId={c.id} total={formatPrice(c.total)} methods={availableMethods()} />
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border bg-card p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <Avatar name={helper.name} src={helper.avatarUrl} size={44} />
              <div>
                <p className="flex items-center gap-1 font-semibold">{helper.name} <BadgeCheck className="h-4 w-4 text-primary" /></p>
                <RatingInline avg={helper.ratingAvg} count={helper.ratingCount} />
              </div>
            </div>
            <p className="mt-4 line-clamp-2 text-sm font-medium">{req.title}</p>
            <p className="text-xs text-muted-foreground">Delivery in {plural(offer.deliveryDays, 'day')}</p>
            <dl className="mt-5 space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Helper’s price</dt><dd>{formatPrice(c.amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Service fee ({feePercent()}%)</dt><dd>{formatPrice(c.serviceFee)}</dd></div>
              <div className="flex justify-between border-t pt-3 text-base font-semibold"><dt>Total</dt><dd>{formatPrice(c.total)}</dd></div>
            </dl>
          </div>
          <ul className="space-y-2.5 rounded-2xl border bg-secondary/50 p-5 text-sm">
            <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Held in escrow until you approve</li>
            <li className="flex gap-2"><RotateCcw className="h-4 w-4 shrink-0 text-success" /> Up to 2 free revisions</li>
            <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Refund via dispute if things go wrong</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
