import { describe, expect, it } from 'vitest';
import {
  estimateSessionsLeft,
  formatDayNear,
  formatLeftRange,
  formatSince,
  hoursSinceLast,
  lastNights,
  monthPace,
  rankStrains,
  reUpBy,
  sessionsPerWeek,
  sessionValueCents,
  strainHue,
} from './glance';
import { computeSpendProjection } from './projection';
import { seedSampleData } from './seed';
import type { Stash } from './types';

// Mon 7 Dec 2026, 17:35 in Johannesburg
const NOW = new Date('2026-12-07T15:35:00.000Z');
const data = seedSampleData();
const mimosa = data.stashes.find((s) => s.id === 'stash-mimosa')!;

describe('estimateSessionsLeft', () => {
  it('uses sessions-per-gram from finished stashes to bound what is left', () => {
    const left = estimateSessionsLeft(mimosa, data.stashes, data.sessions)!;
    expect(left.used).toBe(17);
    // finished stashes gave 2.2–2.57 sessions per gram → 15.4–18 for 7 g
    expect(left.expectedLow).toBeCloseTo(15.4, 5);
    expect(left.expectedHigh).toBeCloseTo(18, 5);
    expect(left.leftLow).toBe(0);
    expect(left.leftHigh).toBe(1);
    expect(formatLeftRange(left)).toBe('0–1');
  });

  it('returns null until a stash has been finished', () => {
    const open: Stash = { ...mimosa, id: 'solo' };
    expect(estimateSessionsLeft(open, [open], [])).toBeNull();
  });

  it('never reports negative sessions left', () => {
    const extra = Array.from({ length: 10 }, (_, i) => ({
      id: `x${i}`,
      stashId: mimosa.id,
      at: '2026-12-06T19:00:00.000Z',
    }));
    const left = estimateSessionsLeft(mimosa, data.stashes, [...data.sessions, ...extra])!;
    expect(left.leftLow).toBe(0);
    expect(left.leftHigh).toBe(0);
    expect(left.leftMean).toBe(0);
  });
});

describe('time since last', () => {
  it('counts whole hours since the latest past session', () => {
    expect(hoursSinceLast(data.sessions, NOW)).toBe(43);
  });

  it('ignores sessions logged in the future and handles none', () => {
    expect(
      hoursSinceLast([{ id: 'f', stashId: 'a', at: '2026-12-08T10:00:00.000Z' }], NOW),
    ).toBeNull();
    expect(hoursSinceLast([], NOW)).toBeNull();
  });

  it('formats hours, then days', () => {
    expect(formatSince(0)).toBe('now');
    expect(formatSince(43)).toBe('43h');
    expect(formatSince(80)).toBe('3d');
  });
});

describe('lastNights', () => {
  it('flags local nights with a session, oldest first, ending today', () => {
    const nights = lastNights(data.sessions, NOW, 7);
    expect(nights.map((n) => n.lit)).toEqual([false, false, false, false, true, false, false]);
    expect(nights.map((n) => n.label).join('')).toBe('TWTFSSM');
    expect(nights[6]!.isToday).toBe(true);
  });
});

describe('sessionValueCents', () => {
  it('divides finished stashes by sessions smoked', () => {
    const northern = data.stashes.find((s) => s.id === 'stash-northern')!;
    expect(sessionValueCents(northern, data.stashes, data.sessions)).toBe(2500);
  });

  it('prices an open stash against its expected sessions, not just those so far', () => {
    const early = data.sessions.filter((s) => s.stashId !== mimosa.id || s.at < '2026-11-15');
    // 2 sessions in: charged R490 / ~16.7 expected, not R490 / 2
    const v = sessionValueCents(mimosa, data.stashes, early)!;
    expect(v).toBeLessThan(3000);
    expect(v).toBeGreaterThan(2800);
  });
});

