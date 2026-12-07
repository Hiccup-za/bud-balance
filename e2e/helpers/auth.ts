import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const E2E_ALLOWED_EMAIL = process.env.ALLOWED_EMAIL ?? 'e2e@bud-balance.test';

export async function assertTestSenderOnlyInTests(request: APIRequestContext) {
  expect(process.env.ENABLE_TEST_EMAIL_SENDER).toBe('1');
  expect(process.env.VERCEL_ENV ?? '').not.toBe('production');
  const res = await request.get('/api/test/last-magic-link');
  expect(res.status()).not.toBe(500);
}

export async function signInWithMagicLink(page: Page, request: APIRequestContext) {
  await page.goto('/login');
  await page.getByTestId('login-email').fill(E2E_ALLOWED_EMAIL);
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('login-sent')).toBeVisible();

  let linkUrl: string | null = null;
  for (let i = 0; i < 30; i++) {
    const res = await request.get('/api/test/last-magic-link');
    if (res.ok()) {
      const body = (await res.json()) as { url: string };
      linkUrl = body.url;
      break;
    }
    await page.waitForTimeout(200);
  }
  expect(linkUrl).toBeTruthy();
  await page.goto(linkUrl!);
  await expect(page.getByTestId('app-loading')).toBeHidden({ timeout: 15000 });
}