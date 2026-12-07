import { mkdir } from 'node:fs/promises';
import { chromium, type Page } from 'playwright';

const OUT = 'artifacts/screenshots';
// Mon 7 Dec 2026, 17:35 in Johannesburg, so the seeded data reads the same every run
const NOW = new Date('2026-12-07T15:35:00.000Z');

const pages = [
  { link: 'Tonight', testId: 'page-home', file: 'tonight' },
  { link: 'Strains', testId: 'page-stashes', file: 'strains' },
  { link: 'Trends', testId: 'page-history', file: 'trends' },
  { link: 'You', testId: 'page-settings', file: 'you' },
] as const;

async function shootAll(page: Page, suffix: string) {
  for (const p of pages) {
    await page.getByRole('link', { name: p.link }).click();
    await page.waitForSelector(`[data-testid="${p.testId}"]`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${p.file}-${suffix}.png` });
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    timezoneId: 'Africa/Johannesburg',
  });
  const page = await context.newPage();
  await page.clock.install({ time: NOW });
  await page.goto('http://127.0.0.1:4173/?seed=1', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="page-home"]', { timeout: 30000 });

  await shootAll(page, 'mobile-390x844');

  await page.setViewportSize({ width: 1440, height: 900 });
  await shootAll(page, 'desktop-1440x900');

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
