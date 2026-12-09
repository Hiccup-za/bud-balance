import { useState } from 'react';
import { formatDate, formatRand } from '../lib/format';
import { lastPurchase, purchasesOf } from '../lib/purchases';
import { useData } from '../store/DataContext';
import { useToast } from './Toast';
import { Modal } from './Modal';
import { StashForm } from './StashForm';

/**
 * Add a bag. Either a new strain, or a re-up: another bag of a strain you've
 * had, added to its history so its totals and estimates carry on.
 */
export function AddStashSheet({
  onClose,
  reupId,
}: {
  onClose: () => void;
  /** open straight into a re-up of this strain */
  reupId?: string;
}) {
  const { data, addStash, addPurchase } = useData();
  const { showToast } = useToast();
  const [mode, setMode] = useState<'new' | 'reup'>(reupId ? 'reup' : 'new');
  const [pickId, setPickId] = useState<string | null>(reupId ?? null);

  const current = data.activeStashId
    ? data.stashes.find((s) => s.id === data.activeStashId && !s.finishedAt)
    : undefined;
  // on the go first, then most recently bought
  const strains = [...data.stashes].sort((a, b) => {
    if (a.id === current?.id) return -1;
    if (b.id === current?.id) return 1;
    return lastPurchase(b).at.localeCompare(lastPurchase(a).at);
  });
  const picked = strains.find((s) => s.id === (pickId ?? strains[0]?.id)) ?? null;
  const canReup = strains.length > 0;

  return (
    <Modal title={mode === 'reup' ? 'Re-up' : 'New stash'} onClose={onClose} testId="add-stash-sheet">
      <div className="stack">
        {canReup ? (
          <div className="seg seg-fill" role="group" aria-label="What did you buy">
            <button type="button" className="px" aria-pressed={mode === 'new'} onClick={() => setMode('new')}>
              New strain
            </button>
            <button
              type="button"
              className="px"
              aria-pressed={mode === 'reup'}
              onClick={() => setMode('reup')}
              data-testid="mode-reup"
            >
              Re-up a strain
            </button>
          </div>
        ) : null}

        {mode === 'new' || !picked ? (
          <StashForm
            key="new"
            submitLabel="Save"
            finishPreviousName={current?.name}
            existing={strains}
            onReupInstead={(id) => {
              setPickId(id);
              setMode('reup');
            }}
            onCancel={onClose}
            onSubmit={async ({ finishPrevious, ...values }) => {
              const err = await addStash({ ...values, finishPreviousActive: finishPrevious });
              if (!err) {
                onClose();
                showToast({ message: `${values.name.trim()} is on the go.` });
              }
              return err;
            }}
          />
        ) : (
          <>
            <label className="field">
              <span>Strain</span>
              <select
                value={picked.id}
                onChange={(e) => setPickId(e.target.value)}
                data-testid="reup-strain"
              >
                {strains.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.id === current?.id ? ' (on the go)' : s.finishedAt ? ' (finished)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted" style={{ fontSize: 14 }} data-testid="reup-summary">
              {summary(picked)}
            </p>
            <StashForm
              key={`reup-${picked.id}`}
              identity={false}
              submitLabel={`Add to ${picked.name}`}
              finishPreviousName={current && current.id !== picked.id ? current.name : undefined}
              onCancel={onClose}
              onSubmit={async ({ finishPrevious, purchasedAt, ...values }) => {
                const err = await addPurchase(picked.id, {
                  ...values,
                  at: purchasedAt,
                  finishPreviousActive: finishPrevious,
                });
                if (!err) {
                  onClose();
                  showToast({ message: `Re-upped ${picked.name}.` });
                }
                return err;
              }}
            />
          </>
        )}
      </div>
    </Modal>
  );
}

function summary(stash: Parameters<typeof purchasesOf>[0]): string {
  const bags = purchasesOf(stash).length;
  const last = lastPurchase(stash);
  const spent = stash.priceCents === 0 ? 'free so far' : `${formatRand(stash.priceCents, { whole: true })} so far`;
  return `${bags} ${bags === 1 ? 'bag' : 'bags'} · ${stash.grams} g · ${spent} · last bought ${formatDate(last.at)}`;
}
