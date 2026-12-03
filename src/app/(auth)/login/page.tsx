import Link from 'next/link';
import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/auth-forms';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-4xl">Welcome back</h1>
      <p className="mb-8 mt-2 text-muted-foreground">Log in to manage your requests, offers and messages.</p>
      <LoginForm next={next} />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        New here?{' '}
        <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-primary hover:underline">
          Create a free account
        </Link>
      </p>
    </>
  );
}
