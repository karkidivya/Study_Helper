import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, CheckCircle2, CreditCard, FileSearch, MessagesSquare, PackageCheck, PenSquare, RotateCcw, Send, ShieldCheck, Star, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Faq } from '@/components/site/faq';
import { feePercent } from '@/lib/utils';

export const metadata: Metadata = { title: 'How it works', description: 'Post a request, compare offers from verified experts, and pay only when you’re satisfied.' };

const STUDENT = [
  [PenSquare, 'Post your request', 'Describe the topic, what you’ve tried and where you’re stuck. Add your brief, set a budget range and deadline. Posting is free.'],
  [FileSearch, 'Receive offers', 'Verified experts in your subject send offers with their price, timeline and approach. Most requests get their first offer within 30 minutes.'],
  [UserCheck, 'Compare & hire', 'Check ratings, reviews, qualifications and past jobs. Hire the expert who fits — other offers are declined automatically.'],
  [CreditCard, 'Pay into escrow', 'Pay with eSewa or Khalti. Your money is held safely — the helper can see it’s secured, but can’t touch it yet.'],
  [MessagesSquare, 'Work together', 'Chat, share files and ask questions in a private workspace. Everything is recorded in case you need support.'],
  [PackageCheck, 'Approve & review', 'Review the delivery. Approve to release payment, or request up to two free revisions. Then leave a review.'],
] as const;

const HELPER = [
  [BadgeCheck, 'Apply & get verified', 'Create your profile with your qualifications and subjects. Our team reviews every application.'],
  [Send, 'Send offers', 'Browse open requests and send offers on the ones that match your expertise, at your own price.'],
  [ShieldCheck, 'Work with confidence', 'You only start once the student’s payment is secured in escrow — no chasing invoices.'],
  [Star, 'Get paid & grow', 'Payment is released when the student approves. Great reviews bring you more work.'],
] as const;

export default function HowItWorksPage() {
  return (
    <>
      <section className="border-b bg-secondary/40">
        <div className="container max-w-3xl py-20 text-center">
          <p className="eyebrow">How it works</p>
          <h1 className="mt-3 text-balance text-5xl sm:text-6xl">Simple for students. Fair for experts.</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            A transparent marketplace where you choose who helps you, see the price upfront, and stay in control of your money until you’re happy.
          </p>
        </div>
      </section>

      <section className="container py-20">
        <h2 className="text-center text-4xl">For students</h2>
        <ol className="mx-auto mt-12 grid max-w-5xl gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {STUDENT.map(([Icon, t, b], i) => (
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
        <div className="mt-14 text-center"><Button asChild size="lg" variant="accent"><Link href="/post">Post a request</Link></Button></div>
      </section>

      <section className="border-y bg-card">
        <div className="container grid gap-10 py-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow">Transparent pricing</p>
            <h2 className="mt-3 text-4xl">You see the full price before you pay</h2>
            <p className="mt-4 text-muted-foreground">No subscriptions, no hidden charges. The helper names their price; we add a small service fee that keeps the platform safe and supported.</p>
          </div>
          <div className="rounded-2xl border bg-background p-7 shadow-soft">
            <p className="text-sm font-semibold text-muted-foreground">Example</p>
            <dl className="mt-4 space-y-3 text-[15px]">
              <div className="flex justify-between"><dt>Helper’s offer</dt><dd>Rs 2,000</dd></div>
              <div className="flex justify-between"><dt>Service fee ({feePercent()}%)</dt><dd>Rs {(2000 * feePercent() / 100).toLocaleString('en-IN')}</dd></div>
              <div className="flex justify-between border-t pt-3 text-lg font-semibold"><dt>You pay</dt><dd>Rs {(2000 * (1 + feePercent() / 100)).toLocaleString('en-IN')}</dd></div>
            </dl>
            <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> Helper receives the full Rs 2,000</li>
              <li className="flex gap-2"><RotateCcw className="h-4 w-4 text-success" /> Two free revisions included</li>
              <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-success" /> Refund through dispute if the work isn’t delivered</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="container py-20">
        <h2 className="text-center text-4xl">For helpers</h2>
        <ol className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-2 lg:grid-cols-4">
          {HELPER.map(([Icon, t, b]) => (
            <li key={t} className="rounded-2xl border bg-card p-6 shadow-soft">
              <Icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 text-xl">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 text-center"><Button asChild size="lg"><Link href="/become-a-helper">Become a helper</Link></Button></div>
      </section>

      <section className="container max-w-3xl">
        <h2 className="mb-8 text-center text-4xl">Frequently asked</h2>
        <Faq />
      </section>
    </>
  );
}
