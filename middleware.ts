import { next } from '@vercel/functions';
import { getSessionCookie } from 'better-auth/cookies';
import { isPublicPath } from './server/public-routes';

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

export default function middleware(request: Request): Response {
  const url = new URL(request.url);
  const { pathname } = url;

  if (isPublicPath(pathname)) {
    return next();
  }

  const sessionToken = getSessionCookie(request);
  if (!sessionToken) {
    const login = new URL('/login', url.origin);
    if (pathname !== '/') {
      login.searchParams.set('next', pathname + url.search);
    }
    return Response.redirect(login.toString(), 302);
  }

  return next();
}