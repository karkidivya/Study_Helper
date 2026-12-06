import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, CheckCircle2, FileSearch, Handshake, MessageSquareReply, MessagesSquare, PackageCheck, PenSquare, RotateCcw, ShieldCheck, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Faq } from '@/components/site/faq';
import { MAX_COUNTERS } from '@/lib/constants';

export const metadata: Metadata = { title: 'How it works', description: 'Tell us what you need, agree a price with our team, and learn with a tutor who specialises in your subject.' };

const STEPS = [
  [PenSquare, 'Send us your problem', 'Coding, an essay, a problem set or a lab report: describe it, upload the brief and your work so far, and say what you’d like to offer. It’s free and there’s no obligation.'],
  [FileSearch, 'We reply to your offer', 'Our team reviews your problem and either accepts your offer or sends a quote with the turnaround and how we’d approach it, usually within a few hours.'],
  [MessageSquareReply, 'Negotiate if you like', `Happy with our quote? Accept it. Want to pay less or change the scope? Counter it, up to ${MAX_COUNTERS} times. We’ll reply quickly.`],
  [UserCheck, 'Meet your tutor', 'Once the price is agreed we assign the tutor who best fits your subject and level. They join your private workspace.'],
  [MessagesSquare, 'Learn together', 'Chat, share files, book live sessions and get feedback on your own drafts — all in one place, with deadlines in your time zone.'],
  [PackageCheck, 'Wrap up & review', 'Mark the job complete when you’re happy, or ask for up to two follow-ups. Then leave a review for your tutor.'],
] as const;

export default function HowItWorksPage() {
  return (
    <>
      <section className="border-b bg-secondary/40">
        <div className="container max-w-3xl py-20 text-center">
          <p className="eyebrow">How it works</p>
          <h1 className="mt-3 text-balance text-5xl sm:text-6xl">One team. One price you agree to.</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            No bidding wars and no browsing dozens of strangers. You tell us what you need, we agree a fair price together, and a tutor from our team helps you learn it.
          </p>
        </div>
      </section>

      <section className="container py-20">
        <ol className="mx-auto grid max-w-5xl gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(([Icon, t, b], i) => (
            <li key={t} className="relative">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Icon className="h-5 w-5" /></span>
                <span className="font-serif text-lg text-muted-foreground">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-2xl">{t}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{b}</p>
            </li>
          ))}
        </ol>
        <div className="mt-14 text-center"><Button asChild size="lg" variant="accent"><Link href="/post">Send us your problem</Link></Button></div>
      </section>

      <section className="border-y bg-card">
        <div className="container grid gap-10 py-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow">Fair pricing</p>
            <h2 className="mt-3 text-4xl">You agree the price before anything starts</h2>
            <p className="mt-4 text-muted-foreground">No price list, no subscriptions and no hidden extras. You name your offer, we meet somewhere fair, and the agreed price is the price.</p>
            <Button asChild variant="outline" className="mt-6"><Link href="/pricing">How pricing works</Link></Button>
          </div>
          <div className="rounded-2xl border bg-background p-7 shadow-soft">
            <p className="text-sm font-semibold text-muted-foreground">How a price is agreed</p>
            <ol className="mt-4 space-y-3 text-[15px]">
              <li className="flex justify-between gap-4 rounded-lg bg-primary/[0.06] px-4 py-2.5 ring-1 ring-primary/15"><span>Your offer</span><span className="text-right text-muted-foreground">what feels fair to you</span></li>
              <li className="flex justify-between gap-4 rounded-lg bg-secondary px-4 py-2.5"><span>Our quote</span><span className="text-right text-muted-foreground">what’s included and when</span></li>
              <li className="flex justify-between gap-4 rounded-lg bg-primary/[0.06] px-4 py-2.5 ring-1 ring-primary/15"><span>Your counter-offer</span><span className="text-right text-muted-foreground">optional, up to {MAX_COUNTERS} times</span></li>
              <li className="flex items-center justify-between rounded-lg bg-success/10 px-4 py-2.5 font-semibold text-success"><span className="inline-flex items-center gap-2"><Handshake className="h-4 w-4" /> Agreed</span><span>Negotiable</span></li>
            </ol>
            <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2"><RotateCcw className="h-4 w-4 text-success" /> Two follow-ups included</li>
              <li className="flex gap-2"><BadgeCheck className="h-4 w-4 text-success" /> A specialist tutor from our team</li>
              <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-success" /> Support steps in if anything goes wrong</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> Cancel free any time before you accept</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="container max-w-3xl py-20">
        <h2 className="mb-8 text-center text-4xl">Frequently asked</h2>
        <Faq />
      </section>
    </>
  );
}
