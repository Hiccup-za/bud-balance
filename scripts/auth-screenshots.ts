import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const baseURL = process.env.BETTER_AUTH_URL ?? 'http://127.0.0.1:4173';
const outDir = '/opt/cursor/artifacts/bud-balance-auth';
const email = process.env.ALLOWED_EMAIL ?? 'e2e@bud-balance.test';

mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  ...devices['iPhone 13'],
});
const page = await context.newPage();

await page.goto(`${baseURL}/login`);
await page.screenshot({ path: `${outDir}/login-mobile-390x844.png`, fullPage: true });

await page.goto(`${baseURL}/login?sent=1`);
await page.screenshot({ path: `${outDir}/login-sent-mobile-390x844.png`, fullPage: true });

await page.goto(`${baseURL}/login`);
await page.getByTestId('login-email').fill(email);
await page.getByTestId('login-submit').click();
await page.waitForTimeout(500);

const res = await page.request.get(`${baseURL}/api/test/last-magic-link`);
if (!res.ok()) {
  throw new Error(`Expected captured magic link, got HTTP ${res.status()}`);
}
const { url } = (await res.json()) as { url: string };
await page.goto(url);
await page.getByTestId('page-home').waitFor({ timeout: 15000 });
await page.screenshot({ path: `${outDir}/home-signed-in-mobile-390x844.png`, fullPage: true });

await browser.close();