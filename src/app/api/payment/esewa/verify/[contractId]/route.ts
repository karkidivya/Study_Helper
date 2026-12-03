import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts } from '@/lib/db/schema';
import { decodeEsewaResponse, verifyEsewaPayment } from '@/lib/payments/esewa';
import { markContractPaid } from '@/lib/payments/escrow';

export async function GET(req: NextRequest, { params }: { params: Promise<{ contractId: string }> }) {
  const { contractId } = await params;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
  const [c] = await db.select().from(contracts).where(eq(contracts.id, contractId)).limit(1);
  if (!c) return NextResponse.redirect(`${appUrl}/dashboard`);
  const ws = `${appUrl}/dashboard/contracts/${c.id}`;

  const data = req.nextUrl.searchParams.get('data');
  const decoded = data ? decodeEsewaResponse(data) : null;
  if (decoded?.transaction_uuid?.startsWith(c.number)) {
    // Server-to-server status check — the redirect payload alone is not proof of payment.
    const v = await verifyEsewaPayment(decoded.transaction_uuid, c.total / 100);
    if (v?.status === 'COMPLETE') {
      await markContractPaid(c.id, 'esewa', v.ref_id || decoded.transaction_code);
      return NextResponse.redirect(`${ws}?paid=1`);
    }
  }
  return NextResponse.redirect(`${ws}/pay?failed=1`);
}
