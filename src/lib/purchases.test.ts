import { describe, expect, it } from 'vitest';
import { lastPurchase, purchasesOf, withPurchases } from './purchases';
import type { Stash } from './types';

const legacy: Stash = {
  id: 's1',
  name: 'Mimosa',
  grams: 7,
  priceCents: 49000,
  costPerGramCents: 7000,
  purchasedAt: '2026-11-12T10:00:00.000Z',
  finishedAt: null,
};

describe('purchases', () => {
  it('treats a stash from before re-ups as one purchase', () => {
    expect(purchasesOf(legacy)).toEqual([
      { id: 's1', grams: 7, priceCents: 49000, at: '2026-11-12T10:00:00.000Z' },
    ]);
  });

  it('re-totals grams, price and cost per gram after a re-up', () => {
    const next = withPurchases(legacy, [
      ...purchasesOf(legacy),
      { id: 'p2', grams: 3.5, priceCents: 21000, at: '2026-12-01T10:00:00.000Z' },
    ]);
    expect(next.grams).toBe(10.5);
    expect(next.priceCents).toBe(70000);
    expect(next.costPerGramCents).toBe(6667);
    expect(next.purchasedAt).toBe('2026-11-12T10:00:00.000Z');
    expect(lastPurchase(next).id).toBe('p2');
  });

  it('counts a free re-up as grams with no cost', () => {
    const next = withPurchases(legacy, [
      ...purchasesOf(legacy),
      { id: 'p2', grams: 7, priceCents: 0, at: '2026-12-01T10:00:00.000Z' },
    ]);
    expect(next.grams).toBe(14);
    expect(next.priceCents).toBe(49000);
    expect(next.costPerGramCents).toBe(3500);
  });
});
