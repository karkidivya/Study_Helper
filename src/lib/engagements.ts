import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts, messages, quotes, requests, type Quote, type Request } from '@/lib/db/schema';
import { notify } from '@/lib/notify';
import { contractNumber, formatPrice } from '@/lib/utils';

/**
 * Closes the negotiation on a request by accepting `quote`, and opens the
 * engagement (contract) that the team then assigns a tutor to.
 *
 * Idempotent and safe without transactions (neon-http): the quote is claimed
 * with a conditional update first, so a double click or a race between the
 * student and the team accepts at most once. Returns the contract id.
 */
export async function acceptQuote(quote: Quote, request: Request, by: 'student' | 'team'): Promise<string | null> {
  const [existing] = await db.select({ id: contracts.id }).from(contracts).where(eq(contracts.requestId, request.id));
  if (existing) return existing.id;

  const claimed = await db
    .update(quotes)
    .set({ status: 'accepted', respondedAt: new Date() })
    .where(and(eq(quotes.id, quote.id), eq(quotes.status, 'pending')))
    .returning({ id: quotes.id });
  if (!claimed.length) return null;

  const [c] = await db
    .insert(contracts)
    .values({
      number: contractNumber(),
      requestId: request.id,
      quoteId: quote.id,
      studentId: request.studentId,
      amount: quote.amount,
      currency: request.currency,
      dueAt: new Date(Date.now() + quote.turnaroundDays * 86_400_000),
    })
    .onConflictDoNothing({ target: contracts.requestId })
    .returning({ id: contracts.id });
  if (!c) {
    const [again] = await db.select({ id: contracts.id }).from(contracts).where(eq(contracts.requestId, request.id));
    return again?.id ?? null;
  }

  await db
    .update(requests)
    .set({ status: 'agreed', agreedAmount: quote.amount, updatedAt: new Date() })
    .where(eq(requests.id, request.id));

  const price = formatPrice(quote.amount, request.currency);
  // The workspace is shared with the tutor, who doesn't see the price: keep it out of the thread.
  await db.insert(messages).values({
    contractId: c.id,
    kind: 'system',
    body:
      by === 'student'
        ? 'Price agreed. Our team is assigning the best-matched tutor — you’ll be notified when they join.'
        : 'Our team accepted your offer. We’re assigning the best-matched tutor — you’ll be notified when they join.',
  });
  if (by === 'team') {
    await notify(request.studentId, {
      title: 'Your offer was accepted ✅',
      body: `We agreed on ${price} for “${request.title.slice(0, 60)}”. A tutor will be assigned shortly.`,
      href: `/dashboard/contracts/${c.id}`,
    });
  }
  return c.id;
}
