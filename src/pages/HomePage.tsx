import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WaveCard } from '../components/dither/WaveCard';
import { useWaveSequence } from '../components/dither/useWaveProgress';
import { AmbientDither } from '../components/dither/AmbientDither';
import { Modal } from '../components/Modal';
import { PixelAmount, PixelLabel } from '../components/PixelDisplay';
import { computeSpendProjection } from '../lib/projection';
import {
  spendForCurrentMonthCents,
  spendForCurrentWeekCents,
} from '../lib/spend';
import { sessionsForStash, stashCostPerSessionCents } from '../lib/stashStats';
import { formatDate, formatGrams, formatZarFromCents } from '../lib/format';
import { useData } from '../store/DataContext';

export function HomePage() {
  const { data, logSession, finishStash } = useData();
  const navigate = useNavigate();
  const [sessionModal, setSessionModal] = useState(false);
  const [note, setNote] = useState('');
  const [sessionAt, setSessionAt] = useState(() => toLocal(new Date()));
  const [confirmStats, setConfirmStats] = useState<{
    sessions: number;
    cps: number | null;
  } | null>(null);
  const [showProjectionDetail, setShowProjectionDetail] = useState(false);

  const wave = useWaveSequence();

  const now = useMemo(() => new Date(), []);
  const active = data.stashes.find((s) => s.id === data.activeStashId) ?? null;
  const weekSpend = spendForCurrentWeekCents(data.stashes, now);
  const monthSpend = spendForCurrentMonthCents(data.stashes, now);
  const projection = computeSpendProjection({
    stashes: data.stashes,
    sessions: data.sessions,
    now,
  });

  const activeSessions = active
    ? sessionsForStash(data.sessions, active.id).length
    : 0;
  const activeCps = active
    ? stashCostPerSessionCents(active, activeSessions)
    : null;

  async function runLogSession(after?: () => void) {
    if (!active) return;
    const nextCount = activeSessions + 1;
    const nextCps = stashCostPerSessionCents(active, nextCount);
    await logSession(active.id);
    setConfirmStats({ sessions: nextCount, cps: nextCps });
    wave.startOut();
    after?.();
  }

  async function quickLog() {
    await runLogSession();
  }

  async function detailedLog() {
    if (!active) return;
    await logSession(active.id, new Date(sessionAt).toISOString(), note);
    setSessionModal(false);
    setNote('');
    const nextCount = activeSessions + 1;
    const nextCps = stashCostPerSessionCents(active, nextCount);
    setConfirmStats({ sessions: nextCount, cps: nextCps });
    wave.startOut();
  }

  return (
    <div className="page" data-testid="page-home">
      <header className="page-header">
        <PixelLabel>Home</PixelLabel>
      </header>

      <section className="bb-hero" data-testid="home-hero">
        <AmbientDither />
        <div className="bb-hero-inner">
          <p className="bb-sans-label">Total this month</p>
          <PixelAmount cents={monthSpend} testId="spend-month-hero" />
          <p className="muted bb-hero-sub">
            This week <span data-testid="spend-week">{formatZarFromCents(weekSpend)}</span>
          </p>
        </div>
      </section>

      {active ? (
        <WaveCard
          phase={wave.phase}
          gatherT={wave.gatherT}
          swellT={wave.swellT}
          scale={wave.scale}
          dissolve={wave.dissolve}
          testId="active-stash-card"
          overlay={
            <div className="session-confirm-body">
              <PixelLabel>Session logged</PixelLabel>
              <dl className="stat-grid">
                <div>
                  <dt>Sessions</dt>
                  <dd className="bb-pixel-num" data-testid="confirm-session-count">
                    {confirmStats?.sessions ?? activeSessions}
                  </dd>
                </div>
                <div>
                  <dt>Cost / session</dt>
                  <dd className="bb-pixel-num" data-testid="confirm-cps">
                    {confirmStats?.cps !== null && confirmStats?.cps !== undefined
                      ? formatZarFromCents(confirmStats.cps)
                      : '—'}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                className="btn primary large"
                data-testid="session-done-btn"
                onClick={() => wave.startIn()}
              >
                Done
              </button>
            </div>
          }
        >
          <PixelLabel>Active stash</PixelLabel>
          <p className="stash-name">{active.name}</p>
          <dl className="stat-grid">
            <div>
              <dt>Amount</dt>
              <dd>{formatGrams(active.grams)}</dd>
            </div>
            <div>
              <dt>Cost / g</dt>
              <dd data-testid="active-cpg">{formatZarFromCents(active.costPerGramCents)}</dd>
            </div>
            <div>
              <dt>Sessions</dt>
              <dd data-testid="active-session-count">{activeSessions}</dd>
            </div>
            <div>
              <dt>Cost / session</dt>
              <dd data-testid="active-cps">
                {activeCps !== null ? formatZarFromCents(activeCps) : '—'}
              </dd>
            </div>
          </dl>
          <p className="muted">Bought {formatDate(active.purchasedAt)}</p>
          <button
            type="button"
            className="btn primary large"
            onClick={quickLog}
            data-testid="log-session-btn"
            data-wave-origin=""
            disabled={wave.phase !== 'idle'}
          >
            Log session
          </button>
          <button
            type="button"
            className="btn secondary"
            onClick={() => setSessionModal(true)}
            disabled={wave.phase !== 'idle'}
          >
            Time / note
          </button>
          {active.finishedAt === null ? (
            <button
              type="button"
              className="btn ghost"
              onClick={() => finishStash(active.id)}
              data-testid="finish-stash-btn"
            >
              Mark finished
            </button>
          ) : null}
        </WaveCard>
      ) : (
        <section className="bb-card" data-testid="active-stash-card">
          <p className="muted">No active stash.</p>
          <button
            type="button"
            className="btn primary"
            onClick={() => navigate('/stashes')}
          >
            Add a stash
          </button>
        </section>
      )}

      <section className="bb-card" data-testid="spend-summary">
        <PixelLabel>Spend</PixelLabel>
        <dl className="stat-grid">
          <div>
            <dt>This week</dt>
            <dd className="bb-pixel-num" data-testid="spend-week-card">
              {formatZarFromCents(weekSpend)}
            </dd>
          </div>
          <div>
            <dt>This month</dt>
            <dd className="bb-pixel-num" data-testid="spend-month">
              {formatZarFromCents(monthSpend)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="bb-card" data-testid="projection-card">
        <PixelLabel>Projected spend</PixelLabel>
        {projection.ok ? (
          <>
            <dl className="stat-grid">
              <div>
                <dt>Week</dt>
                <dd className="bb-pixel-num" data-testid="proj-week">
                  {formatZarFromCents(projection.periods.weeklyCents)}
                </dd>
              </div>
              <div>
                <dt>Month</dt>
                <dd className="bb-pixel-num" data-testid="proj-month">
                  {formatZarFromCents(projection.periods.monthlyCents)}
                </dd>
              </div>
              <div>
                <dt>Year</dt>
                <dd className="bb-pixel-num" data-testid="proj-year">
                  {formatZarFromCents(projection.periods.yearlyCents)}
                </dd>
              </div>
            </dl>
            <p className="projection-summary" data-testid="projection-explanation">
              {projection.explanation}
            </p>
            <button
              type="button"
              className="link-btn projection-toggle"
              onClick={() => setShowProjectionDetail((v) => !v)}
              aria-expanded={showProjectionDetail}
            >
              {showProjectionDetail ? 'Hide detail' : 'How this is worked out'}
            </button>
            {showProjectionDetail ? (
              <p className="hint-muted projection-detail" data-testid="projection-detail">
                {projection.detail}
              </p>
            ) : null}
          </>
        ) : (
          <p className="muted" data-testid="projection-unavailable">
            {projection.reason}
          </p>
        )}
      </section>

      {sessionModal && active ? (
        <Modal title="Log session" onClose={() => setSessionModal(false)}>
          <label className="field">
            <span>Time</span>
            <input
              type="datetime-local"
              value={sessionAt}
              onChange={(e) => setSessionAt(e.target.value)}
              data-testid="session-time"
            />
          </label>
          <label className="field">
            <span>Note</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button type="button" className="btn primary large" onClick={detailedLog}>
            Save session
          </button>
        </Modal>
      ) : null}
    </div>
  );
}

function toLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}