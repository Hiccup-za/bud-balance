import { computeSpendProjection } from './projection';
import { sessionsForStash } from './stashStats';
import {
  addZonedDays,
  addZonedMonths,
  daysBetweenZoned,
  startOfZonedDay,
  startOfZonedMonth,
  startOfZonedWeek,
  TZ,
} from './timezone';
import type { Session, Stash } from './types';

const DAY_MS = 86_400_000;

/** Sessions you get per gram, from finished stashes that had sessions. */
export function sessionsPerGramRates(stashes: Stash[], sessions: Session[]): number[] {
  return stashes
    .filter((s) => s.finishedAt !== null && s.grams > 0)
    .map((s) => sessionsForStash(sessions, s.id).length / s.grams)
    .filter((r) => r > 0);
}

export type SessionsLeft = {
  used: number;
  /** expected total sessions for this stash: mean, low, high */
  expected: number;
  expectedLow: number;
  expectedHigh: number;
  /** remaining sessions as a whole-number range, never negative */
  leftLow: number;
  leftHigh: number;
  /** remaining on the mean estimate, fractional, never negative */
  leftMean: number;
};

/**
 * Estimate what's left in a stash from how many sessions per gram your
 * finished stashes gave you. Null until at least one finished stash exists.
 */
export function estimateSessionsLeft(
  stash: Stash,
  stashes: Stash[],
  sessions: Session[],
): SessionsLeft | null {
  const rates = sessionsPerGramRates(
    stashes.filter((s) => s.id !== stash.id),
    sessions,
  );
  if (rates.length === 0 || stash.grams <= 0) return null;
  const mean = rates.reduce((a, b) => a + b, 0) / rates.length;
  const used = sessionsForStash(sessions, stash.id).length;
  const expected = stash.grams * mean;
  const expectedLow = stash.grams * Math.min(...rates);
  const expectedHigh = stash.grams * Math.max(...rates);
  return {
    used,
    expected,
    expectedLow,
    expectedHigh,
    leftLow: Math.max(0, Math.floor(expectedLow - used)),
    leftHigh: Math.max(0, Math.ceil(expectedHigh - used)),
    leftMean: Math.max(0, expected - used),
  };
}

/** "0–1", "3", "4–6" */
export function formatLeftRange(left: SessionsLeft): string {
  return left.leftLow === left.leftHigh
    ? String(left.leftHigh)
    : `${left.leftLow}–${left.leftHigh}`;
}

export function lastSession(sessions: Session[], now: Date): Session | null {
  let latest: Session | null = null;
  for (const s of sessions) {
    if (new Date(s.at).getTime() > now.getTime()) continue;
    if (!latest || s.at > latest.at) latest = s;
  }
  return latest;
}

/** Whole hours since the last session, or null if there isn't one. */
export function hoursSinceLast(sessions: Session[], now: Date): number | null {
  const last = lastSession(sessions, now);
  if (!last) return null;
  return Math.floor((now.getTime() - new Date(last.at).getTime()) / 3_600_000);
}

/** "43h" under three days, then "4d" */
export function formatSince(hours: number): string {
  if (hours < 1) return 'now';
  if (hours < 72) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export type Night = { start: Date; label: string; lit: boolean; isToday: boolean };

const weekdayLetter = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, weekday: 'narrow' });

/** The last `n` local days, oldest first, each flagged if it had a session. */
export function lastNights(sessions: Session[], now: Date, n = 7): Night[] {
  const today = startOfZonedDay(now);
  const nights: Night[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = addZonedDays(today, -i);
    const end = addZonedDays(start, 1);
    const lit = sessions.some((s) => {
      const t = new Date(s.at).getTime();
      return t >= start.getTime() && t < end.getTime();
    });
    const midday = new Date(start.getTime() + DAY_MS / 2);
    nights.push({ start, label: weekdayLetter.format(midday), lit, isToday: i === 0 });
  }
  return nights;
}

/**
 * What one session of a stash cost you. Open stashes are priced against the
 * expected session count, so early sessions aren't charged the whole bag.
 */
export function sessionValueCents(
  stash: Stash,
  stashes: Stash[],
  sessions: Session[],
): number | null {
  const count = sessionsForStash(sessions, stash.id).length;
  if (count === 0) return null;
  if (stash.finishedAt === null) {
    const est = estimateSessionsLeft(stash, stashes, sessions);
    if (est) return Math.round(stash.priceCents / Math.max(count, est.expected));
  }
  return Math.round(stash.priceCents / count);
}

/** Sum of what each session in [start, end) cost you. */
export function smokedValueCents(
  stashes: Stash[],
  sessions: Session[],
  start: Date,
  end: Date,
): number {
  const perSession = new Map<string, number>();
  for (const st of stashes) {
    const v = sessionValueCents(st, stashes, sessions);
    if (v !== null) perSession.set(st.id, v);
  }
  let total = 0;
  for (const s of sessions) {
    const t = new Date(s.at).getTime();
    if (t >= start.getTime() && t < end.getTime()) total += perSession.get(s.stashId) ?? 0;
  }
  return total;
}

