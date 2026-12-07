import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WaveCard } from '../components/dither/WaveCard';
import { useWaveSequence } from '../components/dither/useWaveProgress';
import { AmbientDither } from '../components/dither/AmbientDither';
import { Modal } from '../components/Modal';
import { HeroAmount, PixelLabel, SansLabel } from '../components/PixelDisplay';
import { computeSpendProjection } from '../lib/projection';
import {
  spendForCurrentMonthCents,
  spendForCurrentWeekCents,
  spendForPreviousMonthCents,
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
  const [menuOpen, setMenuOpen] = useState(false);

  const wave = useWaveSequence();

  const now = useMemo(() => new Date(), []);
  const active = data.stashes.find((s) => s.id === data.activeStashId) ?? null;
  const weekSpend = spendForCurrentWeekCents(data.stashes, now);
  const monthSpend = spendForCurrentMonthCents(data.stashes, now);
  const prevMonthSpend = spendForPreviousMonthCents(data.stashes, now);
  const monthDelta = monthSpend - prevMonthSpend;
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

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en-ZA', {
      timeZone: 'Africa/Johannesburg',
      month: 'long',
    }).format(now);
  }, [now]);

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

  const deltaClass =
    monthDelta > 0 ? 'up' : monthDelta < 0 ? 'down' : 'flat';
  const deltaArrow = monthDelta > 0 ? '↑' : monthDelta < 0 ? '↓' : '→';

  return (
    <div className="page page--flush" data-testid="page-home">
      <section className="bb-hero" data-testid="home-hero">
        <AmbientDither />
        <div className="bb-hero-inner">
          <SansLabel>{`${monthLabel} spend`}</SansLabel>
          <HeroAmount cents={monthSpend} testId="spend-month-hero" />
          <div className="bb-hero-meta">
            <p className="muted">
              This week{' '}
              <span data-testid="spend-week">{formatZarFromCents(weekSpend)}</span>
            </p>
            <span className={`bb-delta ${deltaClass}`} data-testid="spend-month-delta">
              {deltaArrow}{' '}
              {formatZarFromCents(Math.abs(monthDelta))} vs last month
            </span>
          </div>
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
          className="bb-card bb-card-wave stash-module"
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
                className="btn primary"
                data-testid="session-done-btn"
                onClick={() => wave.startIn()}
              >
                Done
              </button>
            </div>
          }
        >
          <div className="stash-module-head">
            <div>
              <SansLabel>Active stash</SansLabel>
              <p className="stash-name">{active.name}</p>
            </div>
            <div className="stash-menu">
              <button
                type="button"
                className="btn icon-only"
                aria-label="More stash actions"
                aria-expanded={menuOpen}
                data-testid="stash-more-btn"
                onClick={() => setMenuOpen((o) => !o)}
              >
                ⋯
              </button>
              {menuOpen ? (
                <div className="stash-menu__panel">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setSessionModal(true);
                    }}
                    disabled={wave.phase !== 'idle'}
                  >
                    Time / note
                  </button>
                  {active.finishedAt === null ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        finishStash(active.id);
                      }}
                      data-testid="finish-stash-btn"
                    >
                      Mark finished
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
          <dl className="stash-mini-grid">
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
              <dt>Cost / sess</dt>
              <dd data-testid="active-cps">
                {activeCps !== null ? formatZarFromCents(activeCps) : '—'}
              </dd>
            </div>
          </dl>
          <p className="muted stash-foot">Bought {formatDate(active.purchasedAt)}</p>
          <div className="stash-actions">
            <button
              type="button"
              className="btn primary"
              onClick={quickLog}
              data-testid="log-session-btn"
              data-wave-origin=""
              disabled={wave.phase !== 'idle'}
            >
              Log session
            </button>
          </div>
        </WaveCard>
      ) : (
        <section className="empty-state" data-testid="active-stash-card">
          <div className="empty-state__icon" aria-hidden>
            <svg width="48" height="48" viewBox="0 0 16 16">
              <path
                d="M4 6 H12 V8 H4 Z M4 10 H9 V12 H4 Z"
                fill="var(--bb-accent)"
                shapeRendering="crispEdges"
              />
            </svg>
          </div>
          <h2>No active stash</h2>
          <p>Add a purchase to track sessions and cost per gram.</p>
          <button
            type="button"
            className="btn primary"
            style={{ width: 'auto', margin: '0 auto' }}
            onClick={() => navigate('/stashes')}
          >
            Add a stash
          </button>
        </section>
      )}

      <section className="bb-card insight-panel" data-testid="projection-card">
        <PixelLabel>Projected spend</PixelLabel>
        {projection.ok ? (
          <>
            <dl className="stat-grid">
              <div>
                <dt>Week</dt>
                <dd data-testid="proj-week">{formatZarFromCents(projection.periods.weeklyCents)}</dd>
              </div>
              <div>
                <dt>Month</dt>
                <dd data-testid="proj-month">
                  {formatZarFromCents(projection.periods.monthlyCents)}
                </dd>
              </div>
              <div>
                <dt>Year</dt>
                <dd data-testid="proj-year">{formatZarFromCents(projection.periods.yearlyCents)}</dd>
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
          <button type="button" className="btn primary" onClick={detailedLog}>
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