import { redirect } from 'next/navigation';

/** Accounts are created on first Google sign-in; keep old /signup links working. */
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`);
}
