export type FoilPattern = 'bands' | 'sunburst' | 'ripple' | 'prism' | 'cosmos';
export type FoilTone = 'silver' | 'rose' | 'ice' | 'champagne';

/** One bag bought. A stash re-upped with the same strain holds several. */
export type Purchase = {
  id: string;
  grams: number;
  /** price in cents (ZAR); 0 means it was free */
  priceCents: number;
  at: string;
};

export type Stash = {
  id: string;
  name: string;
  /** grams purchased, across every purchase */
  grams: number;
  /** total price in cents (ZAR), across every purchase */
  priceCents: number;
  /** cost per gram in cents */
  costPerGramCents: number;
  /** first purchase */
  purchasedAt: string;
  finishedAt: string | null;
  /** Every bag of this strain, oldest first. Absent on stashes from before re-ups. */
  purchases?: Purchase[];
};

export type Session = {
  id: string;
  stashId: string;
  at: string;
  note?: string;
};

/** A foil choice; anything left out falls back to the automatic look. */
export type FoilChoice = {
  pattern?: FoilPattern;
  tone?: FoilTone;
  hue?: number;
};

export type FoilPrefs = {
  /** keyed by strainKey(name): the same foil on every bag of that strain */
  byStrain: Record<string, FoilChoice>;
};

export type AppData = {
  version: 1;
  stashes: Stash[];
  sessions: Session[];
  activeStashId: string | null;
  foil?: FoilPrefs;
};

export const DATA_VERSION = 1 as const;
