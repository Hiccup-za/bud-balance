import { describe, expect, it } from 'vitest';
import { bayerDither, bayerThreshold, BAYER_8 } from './bayer';

describe('bayerThreshold', () => {
  it('is periodic with period 8', () => {
    expect(bayerThreshold(0, 0)).toBe(bayerThreshold(8, 8));
    expect(bayerThreshold(3, 5)).toBe(bayerThreshold(11, 13));
  });

  it('returns values in [0, 1)', () => {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const t = bayerThreshold(x, y);
        expect(t).toBeGreaterThanOrEqual(0);
        expect(t).toBeLessThan(1);
        expect(t).toBe(BAYER_8[y]![x]! / 64);
      }
    }
  });
});

describe('bayerDither', () => {
  it('lights high values and dims low values', () => {
    expect(bayerDither(1, 0, 0)).toBe(true);
    expect(bayerDither(0, 0, 0)).toBe(false);
  });
});