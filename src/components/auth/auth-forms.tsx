'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Eye, EyeOff, GraduationCap, Presentation } from 'lucide-react';
import { loginAction, signupAction } from '@/lib/actions/auth';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { cn } from '@/lib/utils';

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? 'text' : 'password'} className="pr-10" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      {state?.error && (
        <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Field label="Email" htmlFor="email" error={state?.fieldErrors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required autoFocus />
      </Field>
      <Field label="Password" htmlFor="password" error={state?.fieldErrors?.password}>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton className="w-full" size="lg" pendingText="Signing in…">
        Log in
      </SubmitButton>
    </form>
  );
}

export function SignupForm({ defaultRole, next }: { defaultRole: 'student' | 'helper'; next?: string }) {
  const [state, action] = useActionState(signupAction, undefined);
  const [role, setRole] = useState(defaultRole);
  const e = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold">I want to…</legend>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ['student', 'Get help', 'I’m a student', GraduationCap],
              ['helper', 'Help others', 'I’m a tutor / expert', Presentation],
            ] as const
          ).map(([value, title, sub, Icon]) => (
            <label
              key={value}
              className={cn(
                'cursor-pointer rounded-xl border-2 p-4 transition-all',
                role === value ? 'border-primary bg-primary/[0.04] shadow-soft' : 'border-border hover:border-primary/30'
              )}
            >
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
              <Icon className={cn('mb-2 h-5 w-5', role === value ? 'text-primary' : 'text-muted-foreground')} />
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-muted-foreground">{sub}</p>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Full name" htmlFor="name" error={e.name}>
        <Input id="name" name="name" autoComplete="name" placeholder="Sita Sharma" required />
      </Field>
      <Field label="Email" htmlFor="email" error={e.email}>
        <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
      </Field>
      <Field label="Password" htmlFor="password" error={e.password} hint="At least 8 characters">
        <PasswordInput id="password" name="password" autoComplete="new-password" required />
      </Field>
      <div>
        <label className="flex items-start gap-2.5 text-sm text-muted-foreground">
          <input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 rounded border-input accent-[hsl(var(--primary))]" />
          <span>
            I agree to the <Link href="/terms" className="text-primary underline underline-offset-2">Terms</Link> and the{' '}
            <Link href="/integrity" className="text-primary underline underline-offset-2">Academic Integrity Policy</Link>.
          </span>
        </label>
        {e.terms && <p className="mt-1 text-xs text-destructive">{e.terms}</p>}
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Creating account…">
        Create {role === 'helper' ? 'helper' : 'student'} account
      </SubmitButton>
    </form>
  );
}
