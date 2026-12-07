import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const OUT = '/opt/cursor/artifacts/bud-balance-ui';
const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173';

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: OUT, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="page-home"]', { timeout: 30000 });
  await page.getByRole('link', { name: 'Stashes' }).click();
  await page.getByTestId('add-stash-btn').click();
  await page.getByTestId('stash-name').fill('Wave demo');
  await page.getByTestId('stash-grams').fill('10');
  await page.getByTestId('stash-price').fill('300');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('link', { name: 'Home' }).click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByTestId('log-session-btn').click();
  await page.waitForSelector('[data-testid="session-confirm"]', { timeout: 8000 });
  await page.waitForTimeout(400);
  await page.getByTestId('session-done-btn').click();
  await page.waitForTimeout(800);
  await context.close();
  await browser.close();
  console.log(`Video saved under ${OUT} (check *.webm)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});