import { describe, expect, it } from 'vitest';
import { spendBucketsByMonth, spendBucketsByWeek } from './spend';
import { startOfZonedMonth, startOfZonedWeek } from './timezone';
import type { Stash } from './types';

const NOW = new Date('2026-12-06T14:00:00.000Z');

describe('spendBucketsByWeek', () => {
  it('ends with the current week bucket', () => {
    const buckets = spendBucketsByWeek([], 8, NOW);
    const last = buckets[buckets.length - 1]!;
    expect(last.start.getTime()).toBe(startOfZonedWeek(NOW).getTime());
    expect(last.label).toMatch(/30 Nov/);
  });
});

describe('spendBucketsByMonth', () => {
  it('ends with the current month bucket', () => {
    const buckets = spendBucketsByMonth([], 6, NOW);
    const last = buckets[buckets.length - 1]!;
    expect(last.start.getTime()).toBe(startOfZonedMonth(NOW).getTime());
    expect(last.label).toMatch(/Dec/);
  });
});

describe('current week includes December purchases', () => {
  it('counts a stash bought on 5 Dec in the last bucket', () => {
    const stashes: Stash[] = [
      {
        id: '1',
        name: 'Test',
        grams: 5,
        priceCents: 10000,
        costPerGramCents: 2000,
        purchasedAt: '2026-12-05T10:00:00.000Z',
        finishedAt: null,
      },
    ];
    const buckets = spendBucketsByWeek(stashes, 4, NOW);
    const last = buckets[buckets.length - 1]!;
    expect(last.cents).toBe(10000);
  });
});