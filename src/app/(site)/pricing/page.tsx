import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Handshake, MessageSquareReply, PenSquare, Reply } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HELP_TYPES, MAX_COUNTERS, MAX_REVISIONS, type HelpType } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'No fixed price list: you tell us what you’d like to offer for help with your coding, essay or problem set, and we agree a price together.',
};

const TYPES = (Object.keys(HELP_TYPES) as HelpType[]).filter((k) => k !== 'other');

export default function PricingPage() {
  return (
    <div className="container max-w-4xl py-16">
      <p className="eyebrow">Pricing</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">Every price is negotiable</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
        There’s no fixed price list. You tell us what you’d like to offer, and we agree a fair price together based on the size of the problem, your level and your deadline.
      </p>

      <ol className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          [PenSquare, 'You make an offer', 'Describe your problem, upload the brief and say what you’d like to pay.'],
          [Reply, 'We accept or reply', `We accept your offer, or send a quote with what’s included. You can counter up to ${MAX_COUNTERS} times.`],
          [Handshake, 'Agree, then start', 'Nothing is owed and no work starts until we both agree the price.'],
        ].map(([Icon, title, body], i) => {
          const I = Icon as typeof PenSquare;
          return (
            <li key={i} className="rounded-2xl border bg-card p-6 shadow-soft">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><I className="h-5 w-5" /></span>
              <p className="mt-4 font-semibold">{i + 1}. {title as string}</p>
              <p className="mt-1 text-sm text-muted-foreground">{body as string}</p>
            </li>
          );
        })}
      </ol>

      <div className="mt-10 overflow-hidden rounded-xl border bg-card shadow-soft">
        <table className="w-full text-[15px]">
          <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-5 py-3 font-semibold">Type of assignment</th><th className="px-5 py-3 text-right font-semibold">Price</th></tr>
          </thead>
          <tbody className="divide-y">
            {TYPES.map((k) => (
              <tr key={k}>
                <td className="px-5 py-4">
                  <p className="font-medium">{HELP_TYPES[k].label}</p>
                  <p className="text-sm text-muted-foreground">{HELP_TYPES[k].hint}</p>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-right">
                  <Link href={`/post?type=${k}`} className="font-serif text-lg text-primary hover:underline">Negotiable</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-10 grid gap-6 rounded-2xl border bg-secondary/40 p-7 md:grid-cols-[1fr_auto] md:items-center">
        <ul className="space-y-2 text-sm">
          {[
            'Free to ask, with no obligation until you accept',
            'What shapes a price: how big the problem is, your level, your deadline, and whether you want live sessions',
            `Up to ${MAX_REVISIONS} follow-ups included once a price is agreed`,
            'Offer in USD, AUD, NZD, GBP, EUR, NPR or INR',
          ].map((t) => (
            <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t}</li>
          ))}
        </ul>
        <Button asChild size="lg" variant="accent"><Link href="/post"><MessageSquareReply className="h-4 w-4" /> Make an offer</Link></Button>
      </div>
    </div>
  );
}
