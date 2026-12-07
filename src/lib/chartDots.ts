import { chartBarHeightPercent, chartMaxCents } from './chartBars';

/** Dot-matrix chart: lit pixel rows in a column (0–maxRows). */
export function dotColumnRows(cents: number, maxCents: number, maxRows: number): number {
  if (cents <= 0 || maxCents <= 0 || maxRows <= 0) return 0;
  const pct = chartBarHeightPercent(cents, maxCents);
  return Math.round((pct / 100) * maxRows);
}

export { chartMaxCents };