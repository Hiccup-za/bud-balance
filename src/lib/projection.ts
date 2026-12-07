import type { Session, Stash } from './types';
import { formatZarFromCents } from './format';
import { finishedStashCostPerSession } from './stashStats';
import {
  addZonedDays,
  daysBetweenZoned,
  startOfZonedDay,
} from './timezone';
import { purchaseSpendInRangeCents } from './spend';

export const TRAILING_DAYS = 28;

export type ProjectionPeriod = {
  weeklyCents: number;
  monthlyCents: number;
  yearlyCents: number;
};

export type SpendProjection =
  | {
      ok: false;
      reason: string;
    }
  | {
      ok: true;
      dailyCents: number;
      purchaseDailyCents: number | null;
      sessionDailyCents: number | null;
      sessionsInWindow: number;
      costPerSession: number | null;
      periods: ProjectionPeriod;
      explanation: string;
      detail: string;
    };

export type ProjectionInput = {
  stashes: Stash[];
  sessions: Session[];
  now: Date;
  trailingDays?: number;
};

const DAYS_PER_MONTH = 365.25 / 12;

/**
 * Honest spend projection:
 * 1) Purchase trail — total stash purchase spend in the last N local days ÷ N.
 * 2) Session trail — (mean cost/session from finished stashes with sessions) × (sessions in last N days ÷ N).
 * Daily estimate is the arithmetic mean of whichever trails have data (need at least one).
 * Weekly/monthly/yearly = daily × 7 / (365.25÷12) / 365.25.
 */
export function computeSpendProjection(input: ProjectionInput): SpendProjection {
  const trailingDays = input.trailingDays ?? TRAILING_DAYS;
  const { stashes, sessions, now } = input;

  if (stashes.length === 0) {
    return { ok: false, reason: 'Add a purchase to see projections.' };
  }

  const windowStart = addZonedDays(startOfZonedDay(now), -(trailingDays - 1));
  const windowEnd = addZonedDays(startOfZonedDay(now), 1);

  const purchaseSpend = purchaseSpendInRangeCents(stashes, windowStart, windowEnd);
  const purchaseDailyCents = purchaseSpend / trailingDays;

  const sessionsInWindow = sessions.filter((s) => {
    const t = new Date(s.at).getTime();
    return t >= windowStart.getTime() && t < windowEnd.getTime();
  }).length;

  const costPerSession = finishedStashCostPerSession(stashes, sessions);
  let sessionDailyCents: number | null = null;
  if (costPerSession !== null && sessionsInWindow > 0) {
    sessionDailyCents = Math.round(
      (costPerSession * sessionsInWindow) / trailingDays,
    );
  }

  const parts: number[] = [];
  if (purchaseSpend > 0) parts.push(purchaseDailyCents);
  if (sessionDailyCents !== null) parts.push(sessionDailyCents);

  const firstPurchase = stashes.reduce(
    (min, s) => (s.purchasedAt < min ? s.purchasedAt : min),
    stashes[0]!.purchasedAt,
  );
  const historyDays =
    daysBetweenZoned(new Date(firstPurchase), now) + 1;

  if (parts.length === 0) {
    if (historyDays < 7) {
      return {
        ok: false,
        reason: 'Not enough history yet (need about a week of purchases or sessions).',
      };
    }
    return {
      ok: false,
      reason: 'No purchases or session pattern in the last 28 days to project from.',
    };
  }

  if (historyDays < 7 && sessions.length < 3 && stashes.length < 2) {
    return {
      ok: false,
      reason: 'Too little data for a reliable projection.',
    };
  }

  const dailyCents = Math.round(
    parts.reduce((a, b) => a + b, 0) / parts.length,
  );

  const periods: ProjectionPeriod = {
    weeklyCents: Math.round(dailyCents * 7),
    monthlyCents: Math.round(dailyCents * DAYS_PER_MONTH),
    yearlyCents: Math.round(dailyCents * 365.25),
  };

  const purchaseDailyRounded =
    purchaseSpend > 0 ? Math.round(purchaseDailyCents) : null;

  const explanation = buildExplanation({
    trailingDays,
    purchaseDailyCents: purchaseDailyRounded,
    sessionDailyCents,
    dailyCents,
  });

  const detail = buildProjectionDetail({
    trailingDays,
    purchaseDailyCents: purchaseDailyRounded,
    sessionDailyCents,
    sessionsInWindow,
    costPerSession,
  });

  return {
    ok: true,
    dailyCents,
    purchaseDailyCents: purchaseDailyRounded,
    sessionDailyCents,
    sessionsInWindow,
    costPerSession,
    periods,
    explanation,
    detail,
  };
}

export function buildProjectionSummary(args: {
  trailingDays: number;
  purchaseDailyCents: number | null;
  sessionDailyCents: number | null;
  dailyCents: number;
}): string {
  const daily = formatZarFromCents(args.dailyCents);
  if (args.purchaseDailyCents !== null && args.sessionDailyCents !== null) {
    return `Based on the last ${args.trailingDays} days of purchases and sessions, you are on track for about ${daily} per day.`;
  }
  if (args.purchaseDailyCents !== null) {
    return `Based on purchase spend over the last ${args.trailingDays} days, you are on track for about ${daily} per day.`;
  }
  return `Based on your session pace over the last ${args.trailingDays} days, you are on track for about ${daily} per day.`;
}

export function buildProjectionDetail(args: {
  trailingDays: number;
  purchaseDailyCents: number | null;
  sessionDailyCents: number | null;
  sessionsInWindow: number;
  costPerSession: number | null;
}): string {
  const lines: string[] = [];
  if (args.purchaseDailyCents !== null) {
    lines.push(
      `Purchase spend in the last ${args.trailingDays} days, spread per day: ${formatZarFromCents(args.purchaseDailyCents)}.`,
    );
  }
  if (args.sessionDailyCents !== null && args.costPerSession !== null) {
    lines.push(
      `${args.sessionsInWindow} sessions at ${formatZarFromCents(args.costPerSession)} each, spread per day: ${formatZarFromCents(args.sessionDailyCents)}.`,
    );
  }
  if (lines.length === 2) {
    return `We take the average of both daily rates, then scale to week, month and year. ${lines.join(' ')}`;
  }
  return `We use that daily rate and scale to week, month and year. ${lines[0] ?? ''}`;
}

function buildExplanation(args: {
  trailingDays: number;
  purchaseDailyCents: number | null;
  sessionDailyCents: number | null;
  dailyCents: number;
}): string {
  return buildProjectionSummary({
    trailingDays: args.trailingDays,
    purchaseDailyCents: args.purchaseDailyCents,
    sessionDailyCents: args.sessionDailyCents,
    dailyCents: args.dailyCents,
  });
}