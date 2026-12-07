import { describe, expect, it, vi, afterEach } from 'vitest';
import { validateSession } from './validate-session';

describe('validateSession', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('rejects when there is no session cookie', async () => {
    const request = new Request('http://127.0.0.1:4173/');
    await expect(validateSession(request)).resolves.toBe(false);
  });

  it('rejects a forged session token after get-session returns empty', async () => {
    process.env.BETTER_AUTH_SECRET = 'unit-test-secret';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('null', { status: 200, headers: { 'Content-Type': 'application/json' } })),
    );

    const request = new Request('http://127.0.0.1:4173/', {
      headers: { cookie: 'better-auth.session_token=forged' },
    });

    await expect(validateSession(request)).resolves.toBe(false);
    expect(fetch).toHaveBeenCalledOnce();
  });
});