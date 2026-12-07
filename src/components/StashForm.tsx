import { useState, type FormEvent } from 'react';
import { deriveStashFields } from '../lib/deriveStash';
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
}: {
  initial?: Partial<StashFormValues>;
  submitLabel: string;
  onSubmit: (values: StashFormSubmit) => Promise<string | null>;
  onCancel: () => void;
  /** When another stash is on the go, offer to finish it on save. */
  finishPreviousName?: string;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [grams, setGrams] = useState(initial?.grams ?? '');
  const [priceRand, setPriceRand] = useState(initial?.priceRand ?? '');
  const [costPerGramRand, setCostPerGramRand] = useState(initial?.costPerGramRand ?? '');
  const [purchasedAt, setPurchasedAt] = useState(() =>
    toLocalInput(initial?.purchasedAt ?? new Date().toISOString()),
  );
  const [finishPrevious, setFinishPrevious] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const preview = deriveStashFields({
    grams: parseOptional(grams),
    priceRand: parseOptional(priceRand),
    costPerGramRand: parseOptional(costPerGramRand),
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const err = await onSubmit({
      name,
      grams: parseOptional(grams),
      priceRand: parseOptional(priceRand),
      costPerGramRand: parseOptional(costPerGramRand),
      purchasedAt: new Date(purchasedAt).toISOString(),
      finishPrevious: Boolean(finishPreviousName) && finishPrevious,
    });
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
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
      {preview.ok ? (
        <p className="derived" data-testid="stash-derived-cpg">
          {formatZar(preview.value.costPerGramRand)} a gram · {preview.value.grams} g for{' '}
          {formatZar(preview.value.priceRand)}
        </p>
      ) : (
        <p className="derived muted">Fill in any two — the third works itself out.</p>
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
        <button type="submit" className="btn btn-foil" disabled={busy || !name.trim()}>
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
