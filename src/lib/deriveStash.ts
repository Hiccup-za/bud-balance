export type StashFieldInput = {
  grams: number | null;
  priceRand: number | null;
  costPerGramRand: number | null;
};

export type DerivedStash = {
  grams: number;
  priceRand: number;
  costPerGramRand: number;
};

export type DeriveResult =
  | { ok: true; value: DerivedStash }
  | { ok: false; error: string };

const EPS = 1e-9;

function isProvided(n: number | null): n is number {
  return n !== null && Number.isFinite(n) && n > 0;
}

/** Grams are in but no price at all: the bag may have been free. */
export function isMissingPrice(input: StashFieldInput): boolean {
  return (
    isProvided(input.grams) && !isProvided(input.priceRand) && !isProvided(input.costPerGramRand)
  );
}

/**
 * Derive the third stash field when any two of grams, price (R), and cost/g (R) are provided.
 * With `free`, grams alone are enough and the price is zero.
 */
export function deriveStashFields(
  input: StashFieldInput,
  opts: { free?: boolean } = {},
): DeriveResult {
  const { grams, priceRand, costPerGramRand } = input;
  if (opts.free && isMissingPrice(input)) {
    return { ok: true, value: { grams: grams!, priceRand: 0, costPerGramRand: 0 } };
  }
  const provided = [
    isProvided(grams),
    isProvided(priceRand),
    isProvided(costPerGramRand),
  ].filter(Boolean).length;

  if (provided < 2) {
    return {
      ok: false,
      error: 'Enter any two of amount, price and cost per gram.',
    };
  }
  if (provided === 3) {
    const expected = grams! * costPerGramRand!;
    if (Math.abs(expected - priceRand!) > 0.02) {
      return {
        ok: false,
        error: 'Amount, price and cost per gram do not match.',
      };
    }
    return {
      ok: true,
      value: { grams: grams!, priceRand: priceRand!, costPerGramRand: costPerGramRand! },
    };
  }

  if (isProvided(grams) && isProvided(priceRand)) {
    const cpg = priceRand / grams;
    if (cpg <= EPS) {
      return { ok: false, error: 'Cost per gram must be positive.' };
    }
    return {
      ok: true,
      value: { grams, priceRand, costPerGramRand: roundMoney(cpg) },
    };
  }

  if (isProvided(grams) && isProvided(costPerGramRand)) {
    const price = grams * costPerGramRand;
    return {
      ok: true,
      value: { grams, priceRand: roundMoney(price), costPerGramRand },
    };
  }

  if (isProvided(priceRand) && isProvided(costPerGramRand)) {
    const g = priceRand / costPerGramRand;
    if (g <= EPS) {
      return { ok: false, error: 'Amount must be positive.' };
    }
    return {
      ok: true,
      value: { grams: roundGrams(g), priceRand, costPerGramRand },
    };
  }

  return { ok: false, error: 'Enter any two of amount, price and cost per gram.' };
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundGrams(n: number): number {
  return Math.round(n * 100) / 100;
}

export function randToCents(rand: number): number {
  return Math.round(rand * 100);
}

export function centsToRand(cents: number): number {
  return cents / 100;
}