import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const OUT = 'artifacts/screenshots';
const NOW = new Date('2026-12-06T14:00:00.000Z');

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.clock.install({ time: NOW });
  await page.goto('http://127.0.0.1:4173/?seed=1', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="page-home"]', { timeout: 30000 });

  await page.locator('.main').evaluate((el) => {
    const node = el as { scrollTop: number; scrollHeight: number };
    node.scrollTop = node.scrollHeight;
  });
  await page.screenshot({ path: `${OUT}/home-mobile-390x844.png` });

  await page.getByRole('link', { name: 'History' }).click();
  await page.waitForSelector('[data-testid="page-history"]');
  await page.screenshot({ path: `${OUT}/history-mobile-390x844.png` });

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});