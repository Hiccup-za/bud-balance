import type { Session, Stash } from './types';
import { daysBetweenZoned } from './timezone';

export function sessionsForStash(sessions: Session[], stashId: string): Session[] {
  return sessions
    .filter((s) => s.stashId === stashId)
    .sort((a, b) => a.at.localeCompare(b.at));
}

export function stashCostPerSessionCents(stash: Stash, sessionCount: number): number | null {
  if (sessionCount <= 0) return null;
  return Math.round(stash.priceCents / sessionCount);
}

export function stashDaysLasted(
  stash: Stash,
  sessions: Session[],
  now: Date = new Date(),
): number | null {
  const list = sessionsForStash(sessions, stash.id);
  if (list.length === 0) return null;
  const start = new Date(stash.purchasedAt);
  const end = stash.finishedAt
    ? new Date(stash.finishedAt)
    : new Date(list[list.length - 1]!.at);
  const days = daysBetweenZoned(start, end > now ? now : end);
  return Math.max(1, days || 1);
}

export function finishedStashCostPerSession(
  stashes: Stash[],
  sessions: Session[],
): number | null {
  const finished = stashes.filter((s) => s.finishedAt !== null);
  if (finished.length === 0) return null;

  let totalCents = 0;
  let totalSessions = 0;
  for (const stash of finished) {
    const count = sessionsForStash(sessions, stash.id).length;
    if (count > 0) {
      totalCents += stash.priceCents;
      totalSessions += count;
    }
  }
  if (totalSessions === 0) return null;
  return Math.round(totalCents / totalSessions);
}

export function isStashActive(stash: Stash, activeStashId: string | null): boolean {
  return activeStashId === stash.id && stash.finishedAt === null;
}