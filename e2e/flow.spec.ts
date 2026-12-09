import { expect, test, type Page } from '@playwright/test';
import { formatRand } from '../src/lib/format';
import { monthPace } from '../src/lib/glance';
import type { AppData } from '../src/lib/types';

const NOW = new Date('2026-12-06T14:00:00.000Z');

test.describe('Bud Balance flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      indexedDB.deleteDatabase('bud-balance');
    });
    await page.clock.install({ time: NOW });
    await page.goto('/?e2e=1');
    await expect(page.getByTestId('app-loading')).toBeHidden({ timeout: 15000 });
  });

  test('add a stash, log sessions, finish, estimate what is left, wipe', async ({ page }) => {
    await expect(page.getByTestId('no-active-stash')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Add the first stash from Strains: any two of grams / price / R per gram
    await page.getByRole('link', { name: 'Strains' }).click();
    await assertNoHorizontalOverflow(page);
    await page.getByTestId('add-stash-btn').click();
    await page.getByTestId('stash-name').fill('E2E Kush');
    await page.getByTestId('stash-grams').fill('10');
    await page.getByTestId('stash-price').fill('300');
    await expect(page.getByTestId('stash-derived-cpg')).toContainText('30');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('stash-row')).toHaveCount(1);

    await page.getByRole('link', { name: 'Tonight' }).click();
    await expect(page.getByTestId('active-cpg')).toContainText('R30 a gram');

    // A plain tap on the knob must not log (no pocket logs)
    await page.getByTestId('log-session-btn').click();
    await expect(page.getByTestId('active-session-count')).toHaveText('0');

    // Keyboard logs straight away
    await logWithKeyboard(page);
    await expect(page.getByTestId('active-session-count')).toHaveText('1');
    await logWithKeyboard(page);
    await expect(page.getByTestId('active-session-count')).toHaveText('2');

    // Sliding the knob to the end logs
    await slideToLog(page);
    await expect(page.getByTestId('active-session-count')).toHaveText('3');
    await expect(page.getByTestId('active-cps')).toContainText('R100');
    await expect(page.getByTestId('since-last')).toHaveText('now');

    // Undo from the toast removes the last session, then log it again
    await logWithKeyboard(page);
    await expect(page.getByTestId('active-session-count')).toHaveText('4');
    await page.getByTestId('toast').getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByTestId('active-session-count')).toHaveText('3');

    // Tonight has no time/note or finish buttons; finishing lives on the strain
    await expect(page.getByTestId('log-detail-btn')).toHaveCount(0);
    await expect(page.getByTestId('finish-stash-btn')).toHaveCount(0);
    await page.getByRole('link', { name: 'Strains' }).click();
    await page.getByTestId('stash-row').filter({ hasText: 'E2E Kush' }).click();
    await page.getByTestId('finish-stash-btn').click();
    await page.getByRole('link', { name: 'Tonight' }).click();
    await expect(page.getByTestId('no-active-stash')).toBeVisible();

    // Second stash: 10 g gave 3 sessions, so 5 g should give 1–2
    await page.getByTestId('add-first-stash').click();
    await page.getByTestId('stash-name').fill('Second Pack');
    await page.getByTestId('stash-grams').fill('5');
    await page.getByTestId('stash-price').fill('200');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('sessions-left')).toHaveText('1–2');

    const data = await readAppData(page);
    const pace = monthPace(data.stashes, data.sessions, NOW);
    expect(pace).not.toBeNull();
    expect(pace!.smokedCents).toBe(30000);
    await expect(page.getByTestId('month-smoked')).toHaveText(
      formatRand(pace!.smokedCents, { whole: true }),
    );

    await page.getByRole('link', { name: 'Trends' }).click();
    await expect(page.getByTestId('history-timeline')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Finished strains sit in the archive, collapsed until you open it
    await page.getByRole('link', { name: 'Strains' }).click();
    await expect(page.getByTestId('stash-row')).toHaveCount(1);
    await expect(page.getByTestId('archive-toggle')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByTestId('archive-toggle')).toContainText('1 finished');
    await page.getByTestId('archive-toggle').click();
    await page.getByTestId('strain-archive').getByTestId('stash-row').filter({ hasText: 'E2E Kush' }).click();
    await expect(page.getByTestId('strain-sheet')).toContainText('R100,00');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('strain-sheet')).toBeHidden();

    await page.getByRole('link', { name: 'You' }).click();
    await assertNoHorizontalOverflow(page);
    await page.getByTestId('wipe-btn').click();
    await expect(page.getByTestId('wipe-btn')).toContainText('Tap again');
    await page.getByTestId('wipe-btn').click();
    await page.getByRole('link', { name: 'Tonight' }).click();
    await expect(page.getByTestId('no-active-stash')).toBeVisible();
  });

  test('free bag needs confirming, re-up adds to the strain, foil is set per strain', async ({ page }) => {
    // No price: Save stays off until the bag is confirmed free
    await page.getByTestId('add-first-stash').click();
    await page.getByTestId('stash-name').fill('Gift Haze');
    await page.getByTestId('stash-grams').fill('3.5');
    const save = page.getByRole('button', { name: 'Save' });
    await expect(page.getByTestId('stash-derived-cpg')).toContainText('Was this one free?');
    await expect(save).toBeDisabled();
    await page.getByTestId('free-toggle').check();
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByTestId('active-cpg')).toHaveText('Free bag');

    // Typing a strain you've had offers a re-up instead
    await page.getByRole('link', { name: 'Strains' }).click();
    await page.getByTestId('add-stash-btn').click();
    await page.getByTestId('stash-name').fill('gift haze');
    await page.getByTestId('reup-hint').getByRole('button').click();
    await expect(page.getByTestId('reup-strain')).toHaveValue(/.+/);
    await page.getByTestId('stash-grams').fill('3.5');
    await page.getByTestId('stash-price').fill('200');
    await page.getByRole('button', { name: 'Add to Gift Haze' }).click();
    await expect(page.getByTestId('stash-row')).toHaveCount(1);
    await expect(page.getByTestId('stash-row')).toContainText('7 g · 2 bags');

    await page.getByRole('link', { name: 'Tonight' }).click();
    await expect(page.getByTestId('active-cpg')).toContainText('R200 across 2 bags');

    // Give the strain its own foil and the Tonight card wears it
    await page.getByRole('link', { name: 'Strains' }).click();
    await page.getByTestId('stash-row').click();
    await expect(page.getByTestId('purchase-list').locator('li')).toHaveCount(2);
    await page.getByTestId('pattern-cosmos').click();
    await expect(page.getByTestId('foil-preview')).toHaveAttribute('data-pattern', 'cosmos');
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Tonight' }).click();
    await expect(page.getByTestId('active-stash-card')).toHaveAttribute('data-pattern', 'cosmos');
  });
});

