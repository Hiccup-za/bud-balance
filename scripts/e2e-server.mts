import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toNodeHandler, fromNodeHeaders } from 'better-auth/node';
import { getSessionCookie } from 'better-auth/cookies';
import { auth } from '../server/auth';
import { isPublicPath } from '../server/public-routes';
import {
  clearTestMagicLinks,
  getLastTestMagicLink,
  isTestEmailSenderEnabled,
} from '../server/test-email';

const authHandler = toNodeHandler(auth);
const distDir = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'dist');
const port = Number(process.env.PORT ?? 4173);

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

function sendRedirect(res: ServerResponse, location: string) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
}

function maybeGuardRequest(req: IncomingMessage, res: ServerResponse, pathname: string): boolean {
  if (isPublicPath(pathname)) {
    return false;
  }
  const headers = fromNodeHeaders(req.headers);
  const session = getSessionCookie(headers);
  if (!session) {
    const next = pathname !== '/' ? `?next=${encodeURIComponent(pathname)}` : '';
    sendRedirect(res, `/login${next}`);
    return true;
  }
  return false;
}

function serveStatic(pathname: string, res: ServerResponse): boolean {
  const rel = pathname === '/' ? '/index.html' : pathname;
  const filePath = join(distDir, rel);
  if (!filePath.startsWith(distDir) || !existsSync(filePath) || statSync(filePath).isDirectory()) {
    return false;
  }
  const type = mime[extname(filePath)] ?? 'application/octet-stream';
  res.statusCode = 200;
  res.setHeader('Content-Type', type);
  createReadStream(filePath).pipe(res);
  return true;
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`);
  const { pathname } = url;

  if (pathname.startsWith('/api/auth')) {
    void authHandler(req, res);
    return;
  }

  if (pathname === '/api/test/last-magic-link') {
    if (req.method === 'DELETE') {
      if (!isTestEmailSenderEnabled()) {
        res.statusCode = 404;
        res.end();
        return;
      }
      clearTestMagicLinks();
      res.statusCode = 204;
      res.end();
      return;
    }
    if (!isTestEmailSenderEnabled()) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Not found' }));
      return;
    }
    const link = getLastTestMagicLink();
    if (!link) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'No magic link captured yet' }));
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(link));
    return;
  }

  if (maybeGuardRequest(req, res, pathname)) {
    return;
  }

  if (serveStatic(pathname, res)) {
    return;
  }

  if (pathname.startsWith('/api/')) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }

  serveStatic('/index.html', res);
}).listen(port, '127.0.0.1', () => {
  // eslint-disable-next-line no-console
  console.log(`E2E server listening on http://127.0.0.1:${port}`);
});