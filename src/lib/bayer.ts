/** 8×8 Bayer matrix, values 0–63 (row-major). */
export const BAYER_8: readonly (readonly number[])[] = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
] as const;

/** Ordered-dither threshold in [0, 1) for pixel (x, y). */
export function bayerThreshold(x: number, y: number): number {
  const row = ((y % 8) + 8) % 8;
  const col = ((x % 8) + 8) % 8;
  return BAYER_8[row]![col]! / 64;
}

/** Returns true when `value` in [0,1] should render as lit after dithering. */
export function bayerDither(value: number, x: number, y: number): boolean {
  return value > bayerThreshold(x, y);
}

/** RGB 0–255 */
export type Rgb = [number, number, number];

export function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const s = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * s),
    Math.round(a[1] + (b[1] - a[1]) * s),
    Math.round(a[2] + (b[2] - a[2]) * s),
  ];
}

export function parseCssRgb(css: string): Rgb {
  const el = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!el) return [0, 0, 0];
  const ctx = el.getContext('2d');
  if (!ctx) return [0, 0, 0];
  ctx.fillStyle = css;
  const out = ctx.fillStyle;
  if (typeof out !== 'string' || !out.startsWith('#')) return [128, 128, 128];
  const hex = out.slice(1);
  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}