export type MonthPace = {
  smokedCents: number;
  sessions: number;
  /** what a typical month costs, from the spend projection */
  usualMonthCents: number;
  /** where you'd usually be by the end of today */
  usualByTodayCents: number;
  /** positive = under your usual pace */
  underCents: number;
  dayOfMonth: number;
  daysInMonth: number;
} | null;

export function monthPace(stashes: Stash[], sessions: Session[], now: Date): MonthPace {
  const projection = computeSpendProjection({ stashes, sessions, now });
  if (!projection.ok) return null;
  const start = startOfZonedMonth(now);
  const end = addZonedMonths(start, 1);
  const daysInMonth = daysBetweenZoned(start, end);
  const dayOfMonth = daysBetweenZoned(start, now) + 1;
  const smokedCents = smokedValueCents(stashes, sessions, start, end);
  const usualMonthCents = projection.periods.monthlyCents;
  const usualByTodayCents = Math.round((usualMonthCents * dayOfMonth) / daysInMonth);
  const count = sessions.filter((s) => {
    const t = new Date(s.at).getTime();
    return t >= start.getTime() && t < end.getTime();
  }).length;
  return {
    smokedCents,
    sessions: count,
    usualMonthCents,
    usualByTodayCents,
    underCents: usualByTodayCents - smokedCents,
    dayOfMonth,
    daysInMonth,
  };
}

/** Sessions per day over the trailing window. */
export function sessionRatePerDay(sessions: Session[], now: Date, days = 28): number {
  const start = addZonedDays(startOfZonedDay(now), -(days - 1));
  const count = sessions.filter((s) => {
    const t = new Date(s.at).getTime();
    return t >= start.getTime() && t <= now.getTime();
  }).length;
  return count / days;
}

/** Latest likely day you'll run out, at your recent pace. */
export function reUpBy(left: SessionsLeft, sessions: Session[], now: Date): Date | null {
  const rate = sessionRatePerDay(sessions, now);
  if (rate <= 0) return null;
  return new Date(now.getTime() + (left.leftHigh / rate) * DAY_MS);
}

const weekdayShort = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, weekday: 'short' });
const dayMonth = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, day: 'numeric', month: 'short' });

/** "Today", "Tomorrow", "Wed", or "19 Dec" further out */
export function formatDayNear(date: Date, now: Date): string {
  const diff = Math.round(
    (startOfZonedDay(date).getTime() - startOfZonedDay(now).getTime()) / DAY_MS,
  );
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff < 7) return weekdayShort.format(date);
  return dayMonth.format(date);
}

export type WeekBucket = { start: Date; label: string; count: number; isCurrent: boolean };

export function sessionsPerWeek(sessions: Session[], now: Date, weeks = 8): WeekBucket[] {
  const current = startOfZonedWeek(now);
  const out: WeekBucket[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addZonedDays(current, -7 * i);
    const end = addZonedDays(start, 7);
    const count = sessions.filter((s) => {
      const t = new Date(s.at).getTime();
      return t >= start.getTime() && t < end.getTime();
    }).length;
    out.push({ start, label: dayMonth.format(start), count, isCurrent: i === 0 });
  }
  return out;
}

export type StrainRank = {
  stash: Stash;
  sessions: number;
  valueCents: number | null;
  isActive: boolean;
  isBestValue: boolean;
  days: number | null;
};

/** Stashes ranked by cost per session; best value is picked among finished ones. */
export function rankStrains(
  stashes: Stash[],
  sessions: Session[],
  activeStashId: string | null,
  sort: 'value' | 'recent' = 'value',
): StrainRank[] {
  const rows: StrainRank[] = stashes.map((stash) => {
    const list = sessionsForStash(sessions, stash.id);
    const end = stash.finishedAt
      ? new Date(stash.finishedAt)
      : list.length
        ? new Date(list[list.length - 1]!.at)
        : null;
    return {
      stash,
      sessions: list.length,
      valueCents: sessionValueCents(stash, stashes, sessions),
      isActive: stash.id === activeStashId && stash.finishedAt === null,
      isBestValue: false,
      days: end ? Math.max(1, daysBetweenZoned(new Date(stash.purchasedAt), end)) : null,
    };
  });
  // free bags would always win, so best value is picked among the ones you paid for
  const finished = rows.filter(
    (r) => r.stash.finishedAt !== null && r.valueCents !== null && r.stash.priceCents > 0,
  );
  if (finished.length > 1) {
    const best = finished.reduce((a, b) => (b.valueCents! < a.valueCents! ? b : a));
    best.isBestValue = true;
  }
  if (sort === 'recent') {
    return rows.sort((a, b) => b.stash.purchasedAt.localeCompare(a.stash.purchasedAt));
  }
  return rows.sort((a, b) => {
    if (a.valueCents === null) return 1;
    if (b.valueCents === null) return -1;
    return a.valueCents - b.valueCents;
  });
}

/** Stable foil hue (degrees) for a strain name, so each card keeps its colour. */
export function strainHue(name: string): number {
  let h = 0;
  for (const ch of name.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}
