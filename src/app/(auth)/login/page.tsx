import type { Metadata } from 'next';
import { AlertCircle } from 'lucide-react';
import { GoogleButton } from '@/components/auth/auth-forms';
import { demoLoginAction } from '@/lib/actions/auth';
import { demoLoginEnabled } from '@/lib/auth';
import { googleConfigured } from '@/lib/google';

export const metadata: Metadata = { title: 'Sign in' };

const ERRORS: Record<string, string> = {
  cancelled: 'Google sign-in was cancelled. Try again when you’re ready.',
  expired: 'That sign-in link expired. Please try again.',
  google: 'We couldn’t verify your Google account. Please try again.',
  conflict: 'This email is already linked to a different Google account. Contact support if you need help.',
  suspended: 'This account has been suspended. Please contact support.',
  unconfigured: 'Google sign-in isn’t set up on this server yet (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).',
  demo: 'Demo account not found. Run the seed script first.',
};

const DEMO_ACCOUNTS = [
  ['student@demo.test', 'Demo student', 'Olivia · Sydney · requests and quotes'],
  ['helper@demo.test', 'Demo tutor', 'Aashish · BE Computer, Pulchowk · assigned jobs'],
] as const;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const demo = demoLoginEnabled();
  return (
    <>
      <h1 className="text-4xl">Sign in</h1>
      <p className="mb-8 mt-2 text-muted-foreground">
        New or returning, it’s one click with your Google account. No passwords to remember.
      </p>
      {error && ERRORS[error] && (
        <p role="alert" className="mb-5 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {ERRORS[error]}
        </p>
      )}
      <GoogleButton next={next} />
      {!googleConfigured() && (
        <p className="mt-3 text-center text-xs text-muted-foreground">Google sign-in needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.</p>
      )}
      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
        By continuing you agree to our Terms and Academic Integrity Policy. We only use your name, email and profile photo from Google.
      </p>

      {demo && (
        <div className="mt-10 rounded-xl border border-dashed p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Demo accounts (not shown in production)</p>
          <div className="mt-3 grid gap-2">
            {DEMO_ACCOUNTS.map(([email, title, sub]) => (
              <form key={email} action={demoLoginAction}>
                <input type="hidden" name="email" value={email} />
                <input type="hidden" name="next" value={next ?? ''} />
                <button className="w-full rounded-lg border bg-card px-3 py-2 text-left text-sm hover:bg-secondary">
                  <span className="font-semibold">{title}</span> <span className="text-muted-foreground">· {sub}</span>
                </button>
              </form>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
