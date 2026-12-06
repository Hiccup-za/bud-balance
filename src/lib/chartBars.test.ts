import { describe, expect, it } from 'vitest';
import { chartBarHeightPercent, chartMaxCents } from './chartBars';

describe('chartBarHeightPercent', () => {
  it('returns 0 for zero spend', () => {
    expect(chartBarHeightPercent(0, 1000)).toBe(0);
  });

  it('scales proportionally to max', () => {
    expect(chartBarHeightPercent(500, 1000)).toBe(50);
    expect(chartBarHeightPercent(250, 1000)).toBe(25);
  });

  it('returns 0 when max is 0', () => {
    expect(chartBarHeightPercent(100, 0)).toBe(0);
  });
});

describe('chartMaxCents', () => {
  it('uses 0 when all buckets empty', () => {
    expect(chartMaxCents([0, 0])).toBe(0);
  });
});