import type { Purchase, Stash } from './types';

/** Every bag in a stash, oldest first. Older stashes count as one purchase. */
export function purchasesOf(stash: Stash): Purchase[] {
  if (stash.purchases && stash.purchases.length > 0) {
    return [...stash.purchases].sort((a, b) => a.at.localeCompare(b.at));
  }
  return [{ id: stash.id, grams: stash.grams, priceCents: stash.priceCents, at: stash.purchasedAt }];
}

export function lastPurchase(stash: Stash): Purchase {
  const list = purchasesOf(stash);
  return list[list.length - 1]!;
}

/** The stash with its purchases replaced and its totals worked out again. */
export function withPurchases(stash: Stash, purchases: Purchase[]): Stash {
  const sorted = [...purchases].sort((a, b) => a.at.localeCompare(b.at));
  const grams = Math.round(sorted.reduce((sum, p) => sum + p.grams, 0) * 100) / 100;
  const priceCents = sorted.reduce((sum, p) => sum + p.priceCents, 0);
  return {
    ...stash,
    grams,
    priceCents,
    costPerGramCents: grams > 0 ? Math.round(priceCents / grams) : 0,
    purchasedAt: sorted[0]?.at ?? stash.purchasedAt,
    purchases: sorted,
  };
}
