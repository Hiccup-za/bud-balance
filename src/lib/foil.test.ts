import { describe, expect, it } from 'vitest';
import { cleanChoice, resolveLook, strainKey, strainLook } from './foil';
import type { FoilPrefs } from './types';

describe('resolveLook', () => {
  it('is automatic with no settings', () => {
    expect(resolveLook({ name: 'Mimosa', order: 2 }, undefined)).toEqual(strainLook('Mimosa', 2));
  });

  it('gives every bag of a strain with its own foil the same look', () => {
    const prefs: FoilPrefs = {
      byStrain: { [strainKey('  Durban  Poison ')]: { pattern: 'ripple', tone: 'ice', hue: 200 } },
    };
    const a = resolveLook({ name: 'Durban Poison', order: 0 }, prefs);
    const b = resolveLook({ name: 'durban poison', order: 5 }, prefs);
    expect(a).toEqual(b);
    expect(a.pattern).toBe('ripple');
    expect(a.hue).toBe(200);
  });

  it('drops automatic fields from a choice', () => {
    expect(cleanChoice({})).toBeUndefined();
    expect(cleanChoice({ hue: 0 })).toEqual({ hue: 0 });
  });
});
