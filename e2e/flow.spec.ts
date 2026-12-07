import { expect, test } from '@playwright/test';
import {
  computeSpendProjection,
  TRAILING_DAYS,
} from '../src/lib/projection';
import {
  spendForCurrentMonthCents,
  spendForCurrentWeekCents,
} from '../src/lib/spend';
import type { AppData } from '../src/lib/types';

const NOW = new Date('2026-12-06T14:00:00.000Z');

test.describe('Bud Balance flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      indexedDB.deleteDatabase('bud-balance');
    });
    await page.clock.install({ time: NOW });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?e2e=1');
    await expect(page.getByTestId('app-loading')).toBeHidden({ timeout: 15000 });
  });

  test('stash, sessions, spend and projection', async ({ page }) => {
    await assertNoHorizontalOverflow(page);

    await page.getByRole('link', { name: 'Stashes' }).click();
    await assertNoHorizontalOverflow(page);
    await page.getByTestId('add-stash-btn').click();
    await page.getByTestId('stash-name').fill('E2E Kush');
    await page.getByTestId('stash-grams').fill('10');
    await page.getByTestId('stash-price').fill('300');
    await expect(page.getByTestId('stash-derived-cpg')).toContainText('30');
    await page.getByRole('button', { name: 'Save' }).click();

    await page.getByRole('link', { name: 'Home' }).click();
    await expect(page.getByTestId('active-cpg')).toBeVisible();

    for (let i = 0; i < 3; i++) {
      await page.getByTestId('log-session-btn').click();
      await expect(page.getByTestId('session-confirm')).toBeVisible({ timeout: 5000 });
      await page.getByTestId('session-done-btn').click();
      await expect(page.getByTestId('session-confirm')).toBeHidden({ timeout: 5000 });
    }
    await expect(page.getByTestId('active-session-count')).toHaveText('3');
    await expect(page.getByTestId('active-cps')).toContainText('100');

    await page.getByTestId('stash-more-btn').click();
    await page.getByTestId('finish-stash-btn').click();

    await page.getByRole('link', { name: 'Stashes' }).click();
    await page.getByTestId('add-stash-btn').click();
    await page.getByTestId('stash-name').fill('Second Pack');
    await page.getByTestId('stash-grams').fill('5');
    await page.getByTestId('stash-price').fill('200');
    await page.getByRole('button', { name: 'Save' }).click();

    await page.getByRole('link', { name: 'Home' }).click();

    const data = await readAppData(page);
    const weekSpend = spendForCurrentWeekCents(data.stashes, NOW);
    const monthSpend = spendForCurrentMonthCents(data.stashes, NOW);
    const projection = computeSpendProjection({
      stashes: data.stashes,
      sessions: data.sessions,
      now: NOW,
      trailingDays: TRAILING_DAYS,
    });

    expect(weekSpend).toBe(50000);
    expect(monthSpend).toBe(50000);

    await expect(page.getByTestId('spend-week')).toHaveText(formatZar(weekSpend));
    await expect(page.getByTestId('spend-month-hero')).toHaveText(formatZar(monthSpend));

    expect(projection.ok).toBe(true);
    if (projection.ok) {
      await expect(page.getByTestId('proj-week')).toHaveText(
        formatZar(projection.periods.weeklyCents),
      );
      await expect(page.getByTestId('proj-month')).toHaveText(
        formatZar(projection.periods.monthlyCents),
      );
    }

    await page.getByRole('link', { name: 'History' }).click();
    await assertNoHorizontalOverflow(page);
    await page.getByRole('link', { name: 'Settings' }).click();
    await assertNoHorizontalOverflow(page);
  });
});

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const ok = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(ok).toBe(true);
}

async function readAppData(page: import('@playwright/test').Page): Promise<AppData> {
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

function formatZar(cents: number): string {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}