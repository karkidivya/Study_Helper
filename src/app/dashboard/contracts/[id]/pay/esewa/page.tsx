import { notFound, redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { contracts } from '@/lib/db/schema';
import { getEsewaFormData } from '@/lib/payments/esewa';
import { APP_URL, attemptSuffix } from '@/lib/utils';
import { AutoSubmit } from './auto-submit';

export default async function EsewaRedirectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const [c] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!c || c.studentId !== user.id) notFound();
  if (c.paymentStatus === 'paid') redirect(`/dashboard/contracts/${c.id}`);

  // Unique per attempt (eSewa rejects reused UUIDs); prefixed with the contract number for verification.
  const { gatewayUrl, ...fields } = getEsewaFormData({
    amount: c.total / 100,
    productCode: `${c.number}-${attemptSuffix()}`,
    successUrl: `${APP_URL}/api/payment/esewa/verify/${c.id}`,
    failureUrl: `${APP_URL}/dashboard/contracts/${c.id}/pay?failed=1`,
  });
  return <AutoSubmit action={gatewayUrl} fields={fields} />;
}
