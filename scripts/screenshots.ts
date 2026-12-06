import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const OUT = 'artifacts/screenshots';

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/?seed=1', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="page-home"]', { timeout: 30000 });

  await page.screenshot({ path: `${OUT}/home-mobile-390x844.png` });

  await page.getByRole('link', { name: 'Stashes' }).click();
  await page.waitForSelector('[data-testid="page-stashes"]');
  await page.screenshot({ path: `${OUT}/stashes-mobile-390x844.png` });

  await page.getByRole('link', { name: 'History' }).click();
  await page.waitForSelector('[data-testid="page-history"]');
  await page.screenshot({ path: `${OUT}/history-mobile-390x844.png` });

  await page.getByRole('link', { name: 'Settings' }).click();
  await page.waitForSelector('[data-testid="page-settings"]');
  await page.screenshot({ path: `${OUT}/settings-mobile-390x844.png` });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('link', { name: 'Home' }).click();
  await page.waitForSelector('[data-testid="page-home"]');
  await page.screenshot({ path: `${OUT}/home-desktop-1440x900.png` });

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});