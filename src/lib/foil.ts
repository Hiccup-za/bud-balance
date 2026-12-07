/**
 * Every stash gets its own foil: a pattern, a base metal tone and a palette.
 * The pattern cycles with purchase order, so neighbouring cards never match;
 * hue and tone come from the strain's name.
 */
export type FoilPattern = 'bands' | 'sunburst' | 'ripple' | 'prism' | 'cosmos';
export type FoilTone = 'silver' | 'rose' | 'ice' | 'champagne';

export type StrainLook = {
  hue: number;
  pattern: FoilPattern;
  tone: FoilTone;
  /** three bright colours that belong to this strain */
  palette: [string, string, string];
};

const PATTERNS: FoilPattern[] = ['bands', 'sunburst', 'ripple', 'prism', 'cosmos'];
const TONES: FoilTone[] = ['silver', 'rose', 'ice', 'champagne'];

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s.toLowerCase().trim()) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** `order` is the stash's position by purchase date (0 = first ever). */
export function strainLook(name: string, order = 0): StrainLook {
  const h = hash(name);
  const hue = Math.round((h % 360) + order * 137.5) % 360;
  return {
    hue,
    pattern: PATTERNS[((order % PATTERNS.length) + PATTERNS.length) % PATTERNS.length]!,
    tone: TONES[(h >>> 11) % TONES.length]!,
    palette: [
      `hsl(${hue} 92% 64%)`,
      `hsl(${(hue + 55) % 360} 92% 62%)`,
      `hsl(${(hue + 150) % 360} 88% 62%)`,
    ],
  };
}

/** CSS custom properties that paint a card (or the whole app) in a strain's colours. */
export function strainVars(name: string, order = 0): Record<string, string> {
  const look = strainLook(name, order);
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
