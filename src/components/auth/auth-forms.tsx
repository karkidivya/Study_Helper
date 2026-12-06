'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { completeOnboardingAction } from '@/lib/actions/auth';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { COUNTRIES, CURRENCIES, CURRENCY_CODES, type CurrencyCode } from '@/lib/constants';

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** A plain link: the OAuth redirect has to be a full-page navigation, not a client transition. */
export function GoogleButton({ next, label = 'Continue with Google' }: { next?: string; label?: string }) {
  const href = `/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ''}`;
  return (
    <a
      href={href}
      className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border bg-card text-[15px] font-semibold shadow-soft transition-colors hover:bg-secondary"
    >
      <GoogleLogo /> {label}
    </a>
  );
}

/** Shown after the first Google sign-in, before anything else in the app. */
export function OnboardingForm({
  defaults,
  next,
}: {
  defaults: { name: string; country: string | null; currency: CurrencyCode; institution: string | null; isTutor: boolean };
  next?: string;
}) {
  const [state, action] = useActionState(completeOnboardingAction, undefined);
  const e = state?.fieldErrors ?? {};
  const [country, setCountry] = useState(defaults.country ?? '');
  const [currency, setCurrency] = useState<CurrencyCode>(defaults.currency);
  // The browser knows the user's time zone; set after mount to avoid a hydration mismatch.
  const [timezone, setTimezone] = useState('');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '');
  }, []);

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <input type="hidden" name="timezone" value={timezone} />
      {state?.error && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" /> {state.error}
        </p>
      )}
      <Field label="Your name" htmlFor="name" error={e.name}>
        <Input id="name" name="name" defaultValue={defaults.name} autoComplete="name" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={defaults.isTutor ? 'Country you work from' : 'Country you study in'} htmlFor="country" error={e.country}>
          <Select
            id="country"
            name="country"
            value={country}
            onChange={(ev) => {
              setCountry(ev.target.value);
              const match = COUNTRIES.find((c) => c.name === ev.target.value);
              if (match) setCurrency(match.currency);
            }}
          >
            <option value="" disabled>Choose…</option>
            {COUNTRIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Currency for quotes" htmlFor="currency" error={e.currency}>
          <Select id="currency" name="currency" value={currency} onChange={(ev) => setCurrency(ev.target.value as CurrencyCode)}>
            {CURRENCY_CODES.map((c) => <option key={c} value={c}>{c} — {CURRENCIES[c].label}</option>)}
          </Select>
        </Field>
      </div>
      {!defaults.isTutor && (
        <Field label="University or school (optional)" htmlFor="institution" error={e.institution}>
          <Input id="institution" name="institution" defaultValue={defaults.institution ?? ''} placeholder="e.g. University of Melbourne" />
        </Field>
      )}
      {timezone && <p className="text-xs text-muted-foreground">Deadlines will be shown in your time zone ({timezone}).</p>}
      <div>
        <label className="flex items-start gap-2.5 text-sm text-muted-foreground">
          <input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 rounded border-input accent-[hsl(var(--primary))]" />
          <span>
            I agree to the <Link href="/terms" target="_blank" className="text-primary underline underline-offset-2">Terms</Link> and the{' '}
            <Link href="/integrity" target="_blank" className="text-primary underline underline-offset-2">Academic Integrity Policy</Link>
            {defaults.isTutor ? '.' : ', and I’ll submit only my own work.'}
          </span>
        </label>
        {e.terms && <p className="mt-1 text-xs text-destructive">{e.terms}</p>}
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Saving…">Continue</SubmitButton>
    </form>
  );
}
