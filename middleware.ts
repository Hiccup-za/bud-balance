import { next } from '@vercel/functions';
import { isPublicPath } from './server/public-routes';
import { validateSession } from './server/validate-session';

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

export default async function middleware(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;

  if (isPublicPath(pathname)) {
    return next();
  }

  if (!(await validateSession(request))) {
    const login = new URL('/login', url.origin);
    if (pathname !== '/') {
      login.searchParams.set('next', pathname + url.search);
    }
    return Response.redirect(login.toString(), 302);
  }

  return next();
}