import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/auth';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { Logo } from '@/components/site/logo';
import { adminLogin } from '../actions';

export const metadata = { title: 'Admin login', robots: { index: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await isAdmin()) redirect('/admin');
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/50 p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-lift">
        <Logo />
        <h1 className="mt-6 text-2xl">Admin sign in</h1>
        <form action={adminLogin} className="mt-6 space-y-4">
          <Field label="Password" htmlFor="password" error={error ? 'Incorrect password' : undefined}>
            <Input id="password" name="password" type="password" autoFocus autoComplete="current-password" />
          </Field>
          <SubmitButton className="w-full" pendingText="Signing in…">Sign in</SubmitButton>
        </form>
      </div>
    </div>
  );
}
