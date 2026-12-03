'use client';

import { useState, useTransition } from 'react';
import { Loader2, Lock, FlaskConical } from 'lucide-react';
import { toast } from 'sonner';
import { cancelUnpaidAction, startPaymentAction } from '@/lib/actions/contracts';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Method = 'khalti' | 'esewa' | 'demo';

export function PayOptions({ contractId, total, methods }: { contractId: string; total: string; methods: Record<Method, boolean> }) {
  const options = (
    [
      { id: 'esewa', label: 'eSewa', sub: 'Pay with your eSewa wallet', color: 'bg-[#60bb46]', letter: 'e' },
      { id: 'khalti', label: 'Khalti', sub: 'Wallet, mobile banking or cards', color: 'bg-[#5c2d91]', letter: 'K' },
      { id: 'demo', label: 'Demo payment', sub: 'Test mode — no money moves', color: 'bg-muted-foreground', letter: '' },
    ] as const
  ).filter((o) => methods[o.id]);
  const [method, setMethod] = useState<Method | null>(options[0]?.id ?? null);
  const [pending, start] = useTransition();
  const [cancelling, startCancel] = useTransition();

  if (!options.length) {
    return <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">No payment method is configured. Please contact support.</p>;
  }

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Payment method" className="space-y-2.5">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={method === o.id}
            onClick={() => setMethod(o.id)}
            className={cn(
              'flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-all',
              method === o.id ? 'border-primary bg-primary/[0.03] shadow-soft' : 'border-border hover:border-primary/30'
            )}
          >
            <span className={cn('flex h-10 w-10 items-center justify-center rounded-lg font-bold text-white', o.color)}>
              {o.id === 'demo' ? <FlaskConical className="h-5 w-5" /> : o.letter}
            </span>
            <span className="flex-1">
              <span className="block font-semibold">{o.label}</span>
              <span className="block text-xs text-muted-foreground">{o.sub}</span>
            </span>
            <span className={cn('h-5 w-5 rounded-full border-2', method === o.id ? 'border-[6px] border-primary' : 'border-input')} />
          </button>
        ))}
      </div>
      <Button
        size="lg"
        variant="accent"
        className="w-full"
        disabled={!method || pending}
        onClick={() =>
          method &&
          start(async () => {
            const r = await startPaymentAction(contractId, method);
            if (r?.error) toast.error(r.error);
          })
        }
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Pay {total} securely
      </Button>
      <button
        type="button"
        disabled={cancelling}
        onClick={() =>
          confirm('Cancel this hire? The request will reopen and you can choose another offer.') &&
          startCancel(async () => {
            const r = await cancelUnpaidAction(contractId);
            if (r?.error) toast.error(r.error);
          })
        }
        className="w-full text-center text-sm text-muted-foreground hover:text-destructive"
      >
        {cancelling ? 'Cancelling…' : 'Changed your mind? Cancel this hire'}
      </button>
    </div>
  );
}
