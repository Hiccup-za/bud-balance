/** Paths reachable without a session (mirrored in middleware and the e2e server). */
export function isPublicPath(pathname: string): boolean {
  if (pathname === '/login') return true;
  if (pathname.startsWith('/api/auth')) return true;
  if (pathname === '/api/test/last-magic-link') return true;
  if (pathname === '/manifest.webmanifest') return true;
  if (pathname === '/registerSW.js') return true;
  if (pathname === '/sw.js') return true;
  if (pathname.startsWith('/workbox-')) return true;
  if (pathname.startsWith('/assets/')) return true;
  if (pathname.startsWith('/icons/')) return true;
  if (/\.(js|css|png|ico|svg|woff2?|webmanifest|map)$/i.test(pathname)) return true;
  return false;
}