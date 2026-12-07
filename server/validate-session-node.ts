import { getSessionCookie } from 'better-auth/cookies';
import { auth } from './auth';
import { isEmailAllowed } from './allowlist';

export async function validateSessionNode(headers: Headers): Promise<boolean> {
  if (!getSessionCookie(headers)) {
    return false;
  }

  const session = await auth.api.getSession({ headers });
  const email = session?.user?.email;
  return typeof email === 'string' && isEmailAllowed(email);
}