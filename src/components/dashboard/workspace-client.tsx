'use client';

import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, PackageCheck, RotateCcw, Send, Star } from 'lucide-react';
import { toast } from 'sonner';
import { approveDeliveryAction, leaveReviewAction, openDisputeAction, requestRevisionAction, sendMessageAction } from '@/lib/actions/contracts';
import { AttachmentsInput } from '@/components/site/attachments-input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { cn, firstName } from '@/lib/utils';
import type { FormState } from '@/lib/actions/auth';

/** Re-fetches server data periodically so new messages appear without a reload. */
export function AutoRefresh({ seconds = 10 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === 'visible' && router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}

/** Keeps the thread scrolled to the newest message (scrolls only its container, not the page). */
export function ScrollToBottom({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current?.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }, [count]);
  return <div ref={ref} />;
}

export function Composer({ contractId, canDeliver }: { contractId: string; canDeliver: boolean }) {
  const [deliver, setDeliver] = useState(false);
  const [key, setKey] = useState(0); // remount to clear the form + attachments after send
  const formRef = useRef<HTMLFormElement>(null);
  const [, action] = useActionState(async (prev: FormState, fd: FormData) => {
    const res = await sendMessageAction(prev, fd);
    if (res?.error) toast.error(res.error);
    if (res?.ok) {
      if (fd.get('deliver') === '1') toast.success('Shared! The student has been notified.');
      setDeliver(false);
      setKey((k) => k + 1);
    }
    return res;
  }, undefined);

  return (
    <form key={key} ref={formRef} action={action} className={cn('border-t p-4 transition-colors', deliver && 'bg-success/[0.04]')}>
      <input type="hidden" name="contractId" value={contractId} />
      <input type="hidden" name="deliver" value={deliver ? '1' : '0'} />
      {canDeliver && (
        <div className="mb-3 inline-flex rounded-lg border bg-card p-0.5 text-xs font-medium">
          <button type="button" onClick={() => setDeliver(false)} className={cn('rounded-md px-3 py-1.5', !deliver && 'bg-primary text-primary-foreground')}>Message</button>
          <button type="button" onClick={() => setDeliver(true)} className={cn('inline-flex items-center gap-1 rounded-md px-3 py-1.5', deliver && 'bg-success text-success-foreground')}>
            <PackageCheck className="h-3.5 w-3.5" /> Share work
          </button>
        </div>
      )}
      <Textarea
        name="body"
        rows={deliver ? 4 : 2}
        className="min-h-0 resize-none bg-background"
        placeholder={deliver ? 'Summarise what you’re sharing (notes, worked examples, feedback) and how the student should use it…' : 'Write a message…'}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) formRef.current?.requestSubmit();
        }}
      />
      <div className="mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1"><AttachmentsInput compact /></div>
        <SubmitButton size="sm" variant={deliver ? 'success' : 'default'} className="h-9 shrink-0" pendingText="Sending">
          {deliver ? <><PackageCheck className="h-4 w-4" /> Share</> : <><Send className="h-4 w-4" /> Send</>}
        </SubmitButton>
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">⌘/Ctrl + Enter to send. Keep all communication here — it helps our support team if anything goes wrong.</p>
    </form>
  );
}

export function StudentDeliveryActions({ contractId, revisionsLeft }: { contractId: string; revisionsLeft: number }) {
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<'none' | 'revision'>('none');
  const [note, setNote] = useState('');
  const router = useRouter();
  const run = (fn: () => Promise<{ ok?: boolean; error?: string }>, success: string) =>
    start(async () => {
      const r = await fn();
      if (r.error) toast.error(r.error);
      else {
        toast.success(success);
        setMode('none');
        router.refresh();
      }
    });

  return (
    <div className="rounded-xl border-2 border-success/30 bg-success/[0.04] p-5">
      <p className="flex items-center gap-2 font-semibold"><PackageCheck className="h-5 w-5 text-success" /> Your tutor shared their work</p>
      <p className="mt-1 text-sm text-muted-foreground">Happy with it? Mark the job complete. Still unclear on something? Ask for a follow-up ({revisionsLeft} left).</p>
      {mode === 'revision' ? (
        <div className="mt-4 space-y-2">
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should be changed or explained further?" />
          <div className="flex gap-2">
            <Button size="sm" disabled={pending} onClick={() => run(() => requestRevisionAction(contractId, note), 'Follow-up requested')}>
              {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Send follow-up request
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMode('none')}>Cancel</Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="success"
            disabled={pending}
            onClick={() => confirm('Mark this job as complete?') && run(() => approveDeliveryAction(contractId), 'Marked complete — thank you!')}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Mark complete
          </Button>
          {revisionsLeft > 0 && (
            <Button variant="outline" onClick={() => setMode('revision')}><RotateCcw className="h-4 w-4" /> Ask for a follow-up</Button>
          )}
        </div>
      )}
    </div>
  );
}

export function DisputeButton({ contractId }: { contractId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive">
        <AlertTriangle className="h-3.5 w-3.5" /> Report a problem / open dispute
      </button>
    );
  return (
    <div className="space-y-2 rounded-lg border border-destructive/20 bg-destructive/[0.03] p-3">
      <p className="text-sm font-semibold">Open a dispute</p>
      <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain what went wrong. Our team will review the workspace." />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await openDisputeAction(contractId, reason);
              if (r.error) toast.error(r.error);
              else {
                toast.success('Dispute opened. Support will be in touch.');
                setOpen(false);
                router.refresh();
              }
            })
          }
        >
          Submit dispute
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}

export function ReviewForm({ contractId, helperName }: { contractId: string; helperName: string }) {
  const [state, action] = useActionState(leaveReviewAction, undefined);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  useEffect(() => {
    if (state?.ok) toast.success(state.message);
    if (state?.error) toast.error(state.error);
  }, [state]);
  const labels = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
  return (
    <form action={action} className="rounded-xl border bg-card p-5 shadow-soft">
      <input type="hidden" name="contractId" value={contractId} />
      <input type="hidden" name="rating" value={rating || ''} />
      <p className="font-semibold">How was your experience with {firstName(helperName)}?</p>
      <div className="mt-3 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" onClick={() => setRating(i)} onMouseEnter={() => setHover(i)} aria-label={`${i} star${i > 1 ? 's' : ''}`}>
            <Star className={cn('h-7 w-7 transition-colors', i <= (hover || rating) ? 'fill-accent text-accent' : 'fill-muted text-muted')} />
          </button>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">{labels[hover || rating]}</span>
      </div>
      {state?.fieldErrors?.rating && <p className="mt-1 text-xs text-destructive">{state.fieldErrors.rating}</p>}
      <Textarea name="comment" rows={3} className="mt-3" placeholder="What did they help you understand? Would you recommend them?" />
      {state?.fieldErrors?.comment && <p className="mt-1 text-xs text-destructive">{state.fieldErrors.comment}</p>}
      <SubmitButton className="mt-3" pendingText="Submitting…">Submit review</SubmitButton>
    </form>
  );
}
