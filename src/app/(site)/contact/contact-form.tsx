'use client';

import { useActionState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { contactAction } from '@/lib/actions/profile';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

export function ContactForm() {
  const [state, action] = useActionState(contactAction, undefined);
  const e = state?.fieldErrors ?? {};
  if (state?.ok) {
    return (
      <div className="flex flex-col items-center rounded-2xl border bg-card p-10 text-center shadow-soft">
        <CheckCircle2 className="h-10 w-10 text-success" />
        <p className="mt-4 text-xl font-semibold">Message sent</p>
        <p className="mt-1 text-muted-foreground">{state.message}</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4 rounded-2xl border bg-card p-7 shadow-soft" noValidate>
      {/* Honeypot: hidden from people, bots fill it in */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="name" error={e.name}><Input id="name" name="name" autoComplete="name" /></Field>
        <Field label="Email" htmlFor="email" error={e.email}><Input id="email" name="email" type="email" autoComplete="email" /></Field>
      </div>
      <Field label="Topic" htmlFor="topic">
        <Select id="topic" name="topic" defaultValue="general">
          <option value="general">General question</option>
          <option value="pricing">A quote or price</option>
          <option value="dispute">Problem with a session</option>
          <option value="careers">Joining our tutor team</option>
          <option value="other">Something else</option>
        </Select>
      </Field>
      <Field label="Message" htmlFor="message" error={e.message}><Textarea id="message" name="message" rows={6} /></Field>
      <SubmitButton className="w-full" size="lg" pendingText="Sending…">Send message</SubmitButton>
    </form>
  );
}
