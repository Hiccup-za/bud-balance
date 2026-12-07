import { expect, test } from '@playwright/test';

test.describe('Dither wave log session', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      indexedDB.deleteDatabase('bud-balance');
    });
    await page.goto('/?e2e=1');
    await expect(page.getByTestId('app-loading')).toBeHidden({ timeout: 15000 });
    await page.getByRole('link', { name: 'Stashes' }).click();
    await page.getByTestId('add-stash-btn').click();
    await page.getByTestId('stash-name').fill('Wave Test');
    await page.getByTestId('stash-grams').fill('10');
    await page.getByTestId('stash-price').fill('200');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByRole('link', { name: 'Home' }).click();
  });

  test('full wave then confirmation with motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.getByTestId('log-session-btn').click();
    const cardWave = page.getByTestId('active-stash-card').getByTestId('dither-wave-canvas');
    const beforeLayout = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="active-stash-card"]') as HTMLElement | null;
      const main = document.querySelector('.main') as HTMLElement | null;
      return {
        w: card?.offsetWidth ?? 0,
        h: card?.offsetHeight ?? 0,
        scrollH: main?.scrollHeight ?? 0,
      };
    });

    await expect(cardWave).toBeVisible({ timeout: 3000 });

    await page.waitForTimeout(500);

    const duringLayout = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="active-stash-card"]') as HTMLElement | null;
      const main = document.querySelector('.main') as HTMLElement | null;
      return {
        w: card?.offsetWidth ?? 0,
        h: card?.offsetHeight ?? 0,
        scrollH: main?.scrollHeight ?? 0,
      };
    });
    expect(Math.abs(beforeLayout.w - duringLayout.w)).toBeLessThan(2);
    expect(Math.abs(beforeLayout.h - duringLayout.h)).toBeLessThan(2);
    expect(beforeLayout.scrollH).toBe(duringLayout.scrollH);
    const overlay = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="active-stash-card"]');
      const canvas = card?.querySelector('[data-testid="dither-wave-canvas"]');
      if (!card || !canvas) return null;
      const c = card.getBoundingClientRect();
      const v = canvas.getBoundingClientRect();
      return {
        wDiff: Math.abs(c.width - v.width),
        hDiff: Math.abs(c.height - v.height),
        topDiff: Math.abs(c.top - v.top),
        leftDiff: Math.abs(c.left - v.left),
      };
    });
    expect(overlay).not.toBeNull();
    if (overlay) {
      expect(overlay.wDiff).toBeLessThan(10);
      expect(overlay.hDiff).toBeLessThan(10);
      expect(overlay.topDiff).toBeLessThan(6);
      expect(overlay.leftDiff).toBeLessThan(6);
    }

    await expect(page.getByTestId('session-confirm')).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('confirm-session-count')).toHaveText('1');
    await page.getByTestId('session-done-btn').click();
    await expect(page.getByTestId('session-confirm')).toBeHidden({ timeout: 5000 });
  });

  test('reduced motion skips animation but keeps confirmation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByTestId('log-session-btn').click();
    await expect(page.getByTestId('session-confirm')).toBeVisible({ timeout: 2000 });
    await expect(
      page.getByTestId('active-stash-card').getByTestId('dither-wave-canvas'),
    ).toHaveCount(0);
    await page.getByTestId('session-done-btn').click();
    await expect(page.getByTestId('session-confirm')).toBeHidden({ timeout: 2000 });
  });
});