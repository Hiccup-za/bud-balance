import { bayerDither, mixRgb, type Rgb } from './bayer';

export type WaveBand = { color: Rgb; width: number };

export const DEFAULT_WAVE_BANDS: WaveBand[] = [
  { color: [212, 146, 42], width: 0.18 },
  { color: [232, 236, 228], width: 0.14 },
  { color: [92, 184, 127], width: 0.2 },
];

export type WaveOrigin = { x: number; y: number; rx: number; ry: number };

/** Normalised distance from pill-shaped origin (0 at edge, negative inside). */
export function waveSignedDistance(
  px: number,
  py: number,
  origin: WaveOrigin,
): number {
  const dx = Math.abs(px - origin.x) - origin.rx;
  const dy = Math.abs(py - origin.y) - origin.ry;
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0);
}

/** Progress 0–1: how far the wave front has travelled (in normalised card units). */
export function waveFrontRadius(progress: number, maxRadius: number): number {
  const eased = 1 - Math.pow(1 - Math.max(0, Math.min(1, progress)), 2.2);
  return eased * maxRadius;
}

/** Bulge offset along surface normal direction (pixels). */
export function waveBulge(
  signedDist: number,
  front: number,
  amplitude: number,
): number {
  const band = 0.12;
  const d = signedDist - front;
  if (d > band || d < -band * 3) return 0;
  const t = 1 - Math.abs(d) / band;
  return amplitude * Math.sin(t * Math.PI) * Math.max(0, t);
}

/** Colour band index from distance past wave front. */
export function waveBandColor(
  signedDist: number,
  front: number,
  bands: WaveBand[],
): Rgb | null {
  const past = signedDist - front;
  if (past < 0 || past > bands.reduce((s, b) => s + b.width, 0) * 1.4) return null;
  let acc = 0;
  for (const band of bands) {
    acc += band.width;
    if (past <= acc) {
      const local = (past - (acc - band.width)) / band.width;
      const fade = 1 - local;
      return mixRgb(band.color, [14, 16, 20], 1 - fade * 0.35);
    }
  }
  return null;
}

export type WaveSampleInput = {
  px: number;
  py: number;
  progress: number;
  maxRadius: number;
  origin: WaveOrigin;
  baseColor: Rgb;
  bands?: WaveBand[];
  intensity?: number;
  dissolve?: number;
};

/** Intensity 0–1 for dither at one logical pixel. */
export function sampleWavePixel(input: WaveSampleInput): number {
  const bands = input.bands ?? DEFAULT_WAVE_BANDS;
  const intensity = input.intensity ?? 1;
  const dissolve = input.dissolve ?? 0;
  const sd = waveSignedDistance(input.px, input.py, input.origin);
  const front = waveFrontRadius(input.progress, input.maxRadius);
  const bulge = waveBulge(sd, front, 0.08 * intensity);

  const band = waveBandColor(sd - bulge, front, bands);
  let lit = 0.06;
  if (band) {
    const past = sd - bulge - front;
    lit = Math.max(0.15, 1 - past * 0.8);
  }

  if (dissolve > 0 && band) {
    lit *= 1 - dissolve;
  }

  if (input.progress > 0.85 && !band) {
    lit += (input.progress - 0.85) * 0.4;
  }

  return Math.min(1, lit * intensity);
}

export function shouldPaintWavePixel(
  input: WaveSampleInput,
  gridX: number,
  gridY: number,
): boolean {
  const v = sampleWavePixel(input);
  return bayerDither(v, gridX, gridY);
}

/** Ambient slow wave for hero backgrounds. */
export function sampleAmbientWave(
  px: number,
  py: number,
  time: number,
  intensity = 0.12,
): number {
  const front = ((time * 0.08) % 1.4) - 0.2;
  const sd = px * 0.9 + py * 0.35;
  const d = sd - front;
  if (d < 0 || d > 0.25) return 0.02;
  return intensity * (1 - d / 0.25);
}