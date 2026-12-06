import { describe, expect, it } from 'vitest';
import { deriveStashFields, randToCents } from './deriveStash';

describe('deriveStashFields', () => {
  it('derives cost per gram from grams and price', () => {
    const r = deriveStashFields({ grams: 10, priceRand: 250, costPerGramRand: null });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.costPerGramRand).toBe(25);
    }
  });

  it('derives price from grams and cost per gram', () => {
    const r = deriveStashFields({ grams: 5, priceRand: null, costPerGramRand: 30 });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.priceRand).toBe(150);
  });

  it('derives grams from price and cost per gram', () => {
    const r = deriveStashFields({ grams: null, priceRand: 200, costPerGramRand: 40 });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.grams).toBe(5);
  });

  it('rejects fewer than two fields', () => {
    expect(deriveStashFields({ grams: 1, priceRand: null, costPerGramRand: null }).ok).toBe(
      false,
    );
  });

  it('rejects inconsistent triple', () => {
    const r = deriveStashFields({ grams: 10, priceRand: 100, costPerGramRand: 5 });
    expect(r.ok).toBe(false);
  });
});

describe('randToCents', () => {
  it('rounds to cents', () => {
    expect(randToCents(12.345)).toBe(1235);
  });
});