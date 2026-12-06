export type Stash = {
  id: string;
  name: string;
  /** grams purchased */
  grams: number;
  /** total price in cents (ZAR) */
  priceCents: number;
  /** cost per gram in cents */
  costPerGramCents: number;
  purchasedAt: string;
  finishedAt: string | null;
};

export type Session = {
  id: string;
  stashId: string;
  at: string;
  note?: string;
};

export type AppData = {
  version: 1;
  stashes: Stash[];
  sessions: Session[];
  activeStashId: string | null;
};

export const DATA_VERSION = 1 as const;