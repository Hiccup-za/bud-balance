import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WAVE_BANDS,
  sampleAmbientWave,
  waveBandColor,
  waveFrontRadius,
  waveSignedDistance,
} from './ditherWave';

describe('waveSignedDistance', () => {
  it('is negative inside pill origin', () => {
    const d = waveSignedDistance(0.5, 0.5, { x: 0.5, y: 0.5, rx: 0.2, ry: 0.08 });
    expect(d).toBeLessThan(0);
  });

  it('grows outside pill', () => {
    const d = waveSignedDistance(1, 0.5, { x: 0.5, y: 0.5, rx: 0.2, ry: 0.08 });
    expect(d).toBeGreaterThan(0);
  });
});

describe('waveFrontRadius', () => {
  it('starts at 0 and reaches max at progress 1', () => {
    expect(waveFrontRadius(0, 2)).toBe(0);
    expect(waveFrontRadius(1, 2)).toBeCloseTo(2, 5);
  });
});

describe('waveBandColor', () => {
  it('returns amber then white bands behind the front', () => {
    const front = 0.4;
    const amber = waveBandColor(front + 0.05, front, DEFAULT_WAVE_BANDS);
    const white = waveBandColor(front + 0.2, front, DEFAULT_WAVE_BANDS);
    expect(amber).not.toBeNull();
    expect(white).not.toBeNull();
    expect(white![0]).toBeGreaterThan(amber![0]);
  });
});

describe('sampleAmbientWave', () => {
  it('returns low baseline with occasional peaks', () => {
    const v = sampleAmbientWave(0.3, 0.4, 0.5);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThanOrEqual(0.15);
  });
});