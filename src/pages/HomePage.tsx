import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AddStashSheet } from '../components/AddStashSheet';
import { HoloLayers } from '../components/Holo';
import { useHolo } from '../hooks/useHolo';
import { Roll } from '../components/Roll';
import { Modal } from '../components/Modal';
import { PaceCard } from '../components/PaceCard';
import { Payout, type PayoutInfo } from '../components/Payout';
import { SlideToLog } from '../components/SlideToLog';
import { useToast } from '../components/Toast';
import { useNow } from '../hooks/useNow';
import { haptic, payoutSound, rollReward } from '../lib/feedback';
import { stashOrder, strainLook, strainVars, type StrainLook } from '../lib/foil';
import { formatDate, formatRand } from '../lib/format';
import {
  estimateSessionsLeft,
  formatDayNear,
  formatLeftRange,
  formatSince,
  hoursSinceLast,
  lastNights,
  monthPace,
  reUpBy,
  sessionsPerWeek,
  sessionValueCents,
} from '../lib/glance';
import { sessionsForStash } from '../lib/stashStats';
import { useData } from '../store/DataContext';

export function HomePage() {
  const { data, logSession, finishStash, setActiveStash, deleteSession } = useData();
  const { showToast } = useToast();
  const [now, refreshNow] = useNow();
  const [detailOpen, setDetailOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [payout, setPayout] = useState<PayoutInfo | null>(null);
  const clearPayout = useCallback(() => setPayout(null), []);

  const active =
    data.stashes.find((s) => s.id === data.activeStashId && s.finishedAt === null) ?? null;
  const used = active ? sessionsForStash(data.sessions, active.id).length : 0;
  const left = active ? estimateSessionsLeft(active, data.stashes, data.sessions) : null;
  const cps = active ? sessionValueCents(active, data.stashes, data.sessions) : null;
  const since = hoursSinceLast(data.sessions, now);
  const nights = lastNights(data.sessions, now, 7);
  const pace = monthPace(data.stashes, data.sessions, now);
  const reUp = left ? reUpBy(left, data.sessions, now) : null;
  const thisWeek = sessionsPerWeek(data.sessions, now, 1)[0]?.count ?? 0;
  const probablyDone = left !== null && left.leftHigh === 0;
  const order = active ? stashOrder(data.stashes, active.id) : 0;
  const look = active ? strainLook(active.name, order) : null;

  async function quickLog(origin?: { x: number; y: number }) {
    if (!active) return;
    const id = await logSession(active.id);
    refreshNow();
    const session = used + 1;
    const cost = Math.round(active.priceCents / Math.max(session, left?.expected ?? session));
    const { rare, message, key } = rollReward(active.name);
    payoutSound(rare);
    haptic('payout');
    setPayout({
      key,
      session,
      cost: formatRand(cost),
      message,
      rare,
      origin: origin ?? { x: window.innerWidth / 2, y: window.innerHeight - 140 },
      palette: look?.palette ?? ['#ff7ad9', '#ffd66b', '#6bd5ff'],
    });
    showToast({
      message: `Session ${session} on ${active.name}.`,
      actionLabel: 'Undo',
      onAction: () => void deleteSession(id),
    });
  }

  async function finishActive() {
    if (!active) return;
    const id = active.id;
    await finishStash(id);
    showToast({
      message: `${active.name} finished.`,
      actionLabel: 'Undo',
      onAction: () => void setActiveStash(id),
    });
  }

  // Desktop: press L to log
  const quickLogRef = useRef(quickLog);
  useEffect(() => {
    quickLogRef.current = quickLog;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== 'l' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      void quickLogRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="tonight" data-testid="page-home">
      {active ? (
        <HoloStashCard look={look!} name={active.name} order={order}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span className="px">Now smoking</span>
            <span className="px">
              {active.grams} g · since {formatDate(active.purchasedAt).replace(/ \d{4}$/, '')}
            </span>
          </div>
          <h1 className="display name emboss">{active.name}</h1>
          <p style={{ fontSize: 15, fontWeight: 600, marginTop: 6 }} data-testid="active-cpg">
            {formatRand(active.costPerGramCents, { whole: active.costPerGramCents % 100 === 0 })} a gram ·{' '}
            {formatRand(active.priceCents, { whole: active.priceCents % 100 === 0 })} bag
          </p>
          <div style={{ flex: 1, minHeight: 24 }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div className="display left-big emboss">
                <Roll value={left ? formatLeftRange(left) : used} testId="sessions-left" />
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, marginTop: 6 }}>
                {left ? 'sessions left' : used === 1 ? 'session so far' : 'sessions so far'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="display emboss" style={{ fontSize: 'clamp(22px, 5vw, 32px)', fontWeight: 600 }}>
                <Roll value={cps !== null ? formatRand(cps) : '—'} testId="active-cps" />
              </div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                a session · <Roll value={used} testId="active-session-count" /> smoked
              </div>
            </div>
          </div>
          {left ? <Gauge used={used} left={left.leftHigh} /> : null}
        </HoloStashCard>
      ) : (
        <HoloEmpty>
          <span className="px">Nothing on the go</span>
          <h1 className="display" style={{ fontSize: 'clamp(30px, 8vw, 52px)' }}>
            Add your stash
          </h1>
          <p style={{ fontWeight: 600 }}>Grams and price — the rest works itself out.</p>
          <div style={{ flex: 1 }} />
          <button type="button" className="btn" style={{ background: 'var(--ink)', color: 'var(--text)', border: 0 }} onClick={() => setAdding(true)} data-testid="add-first-stash">
            Add a stash
          </button>
        </HoloEmpty>
      )}

      <div className="stack">
        <div className="grid-2">
          <section className="tile hb rise" style={{ minHeight: 132, ['--d' as string]: 1 }}>
            <span className="px tile-label">Since last</span>
            <span className="display" style={{ fontSize: 34, marginTop: 8 }}>
              <Roll value={since === null ? '—' : formatSince(since)} testId="since-last" className="chrome" />
            </span>
            <span style={{ flex: 1, minHeight: 10 }} />
            <div className="nights" role="img" aria-label={`Last 7 nights: ${nights.filter((n) => n.lit).length} lit`}>
              {nights.map((n) => (
                <span key={n.start.toISOString()}>
                  <span className={`dot${n.lit ? ' lit' : ''}${n.isToday ? ' today' : ''}`} />
                  <span className="px" style={{ fontSize: 8, color: n.isToday || n.lit ? 'var(--text)' : 'var(--dim)' }}>
                    {n.label}
                  </span>
                </span>
              ))}
            </div>
          </section>

          {left ? (
            <section className="tile hb rise" style={{ minHeight: 132, ['--d' as string]: 2 }}>
              <span className="px tile-label">Re-up by</span>
              <span className="display chrome" style={{ fontSize: 34, marginTop: 8 }} data-testid="reup-by">
                {probablyDone ? 'Now' : reUp ? `~${formatDayNear(reUp, now)}` : '—'}
              </span>
              <span style={{ flex: 1, minHeight: 10 }} />
              <span style={{ fontSize: 13, lineHeight: 1.3, color: '#c9c3dc' }}>
                {probablyDone ? 'That’s usually the end of a bag.' : 'At your usual pace.'}{' '}
                <span className="mint">Last bag {formatRand(active!.priceCents, { whole: true })}</span>
              </span>
            </section>
          ) : (
            <section className="tile hb rise" style={{ minHeight: 132, ['--d' as string]: 2 }}>
              <span className="px tile-label">This week</span>
              <span className="display chrome" style={{ fontSize: 34, marginTop: 8 }}>
                {thisWeek}
              </span>
              <span style={{ flex: 1, minHeight: 10 }} />
              <span style={{ fontSize: 13, color: '#c9c3dc' }}>
                {thisWeek === 1 ? 'session' : 'sessions'} since Monday
              </span>
            </section>
          )}
        </div>

        {probablyDone && active ? (
          <section className="tile hb" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <p style={{ flex: 1, fontSize: 14, lineHeight: 1.35 }}>
              {active.grams} g usually runs out about here. <span className="mint">All done?</span>
            </p>
            <button type="button" className="btn btn-sm" onClick={finishActive}>
              Finish it
            </button>
          </section>
        ) : null}

        {pace ? (
          <div className="rise" style={{ ['--d' as string]: 3 }}>
            <PaceCard pace={pace} now={now} />
          </div>
        ) : null}


        {active ? (
          <div className="log-dock rise" style={{ ['--d' as string]: 4 }}>
            <SlideToLog
              label="slide to light up"
              pattern={look!.pattern}
              tone={look!.tone}
              onComplete={(origin) => quickLog(origin)}
            />
            <div className="dock-row">
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setDetailOpen(true)} data-testid="log-detail-btn">
                Time or note
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={finishActive} data-testid="finish-stash-btn">
                Finish {active.name}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {detailOpen && active ? (
        <LogDetailSheet
          onClose={() => setDetailOpen(false)}
          onSave={async (at, note) => {
            await logSession(active.id, at, note);
            refreshNow();
            setDetailOpen(false);
            showToast({ message: 'Session logged.' });
          }}
        />
      ) : null}
      {adding ? <AddStashSheet onClose={() => setAdding(false)} /> : null}
      {payout ? <Payout key={payout.key} info={payout} onDone={clearPayout} /> : null}
    </div>
  );
}

function HoloStashCard({
  look,
  name,
  order,
  children,
}: {
  look: StrainLook;
  name: string;
  order: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useHolo(ref, 7, true);
  return (
    <section
      ref={ref}
      className="stash-card holo tilt rise"
      data-testid="active-stash-card"
      data-pattern={look.pattern}
      data-tone={look.tone}
      style={strainVars(name, order) as CSSProperties}
    >
      <HoloLayers />
      {children}
    </section>
  );
}

function HoloEmpty({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useHolo(ref, 7, true);
  return (
    <section ref={ref} className="empty holo tilt rise" style={{ borderRadius: 30, minHeight: 280 }} data-testid="no-active-stash">
      <HoloLayers />
      {children}
    </section>
  );
}

function Gauge({ used, left }: { used: number; left: number }) {
  const total = used + left;
  const cap = 30;
  const filled = total > cap ? Math.round((used / total) * cap) : used;
  const count = Math.min(total, cap);
  return (
    <div className="gauge" role="img" aria-label={`${used} smoked, about ${left} left`}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={i < filled ? (i === filled - 1 ? 'fresh' : undefined) : 'open'}
          style={{ ['--i' as string]: i }}
        />
      ))}
    </div>
  );
}

function LogDetailSheet({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (atIso: string, note: string) => Promise<void>;
}) {
  const [at, setAt] = useState(() => toLocalInput(new Date()));
  const [note, setNote] = useState('');
  return (
    <Modal title="Log a session" onClose={onClose}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          await onSave(new Date(at).toISOString(), note);
        }}
      >
        <label className="field">
          <span>When</span>
          <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} data-testid="session-time" />
        </label>
        <label className="field">
          <span>Note</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="With friends, joint, sleep…" />
        </label>
        <button type="submit" className="btn btn-foil">
          Save session
        </button>
      </form>
    </Modal>
  );
}

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
