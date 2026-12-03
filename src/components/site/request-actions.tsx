'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { cancelRequestAction, hireOfferAction, submitOfferAction, withdrawOfferAction } from '@/lib/actions/marketplace';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { firstName, formatPrice } from '@/lib/utils';

export function OfferForm({
  requestId,
  feePct,
  initial,
}: {
  requestId: string;
  feePct: number;
  initial?: { amount: number; deliveryDays: number; message: string };
}) {
  const [state, action] = useActionState(submitOfferAction, undefined);
  const [amount, setAmount] = useState(initial ? String(initial.amount / 100) : '');
  const e = state?.fieldErrors ?? {};
  useEffect(() => {
    if (state?.ok) toast.success(state.message);
    else if (state?.error) toast.error(state.error);
  }, [state]);

  const n = Number(amount) || 0;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="requestId" value={requestId} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Your price (Rs)" htmlFor="amount" error={e.amount}>
          <Input id="amount" name="amount" type="number" min={200} inputMode="numeric" value={amount} onChange={(ev) => setAmount(ev.target.value)} placeholder="2000" />
        </Field>
        <Field label="Delivery (days)" htmlFor="deliveryDays" error={e.deliveryDays}>
          <Input id="deliveryDays" name="deliveryDays" type="number" min={1} max={60} defaultValue={initial?.deliveryDays ?? 3} />
        </Field>
      </div>
      {n > 0 && (
        <p className="rounded-lg bg-secondary/70 px-3 py-2 text-xs text-muted-foreground">
          You receive <b className="text-foreground">{formatPrice(n * 100)}</b>. The student pays {formatPrice(Math.round(n * 100 * (1 + feePct / 100)))} incl. {feePct}% service fee.
        </p>
      )}
      <Field label="Cover message" htmlFor="message" error={e.message} hint="Explain your approach and why you’re a good fit.">
        <Textarea id="message" name="message" rows={6} defaultValue={initial?.message} placeholder="Hi! I’ve taught this topic for 5 years. Here’s how I’d help you…" />
      </Field>
      <SubmitButton className="w-full" variant="accent" pendingText="Sending…">
        {initial ? 'Update offer' : 'Send offer'}
      </SubmitButton>
    </form>
  );
}

export function WithdrawOfferButton({ offerId }: { offerId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive"
      disabled={pending}
      onClick={() =>
        confirm('Withdraw this offer?') &&
        start(async () => {
          const r = await withdrawOfferAction(offerId);
          if (r.error) toast.error(r.error);
          else toast.success('Offer withdrawn');
          router.refresh();
        })
      }
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Withdraw offer
    </Button>
  );
}

export function CancelRequestButton({ requestId }: { requestId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="outline"
      className="w-full text-destructive hover:text-destructive"
      disabled={pending}
      onClick={() =>
        confirm('Cancel this request? Helpers will no longer be able to send offers.') &&
        start(async () => {
          const r = await cancelRequestAction(requestId);
          if (r.error) toast.error(r.error);
          else toast.success('Request cancelled');
          router.refresh();
        })
      }
    >
      Cancel request
    </Button>
  );
}

export function HireButton({ offerId, name, total }: { offerId: string; name: string; total: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="success" size="sm" onClick={() => setOpen(true)}>Hire {firstName(name)}</Button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm animate-in fade-in" onClick={() => !pending && setOpen(false)}>
          <div role="dialog" aria-modal className="w-full max-w-md rounded-2xl bg-card p-7 shadow-lift animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-2xl">Hire {name}?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              You’ll pay <b className="text-foreground">{total}</b> into escrow next. {firstName(name)} starts once payment is secured.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              {['Funds stay held until you approve the delivery', 'Up to 2 free revisions', 'Other offers will be declined automatically'].map((t) => (
                <li key={t} className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-success" /> {t}</li>
              ))}
            </ul>
            <div className="mt-7 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>Not yet</Button>
              <Button
                variant="success"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await hireOfferAction(offerId);
                    if (r?.error) {
                      toast.error(r.error);
                      setOpen(false);
                    }
                  })
                }
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Continue to payment
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Fires a one-off toast from a query flag (e.g. ?posted=1) and cleans the URL. */
export function FlagToast({ show, message }: { show: boolean; message: string }) {
  const router = useRouter();
  useEffect(() => {
    if (!show) return;
    toast.success(message);
    router.replace(window.location.pathname, { scroll: false });
  }, [show, message, router]);
  return null;
}
