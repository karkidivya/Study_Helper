'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, MessageSquareReply, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { acceptQuoteAction, cancelRequestAction, counterOfferAction } from '@/lib/actions/requests';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

export function AcceptQuoteButton({ quoteId, price }: { quoteId: string; price: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="success" onClick={() => setOpen(true)}><CheckCircle2 className="h-4 w-4" /> Accept {price}</Button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm" onClick={() => !pending && setOpen(false)}>
          <div role="dialog" aria-modal className="w-full max-w-md rounded-2xl bg-card p-7 shadow-lift animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-2xl">Accept this quote?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              You’re agreeing to <b className="text-foreground">{price}</b>. We’ll assign the best-matched tutor and open your private workspace.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              {['Up to 2 follow-ups included', 'Chat and share files with your tutor in one place', 'Support steps in if anything goes wrong'].map((t) => (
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
                    const r = await acceptQuoteAction(quoteId);
                    if (r?.error) {
                      toast.error(r.error);
                      setOpen(false);
                    }
                  })
                }
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Accept & get started
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function CounterOfferForm({ requestId, currency, countersLeft }: { requestId: string; currency: string; countersLeft: number }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(counterOfferAction, undefined);
  const router = useRouter();
  const e = state?.fieldErrors ?? {};
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message);
      router.refresh();
    } else if (state?.error) toast.error(state.error);
  }, [state, router]);

  if (!open)
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        <MessageSquareReply className="h-4 w-4" /> Make a counter-offer
      </Button>
    );
  return (
    <form action={action} className="w-full space-y-3 rounded-xl border bg-secondary/40 p-4">
      <input type="hidden" name="requestId" value={requestId} />
      <Field label={`Your price (${currency})`} htmlFor="amount" error={e.amount} hint={`${countersLeft} counter-offer${countersLeft === 1 ? '' : 's'} left`}>
        <Input id="amount" name="amount" type="number" inputMode="decimal" min={1} step="0.01" placeholder="e.g. 80" autoFocus />
      </Field>
      <Field label="Note (optional)" htmlFor="note" error={e.note}>
        <Textarea id="note" name="note" rows={2} placeholder="e.g. I only need the first two topics covered." />
      </Field>
      <div className="flex gap-2">
        <SubmitButton size="sm" pendingText="Sending…">Send counter-offer</SubmitButton>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}

export function CancelRequestButton({ requestId }: { requestId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive hover:text-destructive"
      disabled={pending}
      onClick={() =>
        confirm('Cancel this request? You can always submit a new one.') &&
        start(async () => {
          const r = await cancelRequestAction(requestId);
          if (r.error) toast.error(r.error);
          else toast.success('Request cancelled');
          router.refresh();
        })
      }
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Cancel request
    </Button>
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
