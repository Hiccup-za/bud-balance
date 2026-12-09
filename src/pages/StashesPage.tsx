import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { AddStashSheet } from '../components/AddStashSheet';
import { HoloLayers } from '../components/Holo';
import { useHolo } from '../hooks/useHolo';
import { Modal } from '../components/Modal';
import { StashForm } from '../components/StashForm';
import { useToast } from '../components/Toast';
import { centsToRand } from '../lib/deriveStash';
import { formatDate, formatDateTime, formatRand } from '../lib/format';
import { StrainFoilPicker } from '../components/FoilPicker';
import { lookVars, stashLook, stashOrder } from '../lib/foil';
import { purchasesOf } from '../lib/purchases';
import { estimateSessionsLeft, formatLeftRange, rankStrains, type StrainRank } from '../lib/glance';
import { sessionsForStash } from '../lib/stashStats';
import type { Session, Stash } from '../lib/types';
import { useData } from '../store/DataContext';

export function StashesPage() {
  const { data } = useData();
  const [sort, setSort] = useState<'value' | 'recent'>('value');
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const ranked = useMemo(
    () => rankStrains(data.stashes, data.sessions, data.activeStashId, sort),
    [data, sort],
  );
  const order = useMemo(() => {
    const byDate = [...data.stashes].sort((a, b) => a.purchasedAt.localeCompare(b.purchasedAt));
    return new Map(byDate.map((s, i) => [s.id, i + 1]));
  }, [data.stashes]);
  const current = ranked.filter((r) => r.stash.finishedAt === null);
  // finished strains are tucked away in the archive, newest finish first
  const archived = ranked
    .filter((r) => r.stash.finishedAt !== null)
    .sort((a, b) =>
      sort === 'recent' ? b.stash.finishedAt!.localeCompare(a.stash.finishedAt!) : 0,
    );
  const best = ranked.find((r) => r.isBestValue);
  const open = openId ? data.stashes.find((s) => s.id === openId) ?? null : null;

  return (
    <div className="stack" data-testid="page-stashes">
      <div className="page-head">
        <div>
          <h1 className="display chrome page-title">Strains</h1>
          <p className="muted" style={{ marginTop: 8 }}>
            {best
              ? `${best.stash.name} gave you the most sessions per rand.`
              : 'Every bag you buy becomes a card.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div className="seg" role="group" aria-label="Sort strains">
            <button type="button" className="px" aria-pressed={sort === 'value'} onClick={() => setSort('value')}>
              Value
            </button>
            <button type="button" className="px" aria-pressed={sort === 'recent'} onClick={() => setSort('recent')}>
              Recent
            </button>
          </div>
          <button type="button" className="btn btn-foil btn-sm" onClick={() => setAdding(true)} data-testid="add-stash-btn">
            + Add
          </button>
        </div>
      </div>

      <ul className="cards" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {current.map((r, i) => (
          <li key={r.stash.id}>
            <StrainCard rank={r} index={i} no={order.get(r.stash.id) ?? 0} onOpen={() => setOpenId(r.stash.id)} />
          </li>
        ))}
        <li>
          <button type="button" className="add-card" onClick={() => setAdding(true)}>
            <span className="foil" style={{ width: 34, height: 34, borderRadius: 17, display: 'grid', placeItems: 'center', color: 'var(--ink)' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span style={{ fontWeight: 600 }}>Add a stash</span>
          </button>
        </li>
      </ul>

      {archived.length > 0 ? (
        <section className="archive" aria-label="Archive">
          <button
            type="button"
            className="archive-toggle"
            aria-expanded={archiveOpen}
            aria-controls="strain-archive"
            onClick={() => setArchiveOpen((v) => !v)}
            data-testid="archive-toggle"
          >
            <span className="px">Archive</span>
            <span className="muted" style={{ fontSize: 14 }}>
              {archived.length} finished
            </span>
            <span style={{ flex: 1 }} />
            <svg
              className="chev"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          {archiveOpen ? (
            <ul id="strain-archive" className="cards" style={{ listStyle: 'none', margin: 0, padding: 0 }} data-testid="strain-archive">
              {archived.map((r, i) => (
                <li key={r.stash.id}>
                  <StrainCard rank={r} index={i} no={order.get(r.stash.id) ?? 0} onOpen={() => setOpenId(r.stash.id)} />
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {adding ? <AddStashSheet onClose={() => setAdding(false)} /> : null}
      {open ? <StrainSheet stash={open} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}

function StrainCard({ rank, no, index, onOpen }: { rank: StrainRank; no: number; index: number; onOpen: () => void }) {
  const { stash } = rank;
  const ref = useRef<HTMLButtonElement>(null);
  useHolo(ref, 12);
  const { data } = useData();
  const look = stashLook(stash, data.stashes, data.foil);
  const bags = purchasesOf(stash).length;
  const left = rank.isActive ? estimateSessionsLeft(stash, data.stashes, data.sessions) : null;
  const finished = stash.finishedAt !== null;
  return (
    <button
      ref={ref}
      type="button"
      className={`strain-card holo tilt rise${finished ? ' finished' : ''}`}
      data-pattern={look.pattern}
      data-tone={look.tone}
      style={{ ...(lookVars(look) as CSSProperties), ['--d' as string]: index + 1 }}
      onClick={onOpen}
      data-testid="stash-row"
    >
      <HoloLayers />
      <span style={{ display: 'flex', justifyContent: 'space-between', gap: 6, width: '100%' }}>
        <span className="px">No.{String(no).padStart(2, '0')}</span>
        {rank.isActive ? (
          <span className="px badge" style={{ color: 'var(--amber)' }}>Smoking</span>
        ) : rank.isBestValue ? (
          <span className="px badge" style={{ color: 'var(--mint)' }}>Best value</span>
        ) : finished ? (
          <span className="px">{formatDate(stash.finishedAt!).replace(/ \d{4}$/, '')}</span>
        ) : (
          <span className="px">On hold</span>
        )}
      </span>
      <span className="display nm emboss">{stash.name}</span>
      <span style={{ flex: 1, minHeight: 16 }} />
      <span className="display" style={{ fontSize: 24 }}>
        {rank.valueCents !== null ? formatRand(rank.valueCents) : '—'}
      </span>
      <span style={{ fontSize: 12, fontWeight: 700 }}>a session</span>
      <span className="ln" style={{ width: '100%' }}>
        <span>{rank.sessions} sessions</span>
        <span>{left ? `${formatLeftRange(left)} left` : rank.days ? `${rank.days} days` : 'new'}</span>
      </span>
      <span className="ln" style={{ width: '100%' }}>
        <span>
          {stash.grams} g{bags > 1 ? ` · ${bags} bags` : ''}
        </span>
        <span>
          {stash.priceCents === 0
            ? 'Free'
            : `${formatRand(stash.costPerGramCents, { whole: stash.costPerGramCents % 100 === 0 })}/g`}
        </span>
      </span>
    </button>
  );
}

function StrainSheet({ stash, onClose }: { stash: Stash; onClose: () => void }) {
  const {
    data,
    updateStash,
    deleteStash,
    deleteSession,
    updateSession,
    finishStash,
    setActiveStash,
    removePurchase,
  } = useData();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [reupping, setReupping] = useState(false);
  const [editSession, setEditSession] = useState<Session | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const sessions = sessionsForStash(data.sessions, stash.id).slice().reverse();
  const rank = rankStrains(data.stashes, data.sessions, data.activeStashId).find((r) => r.stash.id === stash.id);
  const isActive = data.activeStashId === stash.id && stash.finishedAt === null;
  const visible = showAll ? sessions : sessions.slice(0, 8);
  const purchases = purchasesOf(stash);

  if (reupping) {
    return <AddStashSheet reupId={stash.id} onClose={() => setReupping(false)} />;
  }

  if (editing) {
    return (
      <Modal title={`Edit ${stash.name}`} onClose={() => setEditing(false)}>
        <StashForm
          submitLabel="Update"
          amounts={purchases.length === 1}
          initial={{
            name: stash.name,
            grams: String(stash.grams),
            priceRand: String(centsToRand(stash.priceCents)),
            costPerGramRand: stash.priceCents === 0 ? '' : String(centsToRand(stash.costPerGramCents)),
            purchasedAt: stash.purchasedAt,
          }}
          onCancel={() => setEditing(false)}
          onSubmit={async ({ finishPrevious: _ignored, ...v }) => {
            void _ignored;
            const err = await updateStash(stash.id, v);
            if (!err) setEditing(false);
            return err;
          }}
        />
      </Modal>
    );
  }

  if (editSession) {
    return <EditSessionSheet session={editSession} onClose={() => setEditSession(null)} onSave={async (patch) => {
      await updateSession(editSession.id, patch);
      setEditSession(null);
    }} />;
  }

  return (
    <Modal title={stash.name} onClose={onClose} testId="strain-sheet">
      <div className="stack">
        <div className="stat-row">
          <div>
            <div className="px muted">R / session</div>
            <div className="v">{rank?.valueCents != null ? formatRand(rank.valueCents) : '—'}</div>
          </div>
          <div>
            <div className="px muted">Sessions</div>
            <div className="v">{sessions.length}</div>
          </div>
          <div>
            <div className="px muted">Days</div>
            <div className="v">{rank?.days ?? '—'}</div>
          </div>
        </div>
        <p className="muted" style={{ fontSize: 14 }}>
          {stash.grams} g {stash.priceCents === 0 ? 'free' : `for ${formatRand(stash.priceCents)}`}
          {purchases.length > 1 ? ` across ${purchases.length} bags` : ''} · bought {formatDate(stash.purchasedAt)}
          {stash.finishedAt ? ` · finished ${formatDate(stash.finishedAt)}` : ''}
        </p>

        <div className="dock-row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-foil btn-sm" onClick={() => setReupping(true)} data-testid="reup-btn">
            Re-up
          </button>
          {!isActive ? (
            <button type="button" className="btn btn-sm" onClick={async () => {
              await setActiveStash(stash.id);
              showToast({ message: `Back on ${stash.name}.` });
              onClose();
            }}>
              Smoke this
            </button>
          ) : (
            <button type="button" className="btn btn-sm" data-testid="finish-stash-btn" onClick={async () => {
              await finishStash(stash.id);
              showToast({ message: `${stash.name} finished.`, actionLabel: 'Undo', onAction: () => void setActiveStash(stash.id) });
              onClose();
            }}>
              Finish
            </button>
          )}
          <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            data-testid="delete-stash-btn"
            onClick={async () => {
              if (!confirmDelete) {
                setConfirmDelete(true);
                window.setTimeout(() => setConfirmDelete(false), 4000);
                return;
              }
              const undo = await deleteStash(stash.id);
              showToast({ message: undo.label, actionLabel: 'Undo', onAction: () => void undo.restore() });
              onClose();
            }}
          >
            {confirmDelete ? 'Tap again to delete' : 'Delete'}
          </button>
        </div>

        {purchases.length > 1 ? (
          <div>
            <div className="px muted" style={{ marginBottom: 6 }}>Bags</div>
            <ul className="session-list" data-testid="purchase-list">
              {[...purchases].reverse().map((p, i) => (
                <li key={p.id}>
                  <span>
                    {formatDate(p.at)} · {p.grams} g ·{' '}
                    {p.priceCents === 0 ? 'free' : formatRand(p.priceCents, { whole: p.priceCents % 100 === 0 })}
                    {i === purchases.length - 1 ? <span className="muted"> · first</span> : null}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ border: 0, color: 'var(--danger)' }}
                    onClick={async () => {
                      const undo = await removePurchase(stash.id, p.id);
                      if (undo) showToast({ message: undo.label, actionLabel: 'Undo', onAction: () => void undo.restore() });
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="stack" style={{ gap: 10 }}>
          <div className="px muted">Foil</div>
          <StrainFoilPicker key={stash.name} name={stash.name} order={stashOrder(data.stashes, stash.id)} />
        </div>

        <div>
          <div className="px muted" style={{ marginBottom: 6 }}>Sessions</div>
          {sessions.length === 0 ? (
            <p className="muted">None yet.</p>
          ) : (
            <ul className="session-list">
              {visible.map((s) => (
                <li key={s.id}>
                  <span>
                    {formatDateTime(s.at)}
                    {s.note ? <span className="muted"> · {s.note}</span> : null}
                  </span>
                  <span style={{ display: 'flex', gap: 2 }}>
                    <button type="button" className="btn btn-ghost btn-sm" style={{ border: 0 }} onClick={() => setEditSession(s)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ border: 0, color: 'var(--danger)' }}
                      onClick={async () => {
                        const undo = await deleteSession(s.id);
                        showToast({ message: undo.label, actionLabel: 'Undo', onAction: () => void undo.restore() });
                      }}
                    >
                      Delete
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {sessions.length > 8 ? (
            <button type="button" className="btn btn-ghost btn-sm" style={{ border: 0, marginTop: 4 }} onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Show fewer' : `Show all ${sessions.length}`}
            </button>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}

function EditSessionSheet({
  session,
  onClose,
  onSave,
}: {
  session: Session;
  onClose: () => void;
  onSave: (patch: { at: string; note: string }) => Promise<void>;
}) {
  const [at, setAt] = useState(() => {
    const d = new Date(session.at);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [note, setNote] = useState(session.note ?? '');
  return (
    <Modal title="Edit session" onClose={onClose}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave({ at: new Date(at).toISOString(), note });
        }}
      >
        <label className="field">
          <span>When</span>
          <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
        </label>
        <label className="field">
          <span>Note</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit" className="btn btn-foil">
          Save
        </button>
      </form>
    </Modal>
  );
}
