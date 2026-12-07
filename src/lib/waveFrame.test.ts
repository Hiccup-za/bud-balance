import { describe, expect, it } from 'vitest';
import {
  bandColorAt,
  cardBulgeScale,
  distOutsidePill,
  maxWaveReach,
  sampleSwellPixel,
} from './waveFrame';

describe('distOutsidePill', () => {
  it('is zero on the button edge and positive outside', () => {
    const r = { x: 40, y: 200, w: 120, h: 48 };
    expect(distOutsidePill(100, 224, r)).toBeLessThanOrEqual(0);
    expect(distOutsidePill(10, 224, r)).toBeGreaterThan(0);
  });
});

describe('maxWaveReach', () => {
  it('covers card corners', () => {
    const r = { x: 50, y: 300, w: 100, h: 40 };
    const reach = maxWaveReach(r, 350, 500);
    expect(reach).toBeGreaterThan(200);
  });
});

describe('sampleSwellPixel', () => {
  it('returns opaque band colour ahead of the front', () => {
    const origin = { x: 50, y: 300, w: 100, h: 40 };
    const mid = sampleSwellPixel(200, 100, 0.55, 'out', origin, 350, 500, 0);
    expect(mid).not.toBeNull();
    expect(mid!.alpha).toBeGreaterThanOrEqual(0.5);
  });
});

describe('bandColorAt', () => {
  it('orders amber outside to green inside', () => {
    expect(bandColorAt(4, 32)[0]).toBeGreaterThan(bandColorAt(28, 32)[0]);
  });
});

describe('cardBulgeScale', () => {
  it('peaks around mid swell', () => {
    expect(cardBulgeScale(0.5, 'out')).toBeGreaterThan(1.01);
    expect(cardBulgeScale(0, 'out')).toBe(1);
  });
});