async function logWithKeyboard(page: Page) {
  const slider = page.getByTestId('slide-to-log');
  await expect(slider).toHaveClass(/idle/);
  await page.getByTestId('log-session-btn').focus();
  await page.keyboard.press('Enter');
}

async function slideToLog(page: Page) {
  const slider = page.getByTestId('slide-to-log');
  await expect(slider).toHaveClass(/idle/);
  const knob = await page.getByTestId('log-session-btn').boundingBox();
  const track = await slider.boundingBox();
  if (!knob || !track) throw new Error('slider not laid out');
  const y = knob.y + knob.height / 2;
  await page.mouse.move(knob.x + knob.width / 2, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(knob.x + knob.width / 2 + ((track.width - knob.width) * i) / 10, y);
  }
  await page.mouse.up();
}

async function assertNoHorizontalOverflow(page: Page) {
  const ok = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(ok).toBe(true);
}

async function readAppData(page: Page): Promise<AppData> {
  return page.evaluate(
    () =>
      new Promise<AppData>((resolve, reject) => {
        const req = indexedDB.open('bud-balance', 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('meta', 'readonly');
          const get = tx.objectStore('meta').get('app');
          get.onsuccess = () => resolve(get.result as AppData);
          get.onerror = () => reject(get.error);
        };
      }),
  );
}
