import type { AppData } from './types';

/** Realistic sample data for demos and screenshots (a few months). */
export function seedSampleData(): AppData {
  const stashes: AppData['stashes'] = [
    {
      id: 'stash-green-gelato',
      name: 'Green Gelato',
      grams: 7,
      priceCents: 45500,
      costPerGramCents: 6500,
      purchasedAt: '2026-08-12T09:00:00.000Z',
      finishedAt: '2026-09-02T18:00:00.000Z',
    },
    {
      id: 'stash-northern',
      name: 'Northern Lights',
      grams: 10,
      priceCents: 55000,
      costPerGramCents: 5500,
      purchasedAt: '2026-09-10T11:30:00.000Z',
      finishedAt: '2026-10-08T20:00:00.000Z',
    },
    {
      id: 'stash-durban',
      name: 'Durban Poison',
      grams: 5,
      priceCents: 32500,
      costPerGramCents: 6500,
      purchasedAt: '2026-10-20T08:15:00.000Z',
      finishedAt: '2026-11-04T19:45:00.000Z',
    },
    {
      id: 'stash-mimosa',
      name: 'Mimosa',
      grams: 7,
      priceCents: 49000,
      costPerGramCents: 7000,
      purchasedAt: '2026-11-12T10:00:00.000Z',
      finishedAt: null,
    },
    {
      id: 'stash-skunk',
      name: 'Skunk #1',
      grams: 3.5,
      priceCents: 24500,
      costPerGramCents: 7000,
      purchasedAt: '2026-12-01T09:30:00.000Z',
      finishedAt: null,
    },
  ];

  const sessions: AppData['sessions'] = [];

  const pushSessions = (stashId: string, start: string, count: number, stepDays: number) => {
    let t = new Date(start).getTime();
    for (let i = 0; i < count; i++) {
      sessions.push({
        id: `${stashId}-s${i}`,
        stashId,
        at: new Date(t).toISOString(),
        note: i === 0 ? 'Evening' : undefined,
      });
      t += stepDays * 86_400_000;
    }
  };

  pushSessions('stash-green-gelato', '2026-08-13T19:00:00.000Z', 18, 1);
  pushSessions('stash-northern', '2026-09-11T20:00:00.000Z', 22, 1);
  pushSessions('stash-durban', '2026-10-21T18:30:00.000Z', 12, 1);
  pushSessions('stash-mimosa', '2026-11-13T19:00:00.000Z', 16, 1);

  sessions.push({
    id: 'stash-mimosa-s16',
    stashId: 'stash-mimosa',
    at: '2026-12-05T20:30:00.000Z',
  });

  return {
    version: 1,
    stashes,
    sessions,
    activeStashId: 'stash-mimosa',
  };
}

export const SEED_STORAGE_KEY = 'bud-balance-seed-screenshots';