import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { WAVE_OUT_MS } from '../src/lib/waveFrame';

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
  await page.addInitScript(() => {
    indexedDB.deleteDatabase('bud-balance');
  });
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

  await page.screenshot({ path: `${OUT}/home-mobile-top-390x844.png` });

  const stamps = [
    { t: 0.25, file: 'wave-mid-25pct-390x844.png' },
    { t: 0.5, file: 'wave-mid-50pct-390x844.png' },
    { t: 0.75, file: 'wave-mid-75pct-390x844.png' },
  ];

  const clickAt = Date.now();
  await page.getByTestId('log-session-btn').click();

  for (const { t, file } of stamps) {
    const target = t * WAVE_OUT_MS;
    const elapsed = Date.now() - clickAt;
    const wait = Math.max(0, target - elapsed);
    await page.waitForTimeout(wait);
    await page.screenshot({ path: `${OUT}/${file}` });
  }

  await page.waitForSelector('[data-testid="session-confirm"]', { timeout: 8000 });
  await page.waitForTimeout(400);
  await page.getByTestId('session-done-btn').click();
  await page.waitForTimeout(600);

  await context.close();
  await browser.close();
  console.log(`Artifacts in ${OUT} (rename latest webm to log-session-wave-mobile.webm)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});