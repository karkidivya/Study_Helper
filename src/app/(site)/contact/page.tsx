import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, LifeBuoy, Mail } from 'lucide-react';
import { SUPPORT_EMAIL } from '@/lib/utils';
import { SocialLinks } from '@/components/site/social-links';
import { ContactForm } from './contact-form';

export const metadata: Metadata = { title: 'Contact us' };

export default function ContactPage() {
  return (
    <div className="container grid gap-12 py-16 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <p className="eyebrow">Contact</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">We’re here to help</h1>
        <p className="mt-4 text-lg text-muted-foreground">Questions about a quote, a session, or joining our tutor team? Send us a message.</p>
        <ul className="mt-10 space-y-6">
          <li className="flex gap-4"><Mail className="h-5 w-5 text-primary" /><div><p className="font-semibold">Email</p><a href={`mailto:${SUPPORT_EMAIL}`} className="text-muted-foreground hover:text-primary">{SUPPORT_EMAIL}</a></div></li>
          <li className="flex gap-4"><Clock className="h-5 w-5 text-primary" /><div><p className="font-semibold">Response time</p><p className="text-muted-foreground">Within one working day (Sun–Fri)</p></div></li>
          <li className="flex gap-4"><LifeBuoy className="h-5 w-5 text-primary" /><div><p className="font-semibold">Problem with an active job?</p><p className="text-muted-foreground">Open a dispute from the job workspace — it’s the fastest way to reach our resolution team.</p></div></li>
        </ul>
        <SocialLinks heading="Follow us" className="mt-10" />
        <p className="mt-10 text-sm text-muted-foreground">Quick answers in our <Link href="/faq" className="text-primary underline underline-offset-2">Help & FAQ</Link>.</p>
      </div>
      <ContactForm />
    </div>
  );
}