describe('monthPace', () => {
  it('compares what you smoked this month with where you usually are by today', () => {
    const pace = monthPace(data.stashes, data.sessions, NOW)!;
    const projection = computeSpendProjection({
      stashes: data.stashes,
      sessions: data.sessions,
      now: NOW,
    });
    expect(projection.ok).toBe(true);
    if (!projection.ok) return;
    expect(pace.sessions).toBe(1);
    expect(pace.smokedCents).toBe(2882);
    expect(pace.dayOfMonth).toBe(7);
    expect(pace.daysInMonth).toBe(31);
    expect(pace.usualByTodayCents).toBe(
      Math.round((projection.periods.monthlyCents * 7) / 31),
    );
    expect(pace.underCents).toBe(pace.usualByTodayCents - pace.smokedCents);
  });
});

describe('reUpBy', () => {
  it('projects the latest run-out day from your 28-day pace', () => {
    const left = estimateSessionsLeft(mimosa, data.stashes, data.sessions)!;
    const by = reUpBy(left, data.sessions, NOW)!;
    expect(formatDayNear(by, NOW)).toBe('Wed');
  });

  it('formats nearby days plainly', () => {
    expect(formatDayNear(NOW, NOW)).toBe('Today');
    expect(formatDayNear(new Date('2026-12-08T10:00:00.000Z'), NOW)).toBe('Tomorrow');
    expect(formatDayNear(new Date('2026-12-21T10:00:00.000Z'), NOW)).toBe('21 Dec');
  });
});

describe('sessionsPerWeek', () => {
  it('buckets sessions into local Monday weeks', () => {
    const weeks = sessionsPerWeek(data.sessions, NOW, 8);
    expect(weeks.map((w) => w.count)).toEqual([5, 7, 0, 3, 7, 6, 1, 0]);
    expect(weeks[7]!.isCurrent).toBe(true);
  });
});

describe('rankStrains', () => {
  it('sorts by cost per session and marks the best finished value', () => {
    const ranked = rankStrains(data.stashes, data.sessions, data.activeStashId);
    expect(ranked.map((r) => r.stash.name)).toEqual([
      'Northern Lights',
      'Green Gelato',
      'Durban Poison',
      'Mimosa',
    ]);
    expect(ranked[0]!.isBestValue).toBe(true);
    expect(ranked.filter((r) => r.isBestValue)).toHaveLength(1);
    expect(ranked[3]!.isActive).toBe(true);
  });

  it('can sort by most recent purchase', () => {
    const ranked = rankStrains(data.stashes, data.sessions, data.activeStashId, 'recent');
    expect(ranked[0]!.stash.name).toBe('Mimosa');
  });
});

describe('strainHue', () => {
  it('is stable and within a circle', () => {
    expect(strainHue('Mimosa')).toBe(strainHue('mimosa'));
    expect(strainHue('Northern Lights')).toBeGreaterThanOrEqual(0);
    expect(strainHue('Northern Lights')).toBeLessThan(360);
  });
});

describe('formatRand', () => {
  it('writes tight en-ZA rand amounts', async () => {
    const { formatRand } = await import('./format');
    expect(formatRand(2882)).toBe('R28,82');
    expect(formatRand(50283, { whole: true })).toBe('R503');
    expect(formatRand(182000, { whole: true }).replace(/\s/g, ' ')).toBe('R1 820');
    expect(formatRand(-8472, { whole: true })).toBe('−R85');
  });
});

describe('strainLook', () => {
  it('is stable per strain and varies across strains', async () => {
    const { strainLook } = await import('./foil');
    expect(strainLook('Mimosa', 3)).toEqual(strainLook(' mimosa ', 3));
    const names = ['Green Gelato', 'Northern Lights', 'Durban Poison', 'Mimosa', 'Wedding Cake'];
    const looks = names.map((n, i) => strainLook(n, i));
    // neighbouring cards never share a pattern
    for (let i = 1; i < looks.length; i++) expect(looks[i]!.pattern).not.toBe(looks[i - 1]!.pattern);
  });
});
