import { NextRequest, NextResponse } from 'next/server';
import { safeNext, setOAuthState } from '@/lib/auth';
import { googleAuthUrl, googleConfigured, pkceChallenge, randomToken } from '@/lib/google';
import { APP_URL } from '@/lib/utils';

/** Starts Google sign-in: stores state/PKCE/nonce in a signed cookie and redirects to Google. */
export async function GET(req: NextRequest) {
  if (!googleConfigured()) return NextResponse.redirect(`${APP_URL}/login?error=unconfigured`);
  const next = safeNext(req.nextUrl.searchParams.get('next'));
  const state = randomToken();
  const nonce = randomToken();
  const verifier = randomToken(48);
  await setOAuthState({ state, nonce, verifier, next });
  return NextResponse.redirect(googleAuthUrl({ state, nonce, codeChallenge: await pkceChallenge(verifier) }));
}
