import { bayerThreshold, type Rgb } from './bayer';

export const WAVE_PIXEL = 3;
export const BAND_PX = 32;
export const GATHER_MS = 150;
export const SWELL_MS = 1300;
export const WAVE_OUT_MS = GATHER_MS + SWELL_MS;
export const WAVE_IN_MS = 1100;

export type WaveRect = { x: number; y: number; w: number; h: number };

export const WAVE_AMBER: Rgb = [212, 146, 42];
export const WAVE_WHITE: Rgb = [232, 236, 228];
export const WAVE_GREEN: Rgb = [92, 184, 127];

/** Distance from point to rounded-rect pill (0 on border, positive outside). */
export function distOutsidePill(px: number, py: number, r: WaveRect): number {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const hw = r.w / 2;
  const hh = r.h / 2;
  const dx = Math.abs(px - cx) - hw;
  const dy = Math.abs(py - cy) - hh;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
}

export function maxWaveReach(rect: WaveRect, cardW: number, cardH: number): number {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const corners = [
    [0, 0],
    [cardW, 0],
    [0, cardH],
    [cardW, cardH],
  ] as const;
  let m = 0;
  for (const [x, y] of corners) {
    m = Math.max(m, Math.hypot(x - cx, y - cy));
  }
  return m + 24;
}

/** Band colour: outside (amber) → mid (white) → inside (green). */
export function bandColorAt(depth: number, bandPx: number): Rgb {
  const t = Math.max(0, Math.min(1, depth / bandPx));
  if (t < 0.34) return WAVE_AMBER;
  if (t < 0.67) return WAVE_WHITE;
  return WAVE_GREEN;
}

export type GatherHop = { fromX: number; fromY: number };

/** Deterministic hop origin per cell. */
export function gatherHopOrigin(gx: number, gy: number, cardW: number, cardH: number): GatherHop {
  const n = (gx * 17 + gy * 31) % 97;
  return {
    fromX: (n / 97) * cardW,
    fromY: ((n * 3) % 89) / 89 * cardH,
  };
}

export type FramePixel = { rgb: Rgb; alpha: number };

export function sampleGatherPixel(
  px: number,
  py: number,
  gx: number,
  gy: number,
  gatherT: number,
  target: WaveRect,
  cardW: number,
  cardH: number,
): FramePixel | null {
  const hop = gatherHopOrigin(gx, gy, cardW, cardH);
  const tcx = target.x + target.w / 2;
  const tcy = target.y + target.h / 2;
  const eased = 1 - Math.pow(1 - gatherT, 2.5);
  const hx = hop.fromX + (tcx - hop.fromX) * eased;
  const hy = hop.fromY + (tcy - hop.fromY) * eased;
  const dist = Math.hypot(px - hx, py - hy);
  if (dist > WAVE_PIXEL * 1.8) return null;
  const spark = bayerThreshold(gx, gy) < 0.55 + gatherT * 0.4;
  if (!spark) return null;
  return { rgb: WAVE_WHITE, alpha: 0.75 + gatherT * 0.25 };
}

export function sampleSwellPixel(
  px: number,
  py: number,
  swellT: number,
  direction: 'out' | 'in',
  origin: WaveRect,
  cardW: number,
  cardH: number,
  dissolve: number,
): FramePixel | null {
  const reach = maxWaveReach(origin, cardW, cardH);
  const eased = direction === 'out' ? 1 - Math.pow(1 - swellT, 2.1) : Math.pow(swellT, 2.1);
  const front = eased * reach;
  const dist = distOutsidePill(px, py, origin);
  const delta = dist - front;

  if (direction === 'in') {
    const invFront = (1 - eased) * reach;
    const deltaIn = dist - invFront;
    if (deltaIn > BAND_PX) return null;
    if (deltaIn > 0) {
      return { rgb: bandColorAt(deltaIn, BAND_PX), alpha: 1 };
    }
    return { rgb: WAVE_GREEN, alpha: 0.15 * (1 - dissolve) };
  }

  if (delta > BAND_PX) return null;

  if (delta > 0) {
    return { rgb: bandColorAt(delta, BAND_PX), alpha: 1 };
  }

  const behind = -delta;
  const dither = bayerThreshold(Math.floor(px / WAVE_PIXEL), Math.floor(py / WAVE_PIXEL));
  const wash = Math.min(1, behind / 48 + dissolve * 0.6);
  if (dither > 0.35 + wash * 0.5) {
    return { rgb: WAVE_GREEN, alpha: 0.25 + wash * 0.45 };
  }
  if (wash > 0.55 && dither > 0.2) {
    return { rgb: WAVE_WHITE, alpha: 0.35 * wash };
  }
  return null;
}

export function cardBulgeScale(swellT: number, direction: 'out' | 'in'): number {
  const t = direction === 'out' ? swellT : 1 - swellT;
  return 1 + 0.02 * Math.sin(Math.max(0, Math.min(1, t)) * Math.PI);
}

/** Ambient hero wave — visible dither field, ~10 s cycle. */
export function sampleAmbientField(
  gx: number,
  gy: number,
  cols: number,
  rows: number,
  timeSec: number,
  cycleSec = 10,
): FramePixel | null {
  const px = (gx + 0.5) / cols;
  const py = (gy + 0.5) / rows;
  const phase = (timeSec % cycleSec) / cycleSec;
  const front = phase * 1.5 - 0.15;
  const d = px * 0.85 + py * 0.55 - front;
  if (d < 0 || d > 0.18) {
    if (bayerThreshold(gx, gy) > 0.94) return { rgb: [40, 48, 44], alpha: 0.06 };
    return null;
  }
  const strength = 1 - d / 0.18;
  const thr = bayerThreshold(gx, gy);
  const rgb = thr < 0.4 ? WAVE_AMBER : thr < 0.72 ? WAVE_WHITE : WAVE_GREEN;
  const alpha = 0.15 + strength * 0.22;
  if (thr > 0.15 + strength * 0.55) return null;
  return { rgb, alpha };
}