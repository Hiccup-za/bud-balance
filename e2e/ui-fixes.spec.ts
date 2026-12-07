import { expect, test } from '@playwright/test';

const NOW = new Date('2026-12-06T14:00:00.000Z');

test.describe('UI fixes', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: NOW });
    await page.goto('/?seed=1');
    await expect(page.getByTestId('app-loading')).toBeHidden({ timeout: 15000 });
  });

  test('chart bars grow from baseline and scale proportionally', async ({ page }) => {
    await page.getByRole('link', { name: 'History' }).click();
    await expect(page.getByTestId('spend-chart')).toBeVisible();

    const labels = page.locator('.pixel-chart-label');
    await expect(labels.last()).toContainText('30 Nov');

    const metrics = await page.evaluate(() => {
      const plots = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="chart-plot"]'));
      return plots.map((plot) => {
        const bar = plot.querySelector<HTMLElement>('.chart-bar');
        const plotRect = plot.getBoundingClientRect();
        const barRect = bar?.getBoundingClientRect();
        const cents = Number(bar?.dataset.cents ?? 0);
        const heightPct = Number(bar?.dataset.heightPct ?? 0);
        const barBottom = barRect ? barRect.bottom : 0;
        const plotBottom = plotRect.bottom;
        return {
          cents,
          heightPct,
          bottomAligned: barRect ? Math.abs(barBottom - plotBottom) < 2 : true,
          barHeight: barRect?.height ?? 0,
        };
      });
    });

    for (const m of metrics) {
      expect(m.bottomAligned).toBe(true);
      if (m.cents <= 0) {
        expect(m.barHeight).toBeLessThanOrEqual(1.5);
      }
    }

    const withSpend = metrics.filter((m) => m.cents > 0);
    if (withSpend.length >= 2) {
      const [a, b] = withSpend.slice(0, 2);
      if (a.heightPct > 0 && b.heightPct > 0) {
        const ratioCents = a.cents / b.cents;
        const ratioHeight = a.barHeight / b.barHeight;
        expect(Math.abs(ratioCents - ratioHeight)).toBeLessThan(0.15 * ratioCents);
      }
    }
  });

  test('dates omit leading zero on day', async ({ page }) => {
    await page.getByRole('link', { name: 'History' }).click();
    const timeline = page.getByTestId('history-timeline');
    const firstMeta = timeline.locator('.timeline-row-time').first();
    const text = await firstMeta.textContent();
    expect(text).toMatch(/^\d{1,2} [A-Za-z]{3} \d{4}, \d{2}:\d{2}$/);
    expect(text).not.toMatch(/^0\d /);
  });

  test('Home projection year clears bottom nav when scrolled', async ({ page }) => {
    const main = page.locator('.main');
    await main.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const layout = await page.evaluate(() => {
      const year = document.querySelector('[data-testid="proj-year"]');
      const tabBar = document.querySelector('[data-testid="tab-bar"]');
      if (!year || !tabBar) return null;
      const y = year.getBoundingClientRect();
      const t = tabBar.getBoundingClientRect();
      return {
        yearBottom: y.bottom,
        tabTop: t.top,
      };
    });
    expect(layout).not.toBeNull();
    if (layout) {
      expect(layout.yearBottom).toBeLessThanOrEqual(layout.tabTop - 4);
    }
  });
});