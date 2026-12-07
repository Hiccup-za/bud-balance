import { TZ } from './timezone';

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

const dateFmt = new Intl.DateTimeFormat('en-ZA', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const dateTimeFmt = new Intl.DateTimeFormat('en-ZA', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return dateTimeFmt.format(new Date(iso));
}

export function formatGrams(grams: number): string {
  return `${grams.toFixed(grams % 1 === 0 ? 0 : 2)} g`;
}
const randDigits = new Intl.NumberFormat('en-ZA', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const randWholeDigits = new Intl.NumberFormat('en-ZA', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Tight rand for big numbers in the UI: `R28,82`, or `R503` when whole. */
export function formatRand(cents: number, opts: { whole?: boolean } = {}): string {
  const sign = cents < 0 ? '−' : '';
  const abs = Math.abs(cents) / 100;
  return `${sign}R${(opts.whole ? randWholeDigits : randDigits).format(opts.whole ? Math.round(abs) : abs)}`;
}
