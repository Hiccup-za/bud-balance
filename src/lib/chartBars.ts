/** Bar height as a percentage of the plot area (0–100). Zero spend → no visible bar. */
export function chartBarHeightPercent(cents: number, maxCents: number): number {
  if (cents <= 0 || maxCents <= 0) return 0;
  return (cents / maxCents) * 100;
}

export function chartMaxCents(centsList: number[]): number {
  return Math.max(...centsList, 0);
}