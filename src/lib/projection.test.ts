import { describe, expect, it } from 'vitest';
import { computeSpendProjection } from './projection';
import type { Session, Stash } from './types';

function stash(partial: Partial<Stash> & Pick<Stash, 'id'>): Stash {
  return {
    name: 'Test',
    grams: 10,
    priceCents: 10000,
    costPerGramCents: 1000,
    purchasedAt: '2026-01-01T10:00:00.000Z',
    finishedAt: null,
    ...partial,
  };
}

describe('computeSpendProjection', () => {
  const now = new Date('2026-12-06T12:00:00.000Z');

  it('returns not ok with no stashes', () => {
    expect(computeSpendProjection({ stashes: [], sessions: [], now }).ok).toBe(false);
  });

  it('returns not ok with one brand-new purchase and no sessions', () => {
    const stashes = [
      stash({
        id: 'a',
        purchasedAt: '2026-12-06T08:00:00.000Z',
        priceCents: 50000,
      }),
    ];
    const r = computeSpendProjection({ stashes, sessions: [], now });
    expect(r.ok).toBe(false);
  });

  it('projects from purchase trail when spend exists in window', () => {
    const stashes = [
      stash({
        id: 'a',
        purchasedAt: '2026-11-20T10:00:00.000Z',
        priceCents: 28000,
      }),
    ];
    const sessions: Session[] = Array.from({ length: 14 }, (_, i) => ({
      id: `s${i}`,
      stashId: 'a',
      at: new Date(now.getTime() - i * 86_400_000).toISOString(),
    }));
    const r = computeSpendProjection({ stashes, sessions, now, trailingDays: 28 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.purchaseDailyCents).toBe(1000);
      expect(r.dailyCents).toBeGreaterThan(0);
      expect(r.periods.weeklyCents).toBe(r.dailyCents * 7);
    }
  });

  it('includes session trail from finished stashes', () => {
    const stashes = [
      stash({
        id: 'done',
        purchasedAt: '2026-10-01T10:00:00.000Z',
        finishedAt: '2026-11-01T10:00:00.000Z',
        priceCents: 10000,
      }),
    ];
    const sessions: Session[] = Array.from({ length: 10 }, (_, i) => ({
      id: `s${i}`,
      stashId: 'done',
      at: new Date(now.getTime() - i * 2 * 86_400_000).toISOString(),
    }));
    const r = computeSpendProjection({ stashes, sessions, now });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.sessionDailyCents).not.toBeNull();
      expect(r.explanation).toContain('session');
    }
  });

  it('handles finished stash with zero sessions without division errors', () => {
    const stashes = [
      stash({
        id: 'empty',
        purchasedAt: '2026-11-01T10:00:00.000Z',
        finishedAt: '2026-11-02T10:00:00.000Z',
        priceCents: 5000,
      }),
      stash({
        id: 'buy',
        purchasedAt: '2026-11-15T10:00:00.000Z',
        priceCents: 28000,
      }),
    ];
    const r = computeSpendProjection({ stashes, sessions: [], now });
    expect(r.ok).toBe(true);
  });
});