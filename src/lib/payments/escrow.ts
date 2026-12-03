import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts, messages } from '@/lib/db/schema';
import { notify } from '@/lib/notify';
import { formatPrice } from '@/lib/utils';

/** Demo payments let the whole flow be tested without gateway keys. Never on in production unless explicitly enabled. */
export function demoPaymentsEnabled() {
  return process.env.PAYMENTS_DEMO === 'true' || process.env.NODE_ENV !== 'production';
}

export function availableMethods() {
  return {
    khalti: !!process.env.KHALTI_SECRET_KEY,
    esewa: !!process.env.ESEWA_SECRET_KEY,
    demo: demoPaymentsEnabled(),
  };
}

/**
 * Moves a contract from awaiting_payment to active once the gateway confirms.
 * Idempotent: the conditional update only matches an unpaid contract, so a
 * replayed callback can't double-notify.
 */
export async function markContractPaid(contractId: string, method: 'khalti' | 'esewa' | 'demo', reference: string) {
  const updated = await db
    .update(contracts)
    .set({
      paymentStatus: 'paid',
      paymentMethod: method,
      paymentReference: reference,
      status: 'active',
      paidAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(contracts.id, contractId), eq(contracts.paymentStatus, 'unpaid')))
    .returning();
  const c = updated[0];
  if (!c) return false;

  await db.insert(messages).values({
    contractId: c.id,
    kind: 'system',
    body: `Payment of ${formatPrice(c.total)} secured in escrow. The helper can start work now.`,
  });
  await notify(c.helperId, {
    title: 'Payment secured — you can start 🚀',
    body: `${formatPrice(c.amount)} is held in escrow for contract ${c.number}.`,
    href: `/dashboard/contracts/${c.id}`,
  });
  return true;
}
