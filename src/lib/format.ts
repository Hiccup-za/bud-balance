import { addZonedDays, TZ, zonedParts } from './timezone';

const money = new Intl.NumberFormat('en-ZA', {
  style: 'currency',
  currency: 'ZAR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const moneyWhole = new Intl.NumberFormat('en-ZA', {
  style: 'currency',
  currency: 'ZAR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const monthShortFmt = new Intl.DateTimeFormat('en-ZA', {
  timeZone: TZ,
  month: 'short',
});

/** Format cents as ZAR like `R 1 250,00` */
export function formatZarFromCents(cents: number): string {
  return money.format(cents / 100);
}

export function formatZar(rand: number): string {
  return money.format(rand);
}

export function formatZarCompactFromCents(cents: number): string {
  if (cents % 100 === 0) {
    return moneyWhole.format(cents / 100);
  }
  return formatZarFromCents(cents);
}

function monthShort(date: Date): string {
  return monthShortFmt.format(date);
}

function timeHm(date: Date): string {
  const { hour, minute } = zonedParts(date);
  const h = String(hour).padStart(2, '0');
  const m = String(minute).padStart(2, '0');
  return `${h}:${m}`;
}

/** SA style date without a leading zero on the day: `5 Dec 2026` */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  const { day, year } = zonedParts(d);
  return `${day} ${monthShort(d)} ${year}`;
}

/** SA style: `5 Dec 2026, 22:30` */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const { day, year } = zonedParts(d);
  return `${day} ${monthShort(d)} ${year}, ${timeHm(d)}`;
}

/**
 * Week chart label from week start (Monday). If the week crosses into a later month,
 * prefer the first day in that month (e.g. week 30 Nov–6 Dec → `1 Dec`).
 */
export function formatChartWeekLabel(weekStart: Date, now: Date = weekStart): string {
  const { month: nowMonth, year: nowYear } = zonedParts(now);
  for (let offset = 0; offset < 7; offset++) {
    const day = addZonedDays(weekStart, offset);
    const p = zonedParts(day);
    if (p.month === nowMonth && p.year === nowYear) {
      return `${p.day} ${monthShort(day)}`;
    }
  }
  const { day } = zonedParts(weekStart);
  return `${day} ${monthShort(weekStart)}`;
}

/** Month chart label: `Dec 26` */
export function formatChartMonthLabel(date: Date): string {
  const { year } = zonedParts(date);
  const yy = String(year).slice(-2);
  return `${monthShort(date)} ${yy}`;
}

export function formatGrams(grams: number): string {
  return `${grams.toFixed(grams % 1 === 0 ? 0 : 2)} g`;
}