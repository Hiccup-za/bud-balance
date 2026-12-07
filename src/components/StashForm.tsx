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

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(local: string): string {
  return new Date(local).toISOString();
}

export function StashForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<StashFormValues>;
  submitLabel: string;
  onSubmit: (values: {
    name: string;
    grams: number | null;
    priceRand: number | null;
    costPerGramRand: number | null;
    purchasedAt: string;
  }) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [grams, setGrams] = useState(initial?.grams ?? '');
  const [priceRand, setPriceRand] = useState(initial?.priceRand ?? '');
  const [costPerGramRand, setCostPerGramRand] = useState(initial?.costPerGramRand ?? '');
  const [purchasedAt, setPurchasedAt] = useState(() =>
    initial?.purchasedAt
      ? toLocalInput(initial.purchasedAt)
      : toLocalInput(new Date().toISOString()),
  );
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
      purchasedAt: fromLocalInput(purchasedAt),
    });
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span>Name / strain</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoComplete="off"
          data-testid="stash-name"
        />
      </label>
      <label className="field">
        <span>Amount (g)</span>
        <input
          inputMode="decimal"
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
          placeholder="Optional if price + cost/g"
          data-testid="stash-grams"
        />
      </label>
      <label className="field">
        <span>Price</span>
        <div className="input-zar">
          <span className="input-zar__prefix">R</span>
          <input
            inputMode="decimal"
            value={priceRand}
            onChange={(e) => setPriceRand(e.target.value)}
            placeholder="Optional if two others set"
            data-testid="stash-price"
          />
        </div>
      </label>
      <label className="field">
        <span>Cost per gram</span>
        <div className="input-zar">
          <span className="input-zar__prefix">R</span>
          <input
            inputMode="decimal"
            value={costPerGramRand}
            onChange={(e) => setCostPerGramRand(e.target.value)}
            placeholder="Optional if two others set"
            data-testid="stash-cpg"
          />
        </div>
      </label>
      {preview.ok ? (
        <p className="hint" data-testid="stash-derived-cpg">
          Cost per gram: {formatZar(preview.value.costPerGramRand)}
        </p>
      ) : (
        <p className="hint-muted">{preview.error}</p>
      )}
      <label className="field">
        <span>Purchased</span>
        <input
          type="datetime-local"
          value={purchasedAt}
          onChange={(e) => setPurchasedAt(e.target.value)}
          data-testid="stash-purchased"
        />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <div className="form-actions">
        <button type="button" className="btn secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={busy || !name.trim()}>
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