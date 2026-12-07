import type { Stash } from './types';
import { formatChartMonthLabel, formatChartWeekLabel } from './format';
import {
  addZonedDays,
  addZonedMonths,
  startOfZonedMonth,
  startOfZonedWeek,
  startOfZonedYear,
} from './timezone';

export function purchaseSpendInRangeCents(
  stashes: Stash[],
  rangeStart: Date,
  rangeEnd: Date,
): number {
  const start = rangeStart.getTime();
  const end = rangeEnd.getTime();
  return stashes.reduce((sum, s) => {
    const t = new Date(s.purchasedAt).getTime();
    if (t >= start && t < end) {
      return sum + s.priceCents;
    }
    return sum;
  }, 0);
}

export function spendForCurrentWeekCents(stashes: Stash[], now: Date): number {
  const start = startOfZonedWeek(now);
  const end = addZonedDays(start, 7);
  return purchaseSpendInRangeCents(stashes, start, end);
}

export function spendForCurrentMonthCents(stashes: Stash[], now: Date): number {
  const start = startOfZonedMonth(now);
  const end = addZonedMonths(start, 1);
  return purchaseSpendInRangeCents(stashes, start, end);
}

export function spendForPreviousMonthCents(stashes: Stash[], now: Date): number {
  const end = startOfZonedMonth(now);
  const start = addZonedMonths(end, -1);
  return purchaseSpendInRangeCents(stashes, start, end);
}

export function spendForCurrentYearCents(stashes: Stash[], now: Date): number {
  const start = startOfZonedYear(now);
  const end = addZonedMonths(start, 12);
  return purchaseSpendInRangeCents(stashes, start, end);
}

export function spendBucketsByWeek(
  stashes: Stash[],
  weeks: number,
  now: Date,
): { label: string; cents: number; start: Date }[] {
  const buckets: { label: string; cents: number; start: Date }[] = [];
  let weekStart = startOfZonedWeek(now);
  for (let i = 0; i < weeks; i++) {
    const end = addZonedDays(weekStart, 7);
    const cents = purchaseSpendInRangeCents(stashes, weekStart, end);
    buckets.unshift({
      label: formatChartWeekLabel(weekStart),
      cents,
      start: weekStart,
    });
    weekStart = addZonedDays(weekStart, -7);
  }
  return buckets;
}

export function spendBucketsByMonth(
  stashes: Stash[],
  months: number,
  now: Date,
): { label: string; cents: number; start: Date }[] {
  const buckets: { label: string; cents: number; start: Date }[] = [];
  let mStart = startOfZonedMonth(now);
  for (let i = 0; i < months; i++) {
    const end = addZonedMonths(mStart, 1);
    const cents = purchaseSpendInRangeCents(stashes, mStart, end);
    buckets.unshift({
      label: formatChartMonthLabel(mStart),
      cents,
      start: mStart,
    });
    mStart = addZonedMonths(mStart, -1);
  }
  return buckets;
}