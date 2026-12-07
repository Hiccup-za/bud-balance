import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DitherWaveCanvas } from '../components/dither/DitherWaveCanvas';
import { useWaveSequence } from '../components/dither/useWaveProgress';
import { Modal } from '../components/Modal';
import { StashForm } from '../components/StashForm';
import { useToast } from '../components/Toast';
import { centsToRand } from '../lib/deriveStash';
import { formatDate, formatGrams, formatZarFromCents } from '../lib/format';
import {
  sessionsForStash,
  stashCostPerSessionCents,
  stashDaysLasted,
} from '../lib/stashStats';
import { useData } from '../store/DataContext';
import type { Session, Stash } from '../lib/types';

export function StashesPage() {
  const {
    data,
    addStash,
    updateStash,
    deleteStash,
    deleteSession,
    updateSession,
    finishStash,
    setActiveStash,
  } = useData();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Stash | null>(null);
  const [confirmFinishPrev, setConfirmFinishPrev] = useState(false);
  type NewStashInput = Omit<Parameters<typeof addStash>[0], 'finishPreviousActive'>;
  const [pendingAdd, setPendingAdd] = useState<NewStashInput | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editSession, setEditSession] = useState<Session | null>(null);
  const [sessionAt, setSessionAt] = useState('');
  const [sessionNote, setSessionNote] = useState('');
  const saveWave = useWaveSequence();

  const sorted = useMemo(
    () => [...data.stashes].sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt)),
    [data.stashes],
  );

  const activeOther = data.activeStashId
    ? data.stashes.find((s) => s.id === data.activeStashId && !s.finishedAt)
    : null;

  async function submitNew(values: NewStashInput) {
    if (activeOther && !confirmFinishPrev) {
      setPendingAdd(values);
      setConfirmFinishPrev(true);
      return null;
    }
    const err = await addStash({ ...values, finishPreviousActive: !!activeOther });
    if (!err) {
      setAdding(false);
      setConfirmFinishPrev(false);
      setPendingAdd(null);
      saveWave.startLightOut();
    }
    return err;
  }

  return (
    <div className="page" data-testid="page-stashes">
      <header className="page-header row spread">
        <h1 className="page-title">Stashes</h1>
        <button
          type="button"
          className="btn primary"
          style={{ width: 'auto', minHeight: '40px', marginTop: 0 }}
          onClick={() => setAdding(true)}
          data-testid="add-stash-btn"
        >
          Add
        </button>
      </header>

      {sorted.length === 0 ? (
        <section className="empty-state">
          <div className="empty-state__icon" aria-hidden>
            <svg width="48" height="48" viewBox="0 0 16 16">
              <path
                d="M4 6 H12 V8 H4 Z M4 10 H12 V12 H4 Z M4 14 H9 V16 H4 Z"
                fill="var(--bb-accent)"
                shapeRendering="crispEdges"
              />
            </svg>
          </div>
          <h2>No stashes</h2>
          <p>Record a purchase to start tracking sessions and spend.</p>
          <button
            type="button"
            className="btn primary"
            style={{ width: 'auto', margin: '0 auto' }}
            onClick={() => setAdding(true)}
          >
            Add stash
          </button>
        </section>
      ) : null}

      <ul className="bb-group list" style={{ padding: 0, listStyle: 'none' }}>
        {sorted.map((stash) => {
          const sessions = sessionsForStash(data.sessions, stash.id);
          const cps = stashCostPerSessionCents(stash, sessions.length);
          const days = stashDaysLasted(stash, data.sessions);
          const isActive = stash.id === data.activeStashId && !stash.finishedAt;
          const open = expanded === stash.id;

          return (
            <li key={stash.id} className="list-item" data-testid="stash-row">
              <button
                type="button"
                className={`stash-list-row ${isActive ? 'active' : ''}`}
                onClick={() => setExpanded(open ? null : stash.id)}
              >
                <div>
                  <p className="stash-name">
                    {stash.name}
                    {isActive ? <span className="badge">Active</span> : null}
                    {stash.finishedAt ? <span className="badge muted">Finished</span> : null}
                  </p>
                  <p className="muted">
                    {formatGrams(stash.grams)} · {formatZarFromCents(stash.costPerGramCents)}/g
                  </p>
                </div>
                <span className="chevron">{open ? '▾' : '▸'}</span>
              </button>
              {open ? (
                <div className="list-item-body">
                  <dl className="stat-grid">
                    <div>
                      <dt>Price</dt>
                      <dd>{formatZarFromCents(stash.priceCents)}</dd>
                    </div>
                    <div>
                      <dt>Sessions</dt>
                      <dd>{sessions.length}</dd>
                    </div>
                    <div>
                      <dt>Cost / session</dt>
                      <dd>{cps !== null ? formatZarFromCents(cps) : '—'}</dd>
                    </div>
                    <div>
                      <dt>Days</dt>
                      <dd>{days ?? '—'}</dd>
                    </div>
                  </dl>
                  <p className="muted">Purchased {formatDate(stash.purchasedAt)}</p>
                  <ul className="session-mini">
                    {sessions.map((s) => (
                      <li key={s.id} className="session-row">
                        <span>
                          {formatDate(s.at)}
                          {s.note ? ` — ${s.note}` : ''}
                        </span>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => {
                            setEditSession(s);
                            setSessionAt(toLocalDateTime(s.at));
                            setSessionNote(s.note ?? '');
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={async () => {
                            if (!window.confirm('Delete this session?')) return;
                            const undo = await deleteSession(s.id);
                            showToast({
                              message: undo.label,
                              actionLabel: 'Undo',
                              onAction: undo.restore,
                            });
                          }}
                        >
                          Delete
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="form-actions wrap">
                    {!stash.finishedAt ? (
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={() => setActiveStash(stash.id)}
                      >
                        Set active
                      </button>
                    ) : null}
                    {!stash.finishedAt ? (
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => finishStash(stash.id)}
                      >
                        Finish
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => setEditing(stash)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      onClick={async () => {
                        if (!window.confirm(`Delete “${stash.name}” and its sessions?`)) return;
                        const undo = await deleteStash(stash.id);
                        showToast({
                          message: undo.label,
                          actionLabel: 'Undo',
                          onAction: undo.restore,
                        });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {adding ? (
        <Modal title="Add stash" onClose={() => setAdding(false)}>
          <StashForm
            submitLabel="Save"
            onCancel={() => setAdding(false)}
            onSubmit={async (v) => submitNew(v)}
          />
        </Modal>
      ) : null}

      {confirmFinishPrev && pendingAdd ? (
        <Modal
          title="Finish current stash?"
          onClose={() => {
            setConfirmFinishPrev(false);
            setPendingAdd(null);
          }}
        >
          <p>
            “{activeOther?.name}” is still active. Mark it finished and start “
            {pendingAdd.name}”?
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                setConfirmFinishPrev(false);
                setPendingAdd(null);
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn primary"
              data-testid="confirm-finish-prev"
              onClick={async () => {
                const err = await addStash({ ...pendingAdd, finishPreviousActive: true });
                if (!err) {
                  setAdding(false);
                  setConfirmFinishPrev(false);
                  setPendingAdd(null);
                }
              }}
            >
              Yes, finish and add
            </button>
          </div>
        </Modal>
      ) : null}

      {editSession ? (
        <Modal title="Edit session" onClose={() => setEditSession(null)}>
          <label className="field">
            <span>Time</span>
            <input
              type="datetime-local"
              value={sessionAt}
              onChange={(e) => setSessionAt(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Note</span>
            <input value={sessionNote} onChange={(e) => setSessionNote(e.target.value)} />
          </label>
          <button
            type="button"
            className="btn primary"
            onClick={async () => {
              await updateSession(editSession.id, {
                at: new Date(sessionAt).toISOString(),
                note: sessionNote,
              });
              setEditSession(null);
            }}
          >
            Save
          </button>
        </Modal>
      ) : null}

      {saveWave.phase === 'out' ? (
        <SaveWaveOverlay gatherT={saveWave.gatherT} swellT={saveWave.swellT} />
      ) : null}

      {editing ? (
        <Modal title="Edit stash" onClose={() => setEditing(null)}>
          <StashForm
            submitLabel="Update"
            initial={{
              name: editing.name,
              grams: String(editing.grams),
              priceRand: String(centsToRand(editing.priceCents)),
              costPerGramRand: String(centsToRand(editing.costPerGramCents)),
              purchasedAt: editing.purchasedAt,
            }}
            onCancel={() => setEditing(null)}
            onSubmit={async (v) => {
              const err = await updateStash(editing.id, v);
              if (!err) setEditing(null);
              return err;
            }}
          />
        </Modal>
      ) : null}
    </div>
  );
}

function SaveWaveOverlay({
  gatherT,
  swellT,
}: {
  gatherT: number;
  swellT: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    setOrigin({
      x: box.width * 0.5 - 70,
      y: box.height - 96,
      w: 140,
      h: 44,
    });
  }, []);

  return (
    <div ref={ref} className="bb-save-wave">
      <DitherWaveCanvas
        mode="out"
        gatherT={gatherT}
        swellT={swellT}
        dissolve={swellT * 0.4}
        originRect={origin}
        className="bb-save-wave-canvas"
      />
    </div>
  );
}

function toLocalDateTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}