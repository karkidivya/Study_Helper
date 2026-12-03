import Link from 'next/link';
import type { Metadata } from 'next';
import { SignupForm } from '@/components/auth/auth-forms';

export const metadata: Metadata = { title: 'Create an account' };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ role?: string; next?: string }> }) {
  const { role, next } = await searchParams;
  return (
    <>
      <h1 className="text-4xl">Create your account</h1>
      <p className="mb-8 mt-2 text-muted-foreground">Free to join. No card needed until you hire someone.</p>
      <SignupForm defaultRole={role === 'helper' ? 'helper' : 'student'} next={next} />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-primary hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
