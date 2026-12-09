import { useState, type FormEvent } from 'react';
import { deriveStashFields, isMissingPrice } from '../lib/deriveStash';
import { strainKey } from '../lib/foil';
import { formatZar } from '../lib/format';

export type StashFormValues = {
  name: string;
  grams: string;
  priceRand: string;
  costPerGramRand: string;
  purchasedAt: string;
};

export type StashFormSubmit = {
  name: string;
  grams: number | null;
  priceRand: number | null;
  costPerGramRand: number | null;
  purchasedAt: string;
  finishPrevious: boolean;
  free: boolean;
};

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function StashForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  finishPreviousName,
  identity = true,
  amounts = true,
  existing,
  onReupInstead,
}: {
  initial?: Partial<StashFormValues>;
  submitLabel: string;
  onSubmit: (values: StashFormSubmit) => Promise<string | null>;
  onCancel: () => void;
  /** When another stash is on the go, offer to finish it on save. */
  finishPreviousName?: string;
  /** Show the strain name (off for a re-up, where the strain is already picked). */
  identity?: boolean;
  /** Show grams, price and date (off when editing a strain with several bags). */
  amounts?: boolean;
  /** Strains you've had, so typing one of their names offers a re-up instead. */
  existing?: { id: string; name: string }[];
  onReupInstead?: (id: string) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [grams, setGrams] = useState(initial?.grams ?? '');
  const [priceRand, setPriceRand] = useState(initial?.priceRand ?? '');
  const [costPerGramRand, setCostPerGramRand] = useState(initial?.costPerGramRand ?? '');
  const [purchasedAt, setPurchasedAt] = useState(() =>
    toLocalInput(initial?.purchasedAt ?? new Date().toISOString()),
  );
  const [finishPrevious, setFinishPrevious] = useState(true);
  // editing a free bag starts confirmed; a new one has to be confirmed every time
  const [free, setFree] = useState(initial?.priceRand === '0');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fields = {
    grams: parseOptional(grams),
    priceRand: parseOptional(priceRand),
    costPerGramRand: parseOptional(costPerGramRand),
  };
  const missingPrice = amounts && isMissingPrice(fields);
  const preview = deriveStashFields(fields, { free: missingPrice && free });
  const match =
    identity && existing && name.trim()
      ? existing.find((s) => strainKey(s.name) === strainKey(name))
      : undefined;
  const blocked = (identity && !name.trim()) || (missingPrice && !free);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (blocked) return;
    setError(null);
    setBusy(true);
    const err = await onSubmit({
      name,
      ...fields,
      purchasedAt: new Date(purchasedAt).toISOString(),
      finishPrevious: Boolean(finishPreviousName) && finishPrevious,
      free: missingPrice && free,
    });
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      {identity ? (
        <>
          <label className="field">
            <span>Strain</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="off"
              placeholder="e.g. Durban Poison"
              data-testid="stash-name"
            />
          </label>
          {match && onReupInstead ? (
            <div className="hint-row" data-testid="reup-hint">
              <span>You’ve had {match.name} before.</span>
              <button type="button" className="btn btn-sm" onClick={() => onReupInstead(match.id)}>
                Add to its history
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {amounts ? (
        <>
          <div className="trio">
            <label className="field">
              <span>Grams</span>
              <input
                inputMode="decimal"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                placeholder="7"
                data-testid="stash-grams"
              />
            </label>
            <label className="field">
              <span>Price R</span>
              <input
                inputMode="decimal"
                value={priceRand}
                onChange={(e) => setPriceRand(e.target.value)}
                placeholder="490"
                data-testid="stash-price"
              />
            </label>
            <label className="field">
              <span>R / gram</span>
              <input
                inputMode="decimal"
                value={costPerGramRand}
                onChange={(e) => setCostPerGramRand(e.target.value)}
                placeholder="70"
                data-testid="stash-cpg"
              />
            </label>
          </div>
          {missingPrice ? (
            <>
              <p className={`derived${free ? '' : ' warn'}`} data-testid="stash-derived-cpg">
                {free ? `${fields.grams} g, free` : 'No price entered. Was this one free?'}
              </p>
              <label className="toggle">
                <span>Yes, it was free</span>
                <input
                  type="checkbox"
                  checked={free}
                  onChange={(e) => setFree(e.target.checked)}
                  data-testid="free-toggle"
                />
              </label>
            </>
          ) : preview.ok ? (
            <p className="derived" data-testid="stash-derived-cpg">
              {formatZar(preview.value.costPerGramRand)} a gram · {preview.value.grams} g for{' '}
              {formatZar(preview.value.priceRand)}
            </p>
          ) : (
            <p className="derived muted">Fill in any two, the third works itself out.</p>
          )}

          <label className="field">
            <span>Bought</span>
            <input
              type="datetime-local"
              value={purchasedAt}
              onChange={(e) => setPurchasedAt(e.target.value)}
              data-testid="stash-purchased"
            />
          </label>
        </>
      ) : null}

      {finishPreviousName ? (
        <label className="toggle">
          <span>Finish {finishPreviousName} and start this one</span>
          <input
            type="checkbox"
            checked={finishPrevious}
            onChange={(e) => setFinishPrevious(e.target.checked)}
            data-testid="finish-previous-toggle"
          />
        </label>
      ) : null}

      {error ? <p className="form-error">{error}</p> : null}
      <div className="dock-row">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-foil" disabled={busy || blocked}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

function parseOptional(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
