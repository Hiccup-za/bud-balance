import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const OUT = '/opt/cursor/artifacts/bud-balance-redesign';
const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173';
const NOW = new Date('2026-12-06T14:00:00.000Z');

async function shot(page: import('@playwright/test').Page, name: string) {
  await page.screenshot({ path: `${OUT}/screens/${name}.png`, fullPage: false });
}

async function main() {
  await mkdir(`${OUT}/screens`, { recursive: true });
  await mkdir(`${OUT}/wave-stills`, { recursive: true });
  const browser = await chromium.launch();

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: `${OUT}/`, size: { width: 390, height: 844 } },
  });
  const page = await mobile.newPage();
  await page.clock.install({ time: NOW });

  await page.goto(`${BASE}/?seed=1`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="page-home"]', { timeout: 30000 });
  await shot(page, 'home-seed-mobile-390x844');
  await page.locator('.main').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await shot(page, 'home-seed-scrolled-mobile-390x844');

  await page.getByRole('link', { name: 'History' }).click();
  await page.waitForSelector('[data-testid="page-history"]');
  await shot(page, 'history-seed-mobile-390x844');

  await page.getByRole('link', { name: 'Stashes' }).click();
  await shot(page, 'stashes-seed-mobile-390x844');

  await page.getByRole('link', { name: 'Settings' }).click();
  await shot(page, 'settings-seed-mobile-390x844');

  await page.goto(`${BASE}/?seed=empty`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="page-home"]');
  await shot(page, 'home-empty-mobile-390x844');
  await page.getByRole('link', { name: 'Stashes' }).click();
  await shot(page, 'stashes-empty-mobile-390x844');
  await page.getByRole('link', { name: 'History' }).click();
  await shot(page, 'history-empty-mobile-390x844');

  const wavePage = await mobile.newPage();
  await wavePage.goto(`${BASE}/?e2e=1`, { waitUntil: 'networkidle' });
  await wavePage.waitForSelector('[data-testid="page-home"]', { timeout: 30000 });
  await wavePage.getByRole('link', { name: 'Stashes' }).click();
  await wavePage.getByTestId('add-stash-btn').click();
  await wavePage.getByTestId('stash-name').fill('Wave');
  await wavePage.getByTestId('stash-grams').fill('10');
  await wavePage.getByTestId('stash-price').fill('200');
  await wavePage.getByRole('button', { name: 'Save' }).click();
  await wavePage.getByRole('link', { name: 'Home' }).click();
  await wavePage.emulateMedia({ reducedMotion: 'no-preference' });
  await wavePage.getByTestId('log-session-btn').click();
  const delays = [
    { ms: 350, name: 'wave-25' },
    { ms: 700, name: 'wave-50' },
    { ms: 1050, name: 'wave-75' },
  ];
  for (const d of delays) {
    await wavePage.waitForTimeout(d.ms);
    await wavePage.screenshot({ path: `${OUT}/wave-stills/${d.name}.png` });
  }
  await wavePage.close();
  await page.close();

  const video = page.video();
  await mobile.close();
  if (video) {
    const vpath = await video.path();
    const { rename } = await import('node:fs/promises');
    await rename(vpath, `${OUT}/log-session-wave.webm`).catch(() => {});
  }

  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dpage = await desktop.newPage();
  await dpage.clock.install({ time: NOW });
  await dpage.goto(`${BASE}/?seed=1`, { waitUntil: 'networkidle' });
  await dpage.waitForSelector('[data-testid="page-home"]');
  await dpage.screenshot({ path: `${OUT}/screens/home-desktop-1440x900.png` });
  await desktop.close();
  await browser.close();
  console.log(`Artifacts in ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});