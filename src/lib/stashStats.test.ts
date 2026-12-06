import { describe, expect, it } from 'vitest';
import { finishedStashCostPerSession, stashCostPerSessionCents } from './stashStats';
import type { Session, Stash } from './types';

describe('stashCostPerSessionCents', () => {
  it('returns null for zero sessions', () => {
    const s: Stash = {
      id: '1',
      name: 'X',
      grams: 5,
      priceCents: 5000,
      costPerGramCents: 1000,
      purchasedAt: '2026-01-01T00:00:00.000Z',
      finishedAt: null,
    };
    expect(stashCostPerSessionCents(s, 0)).toBeNull();
  });

  it('divides price by session count', () => {
    const s: Stash = {
      id: '1',
      name: 'X',
      grams: 5,
      priceCents: 5000,
      costPerGramCents: 1000,
      purchasedAt: '2026-01-01T00:00:00.000Z',
      finishedAt: null,
    };
    expect(stashCostPerSessionCents(s, 5)).toBe(1000);
  });
});

describe('finishedStashCostPerSession', () => {
  it('ignores finished stashes with no sessions', () => {
    const stashes: Stash[] = [
      {
        id: 'a',
        name: 'A',
        grams: 1,
        priceCents: 1000,
        costPerGramCents: 1000,
        purchasedAt: '2026-01-01T00:00:00.000Z',
        finishedAt: '2026-02-01T00:00:00.000Z',
      },
    ];
    const sessions: Session[] = [
      { id: 's1', stashId: 'b', at: '2026-01-02T00:00:00.000Z' },
    ];
    expect(finishedStashCostPerSession(stashes, sessions)).toBeNull();
  });
});