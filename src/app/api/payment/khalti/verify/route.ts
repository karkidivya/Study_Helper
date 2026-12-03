import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts } from '@/lib/db/schema';
import { verifyKhaltiPayment } from '@/lib/payments/khalti';
import { markContractPaid } from '@/lib/payments/escrow';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const contractId = sp.get('contractId');
  const pidx = sp.get('pidx');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
  if (!contractId || !pidx) return NextResponse.redirect(`${appUrl}/dashboard`);

  const [c] = await db.select().from(contracts).where(eq(contracts.id, contractId)).limit(1);
  if (!c) return NextResponse.redirect(`${appUrl}/dashboard`);
  const ws = `${appUrl}/dashboard/contracts/${c.id}`;

  try {
    // Never trust query params: confirm status and amount with Khalti directly.
    const v = await verifyKhaltiPayment(pidx);
    if (v.status === 'Completed' && v.total_amount === c.total) {
      await markContractPaid(c.id, 'khalti', v.transaction_id || pidx);
      return NextResponse.redirect(`${ws}?paid=1`);
    }
  } catch (err) {
    console.error('Khalti verify error', err);
  }
  return NextResponse.redirect(`${ws}/pay?failed=1`);
}
