import { expect, test } from '@playwright/test';
import { assertTestSenderOnlyInTests, E2E_ALLOWED_EMAIL, signInWithMagicLink } from './helpers/auth';

test.describe('auth', () => {
  test.beforeEach(async ({ request }) => {
    await request.delete('/api/test/last-magic-link');
  });

  test('forged session cookie is rejected', async ({ page, context }) => {
    await context.addCookies([
      {
        name: 'better-auth.session_token',
        value: 'forged-not-a-real-session',
        url: 'http://127.0.0.1:4173',
      },
    ]);
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId('page-login')).toBeVisible();
  });

  test('signed-out visitors are redirected to login', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId('page-login')).toBeVisible();
  });

  test('magic link sign-in', async ({ page, request }) => {
    await assertTestSenderOnlyInTests(request);

    await page.goto('/login');
    await page.getByTestId('login-email').fill(E2E_ALLOWED_EMAIL);
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('login-sent')).toBeVisible();

    let linkUrl: string | null = null;
    for (let i = 0; i < 30; i++) {
      const res = await request.get('/api/test/last-magic-link');
      if (res.ok()) {
        const body = (await res.json()) as { url: string; email: string };
        expect(body.email).toBe(E2E_ALLOWED_EMAIL);
        linkUrl = body.url;
        break;
      }
      await page.waitForTimeout(200);
    }

    expect(linkUrl).toBeTruthy();
    await page.goto(linkUrl!);
    await expect(page.getByTestId('page-home')).toBeVisible({ timeout: 15000 });

    await page.goto('/login');
    await expect(page).toHaveURL('/');
  });

  test('disallowed email still shows check your email', async ({ page, request }) => {
    await assertTestSenderOnlyInTests(request);

    await page.goto('/login');
    await page.getByTestId('login-email').fill('not-allowed@example.com');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('login-sent')).toBeVisible();

    const res = await request.get('/api/test/last-magic-link');
    expect(res.status()).toBe(404);
  });
});

test.describe('authenticated app flow', () => {
  test.beforeEach(async ({ page, request }) => {
    await page.addInitScript(() => {
      indexedDB.deleteDatabase('bud-balance');
    });
    await signInWithMagicLink(page, request);
    await page.goto('/?e2e=1');
    await expect(page.getByTestId('app-loading')).toBeHidden({ timeout: 15000 });
  });

  test('stash flow still works when signed in', async ({ page }) => {
    await expect(page.getByTestId('page-home')).toBeVisible();
    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByTestId('page-settings')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  });
});