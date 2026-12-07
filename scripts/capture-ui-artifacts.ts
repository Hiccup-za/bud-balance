import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const OUT = '/opt/cursor/artifacts/bud-balance-ui';
const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173';
const NOW = new Date('2026-12-06T14:00:00.000Z');

async function seedAndHome(page: import('@playwright/test').Page) {
  await page.goto(`${BASE}/?seed=1`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="page-home"]', { timeout: 30000 });
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await mobile.newPage();
  await page.clock.install({ time: NOW });
  await seedAndHome(page);
  await page.screenshot({ path: `${OUT}/home-mobile-top-390x844.png` });

  await page.locator('.main').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.screenshot({ path: `${OUT}/home-mobile-scrolled-390x844.png` });

  await page.locator('.main').evaluate((el) => {
    el.scrollTop = 0;
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByTestId('log-session-btn').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${OUT}/home-log-session-mid-wave-390x844.png` });
  await page.waitForSelector('[data-testid="session-confirm"]', { timeout: 5000 });
  await page.screenshot({ path: `${OUT}/home-session-confirm-390x844.png` });

  const videoPage = await mobile.newPage();
  await videoPage.goto(`${BASE}/?e2e=1`, { waitUntil: 'networkidle' });
  await videoPage.waitForSelector('[data-testid="page-home"]', { timeout: 30000 });
  await videoPage.getByRole('link', { name: 'Stashes' }).click();
  await videoPage.getByTestId('add-stash-btn').click();
  await videoPage.getByTestId('stash-name').fill('Demo');
  await videoPage.getByTestId('stash-grams').fill('10');
  await videoPage.getByTestId('stash-price').fill('250');
  await videoPage.getByRole('button', { name: 'Save' }).click();
  await videoPage.getByRole('link', { name: 'Home' }).click();
  await videoPage.emulateMedia({ reducedMotion: 'no-preference' });
  await videoPage.getByTestId('log-session-btn').click();
  await videoPage.waitForTimeout(1200);
  await videoPage.getByTestId('session-done-btn').click();
  await page.waitForTimeout(100);

  await page.getByRole('link', { name: 'Stashes' }).click();
  await page.waitForSelector('[data-testid="page-stashes"]');
  await page.screenshot({ path: `${OUT}/stashes-mobile-390x844.png` });

  await page.getByTestId('add-stash-btn').click();
  await page.waitForSelector('[data-testid="stash-name"]');
  await page.screenshot({ path: `${OUT}/stash-form-mobile-390x844.png` });
  await page.getByRole('button', { name: 'Cancel' }).click();

  await page.getByRole('link', { name: 'History' }).click();
  await page.waitForSelector('[data-testid="page-history"]');
  await page.screenshot({ path: `${OUT}/history-mobile-390x844.png` });

  await page.getByRole('link', { name: 'Settings' }).click();
  await page.waitForSelector('[data-testid="page-settings"]');
  await page.screenshot({ path: `${OUT}/settings-mobile-390x844.png` });

  await mobile.close();

  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const dpage = await desktop.newPage();
  await dpage.clock.install({ time: NOW });
  await seedAndHome(dpage);
  await dpage.screenshot({ path: `${OUT}/home-desktop-1440x900.png` });
  await desktop.close();

  await browser.close();
  console.log(`Wrote screenshots to ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});