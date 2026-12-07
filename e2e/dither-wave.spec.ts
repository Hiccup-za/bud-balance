import { expect, test } from '@playwright/test';

const NOW = new Date('2026-12-06T14:00:00.000Z');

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
    await expect(page.getByTestId('dither-wave-canvas')).toBeVisible({ timeout: 3000 });
    await expect(page.getByTestId('session-confirm')).toBeVisible({ timeout: 4000 });
    await expect(page.getByTestId('confirm-session-count')).toHaveText('1');
    await page.getByTestId('session-done-btn').click();
    await expect(page.getByTestId('session-confirm')).toBeHidden({ timeout: 4000 });
  });

  test('reduced motion skips animation but keeps confirmation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByTestId('log-session-btn').click();
    await expect(page.getByTestId('session-confirm')).toBeVisible({ timeout: 2000 });
    await page.getByTestId('session-done-btn').click();
    await expect(page.getByTestId('session-confirm')).toBeHidden({ timeout: 2000 });
  });
});