import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { formatDate, formatGrams, formatZarFromCents } from '../lib/format';
import { computeSpendProjection } from '../lib/projection';
import {
  spendForCurrentMonthCents,
  spendForCurrentWeekCents,
} from '../lib/spend';
import { sessionsForStash, stashCostPerSessionCents } from '../lib/stashStats';
import { useData } from '../store/DataContext';

export function HomePage() {
  const { data, logSession, finishStash } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sessionModal, setSessionModal] = useState(false);
  const [note, setNote] = useState('');
  const [sessionAt, setSessionAt] = useState(() => toLocal(new Date()));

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

  async function quickLog() {
    if (!active) return;
    await logSession(active.id);
    showToast({ message: 'Session logged.' });
  }

  async function detailedLog() {
    if (!active) return;
    await logSession(active.id, new Date(sessionAt).toISOString(), note);
    setSessionModal(false);
    setNote('');
    showToast({ message: 'Session logged.' });
  }

  return (
    <div className="page" data-testid="page-home">
      <header className="page-header">
        <h1>Home</h1>
      </header>

      <section className="card" data-testid="active-stash-card">
        <h2 className="card-title">Active stash</h2>
        {active ? (
          <>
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
            >
              Log session
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => setSessionModal(true)}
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
          </>
        ) : (
          <>
            <p className="muted">No active stash.</p>
            <button
              type="button"
              className="btn primary"
              onClick={() => navigate('/stashes')}
            >
              Add a stash
            </button>
          </>
        )}
      </section>

      <section className="card" data-testid="spend-summary">
        <h2 className="card-title">Spend</h2>
        <dl className="stat-grid">
          <div>
            <dt>This week</dt>
            <dd data-testid="spend-week">{formatZarFromCents(weekSpend)}</dd>
          </div>
          <div>
            <dt>This month</dt>
            <dd data-testid="spend-month">{formatZarFromCents(monthSpend)}</dd>
          </div>
        </dl>
      </section>

      <section className="card" data-testid="projection-card">
        <h2 className="card-title">Projected spend</h2>
        {projection.ok ? (
          <>
            <dl className="stat-grid">
              <div>
                <dt>Week</dt>
                <dd data-testid="proj-week">{formatZarFromCents(projection.periods.weeklyCents)}</dd>
              </div>
              <div>
                <dt>Month</dt>
                <dd data-testid="proj-month">{formatZarFromCents(projection.periods.monthlyCents)}</dd>
              </div>
              <div>
                <dt>Year</dt>
                <dd data-testid="proj-year">{formatZarFromCents(projection.periods.yearlyCents)}</dd>
              </div>
            </dl>
            <p className="hint" data-testid="projection-explanation">
              {projection.explanation}
            </p>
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