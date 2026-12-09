import { purchasesOf } from './purchases';
import type { Stash } from './types';
import {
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
  let sum = 0;
  for (const s of stashes) {
    for (const p of purchasesOf(s)) {
      const t = new Date(p.at).getTime();
      if (t >= start && t < end) sum += p.priceCents;
    }
  }
  return sum;
}

export function spendForCurrentWeekCents(stashes: Stash[], now: Date): number {
  const start = startOfZonedWeek(now);
  const end = startOfZonedWeek(addDays(start, 7));
  return purchaseSpendInRangeCents(stashes, start, end);
}

export function spendForCurrentMonthCents(stashes: Stash[], now: Date): number {
  const start = startOfZonedMonth(now);
  const end = addZonedMonths(start, 1);
  return purchaseSpendInRangeCents(stashes, start, end);
}

export function spendForCurrentYearCents(stashes: Stash[], now: Date): number {
  const start = startOfZonedYear(now);
  const end = addZonedMonths(start, 12);
  return purchaseSpendInRangeCents(stashes, start, end);
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86_400_000);
}

export function spendBucketsByWeek(
  stashes: Stash[],
  weeks: number,
  now: Date,
): { label: string; cents: number; start: Date }[] {
  const buckets: { label: string; cents: number; start: Date }[] = [];
  let weekStart = startOfZonedWeek(now);
  for (let i = 0; i < weeks; i++) {
    const end = addDays(weekStart, 7);
    const cents = purchaseSpendInRangeCents(stashes, weekStart, end);
    const label = new Intl.DateTimeFormat('en-ZA', {
      timeZone: 'Africa/Johannesburg',
      day: 'numeric',
      month: 'short',
    }).format(weekStart);
    buckets.unshift({ label, cents, start: weekStart });
    weekStart = addDays(weekStart, -7);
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
    const label = new Intl.DateTimeFormat('en-ZA', {
      timeZone: 'Africa/Johannesburg',
      month: 'short',
      year: '2-digit',
    }).format(mStart);
    buckets.unshift({ label, cents, start: mStart });
    mStart = addZonedMonths(mStart, -1);
  }
  return buckets;
}