/**
 * Every stash gets its own foil: a pattern, a base metal tone and a palette.
 * Automatically the pattern cycles with purchase order, so neighbouring cards
 * never match, and hue and tone come from the strain's name.
 *
 * You can pick a foil per strain instead, and every bag of that strain wears it.
 */
import type { FoilChoice, FoilPattern, FoilPrefs, FoilTone, Stash } from './types';

export type { FoilPattern, FoilTone } from './types';

export type StrainLook = {
  hue: number;
  pattern: FoilPattern;
  tone: FoilTone;
  /** three bright colours that belong to this strain */
  palette: [string, string, string];
};

export const PATTERNS: FoilPattern[] = ['bands', 'sunburst', 'ripple', 'prism', 'cosmos'];
export const TONES: FoilTone[] = ['silver', 'rose', 'ice', 'champagne'];

export const PATTERN_LABEL: Record<FoilPattern, string> = {
  bands: 'Bands',
  sunburst: 'Sunburst',
  ripple: 'Ripple',
  prism: 'Prism',
  cosmos: 'Cosmos',
};

export const TONE_LABEL: Record<FoilTone, string> = {
  silver: 'Silver',
  rose: 'Rose',
  ice: 'Ice',
  champagne: 'Gold',
};

/** A swatch colour for each base metal. */
export const TONE_SWATCH: Record<FoilTone, string> = {
  silver: '#e6e8ee',
  rose: '#f1dcd6',
  ice: '#ddeef7',
  champagne: '#efe4c9',
};

export function emptyFoilPrefs(): FoilPrefs {
  return { byStrain: {} };
}

/** Bags of the same strain share a key however the name was typed. */
export function strainKey(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, ' ');
}

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s.toLowerCase().trim()) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function normHue(n: number): number {
  return ((Math.round(n) % 360) + 360) % 360;
}

export function buildLook(hue: number, pattern: FoilPattern, tone: FoilTone): StrainLook {
  const h = normHue(hue);
  return {
    hue: h,
    pattern,
    tone,
    palette: [
      `hsl(${h} 92% 64%)`,
      `hsl(${(h + 55) % 360} 92% 62%)`,
      `hsl(${(h + 150) % 360} 88% 62%)`,
    ],
  };
}

/** The automatic look. `order` is the stash's position by purchase date (0 = first ever). */
export function strainLook(name: string, order = 0): StrainLook {
  const h = hash(name);
  return buildLook(
    (h % 360) + order * 137.5,
    PATTERNS[((order % PATTERNS.length) + PATTERNS.length) % PATTERNS.length]!,
    TONES[(h >>> 11) % TONES.length]!,
  );
}

/** Drop fields left on automatic; an empty choice means "no override". */
export function cleanChoice(c: FoilChoice): FoilChoice | undefined {
  const out: FoilChoice = {};
  if (c.pattern) out.pattern = c.pattern;
  if (c.tone) out.tone = c.tone;
  if (c.hue !== undefined) out.hue = c.hue;
  return Object.keys(out).length ? out : undefined;
}

/** Lay a choice over a look; fields the choice leaves out keep the look's value. */
export function applyChoice(look: StrainLook, choice: FoilChoice | undefined): StrainLook {
  if (!choice) return look;
  return buildLook(choice.hue ?? look.hue, choice.pattern ?? look.pattern, choice.tone ?? look.tone);
}

export function resolveLook(
  input: { name: string; order: number },
  prefs: FoilPrefs | undefined,
): StrainLook {
  return applyChoice(strainLook(input.name, input.order), prefs?.byStrain?.[strainKey(input.name)]);
}

/** A stash's look with your foil settings applied. */
export function stashLook(
  stash: Pick<Stash, 'id' | 'name'>,
  stashes: { id: string; purchasedAt: string }[],
  prefs: FoilPrefs | undefined,
): StrainLook {
  return resolveLook(
    { name: stash.name, order: stashOrder(stashes, stash.id) },
    prefs,
  );
}

/** CSS custom properties that paint a card (or the whole app) in a look's colours. */
export function lookVars(look: StrainLook): Record<string, string> {
  return {
    '--card-hue': `${look.hue}deg`,
    '--c1': look.palette[0],
    '--c2': look.palette[1],
    '--c3': look.palette[2],
  };
}

/** A stash's position by purchase date, so its foil stays put as you add more. */
export function stashOrder(stashes: { id: string; purchasedAt: string }[], id: string): number {
  const sorted = [...stashes].sort((a, b) => a.purchasedAt.localeCompare(b.purchasedAt));
  return Math.max(0, sorted.findIndex((s) => s.id === id));
}
