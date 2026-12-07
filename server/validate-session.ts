import { getCookieCache, getSessionCookie } from 'better-auth/cookies';
import { isEmailAllowed } from './allowlist';

type SessionBody = {
  user?: { email?: string | null };
};

function hasAllowedUser(body: SessionBody | null | undefined): boolean {
  const email = body?.user?.email;
  return typeof email === 'string' && isEmailAllowed(email);
}

/**
 * Edge-safe session check: verify cookie cache when present, otherwise call Better Auth get-session.
 */
export async function validateSession(request: Request): Promise<boolean> {
  if (!getSessionCookie(request)) {
    return false;
  }

  const secret = process.env.BETTER_AUTH_SECRET;
  if (secret) {
    try {
      const cached = await getCookieCache(request, { secret });
      if (hasAllowedUser(cached)) {
        return true;
      }
    } catch {
      // Tampered or expired cache — fall through to server validation.
    }
  }

  const cookie = request.headers.get('cookie');
  if (!cookie) {
    return false;
  }

  const res = await fetch(new URL('/api/auth/get-session', request.url), {
    headers: { cookie },
    cache: 'no-store',
  });

  if (!res.ok) {
    return false;
  }

  const body = (await res.json()) as SessionBody | null;
  return hasAllowedUser(body);
}