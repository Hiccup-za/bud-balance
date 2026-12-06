export const TZ = 'Africa/Johannesburg';

/** Calendar parts in Johannesburg */
export function zonedParts(date: Date, timeZone: string = TZ): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const fmt = new Intl.DateTimeFormat('en-ZA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const get = (t: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === t)?.value);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
  };
}

export function startOfZonedDay(date: Date, timeZone: string = TZ): Date {
  const { year, month, day } = zonedParts(date, timeZone);
  return zonedDateTimeToUtc(year, month, day, 0, 0, timeZone);
}

export function addZonedDays(date: Date, days: number, timeZone: string = TZ): Date {
  const { year, month, day } = zonedParts(date, timeZone);
  const local = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  const { year: y2, month: m2, day: d2 } = zonedParts(local, timeZone);
  return zonedDateTimeToUtc(y2, m2, d2, 0, 0, timeZone);
}

/** Approximate UTC instant for a local wall time in `timeZone`. */
function zonedDateTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): Date {
  let guess = Date.UTC(year, month - 1, day, hour, minute, 0);
  for (let i = 0; i < 4; i++) {
    const p = zonedParts(new Date(guess), timeZone);
    const desiredLocal = Date.UTC(year, month - 1, day, hour, minute, 0);
    const actualLocal = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0);
    guess += desiredLocal - actualLocal;
  }
  return new Date(guess);
}

export function startOfZonedWeek(date: Date, timeZone: string = TZ): Date {
  const sod = startOfZonedDay(date, timeZone);
  const { year, month, day } = zonedParts(sod, timeZone);
  const midday = zonedDateTimeToUtc(year, month, day, 12, 0, timeZone);
  const weekday = new Intl.DateTimeFormat('en-ZA', {
    timeZone,
    weekday: 'short',
  }).format(midday);
  const map: Record<string, number> = {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
    Sat: 5,
    Sun: 6,
  };
  const offset = map[weekday] ?? 0;
  return addZonedDays(sod, -offset, timeZone);
}

export function startOfZonedMonth(date: Date, timeZone: string = TZ): Date {
  const { year, month } = zonedParts(date, timeZone);
  return zonedDateTimeToUtc(year, month, 1, 0, 0, timeZone);
}

export function startOfZonedYear(date: Date, timeZone: string = TZ): Date {
  const { year } = zonedParts(date, timeZone);
  return zonedDateTimeToUtc(year, 1, 1, 0, 0, timeZone);
}

export function addZonedMonths(date: Date, months: number, timeZone: string = TZ): Date {
  const { year, month, day } = zonedParts(date, timeZone);
  let m = month - 1 + months;
  const y = year + Math.floor(m / 12);
  m = ((m % 12) + 12) % 12;
  const dim = daysInMonth(y, m + 1);
  const d = Math.min(day, dim);
  return zonedDateTimeToUtc(y, m + 1, d, 0, 0, timeZone);
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function daysBetweenZoned(start: Date, end: Date, timeZone: string = TZ): number {
  const a = startOfZonedDay(start, timeZone).getTime();
  const b = startOfZonedDay(end, timeZone).getTime();
  return Math.max(0, Math.round((b - a) / 86_400_000));
}