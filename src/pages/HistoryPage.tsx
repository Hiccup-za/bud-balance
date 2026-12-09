import { useMemo, useState } from 'react';
import { PaceCard } from '../components/PaceCard';
import { useNow } from '../hooks/useNow';
import { formatRand } from '../lib/format';
import { purchasesOf } from '../lib/purchases';
import { monthPace, sessionsPerWeek, smokedValueCents } from '../lib/glance';
import { addZonedMonths, startOfZonedDay, startOfZonedMonth, TZ } from '../lib/timezone';
import { useData } from '../store/DataContext';

const dayFmt = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const monthShort = new Intl.DateTimeFormat('en-ZA', { timeZone: TZ, month: 'short' });

type Entry =
  | { kind: 'session'; id: string; at: string; name: string; note?: string }
  | { kind: 'purchase'; id: string; at: string; name: string; cents: number; grams: number; reUp: boolean };

export function HistoryPage() {
  const { data } = useData();
  const [now] = useNow();
  const [showAll, setShowAll] = useState(false);

  const pace = monthPace(data.stashes, data.sessions, now);
  const weeks = sessionsPerWeek(data.sessions, now, 8);
  const weekMax = Math.max(1, ...weeks.map((w) => w.count));
  const peak = weeks.reduce((a, b) => (b.count >= a.count ? b : a), weeks[0]!);
  const weekAvg = weeks.reduce((a, b) => a + b.count, 0) / weeks.length;

  const months = useMemo(() => {
    const out: { label: string; cents: number; current: boolean }[] = [];
    const current = startOfZonedMonth(now);
    for (let i = 5; i >= 0; i--) {
      const start = addZonedMonths(current, -i);
      const end = addZonedMonths(start, 1);
      out.push({
        label: monthShort.format(start),
        cents: smokedValueCents(data.stashes, data.sessions, start, end),
        current: i === 0,
      });
    }
    return out;
  }, [data, now]);
  const monthMax = Math.max(1, ...months.map((m) => m.cents));

  const days = useMemo(() => {
    const names = new Map(data.stashes.map((s) => [s.id, s.name]));
    const entries: Entry[] = [
      ...data.sessions.map<Entry>((s) => ({
        kind: 'session',
        id: s.id,
        at: s.at,
        name: names.get(s.stashId) ?? 'Unknown stash',
        note: s.note,
      })),
      ...data.stashes.flatMap((s) =>
        purchasesOf(s).map<Entry>((p, i) => ({
          kind: 'purchase',
          id: p.id,
          at: p.at,
          name: s.name,
          cents: p.priceCents,
          grams: p.grams,
          reUp: i > 0,
        })),
      ),
    ].sort((a, b) => b.at.localeCompare(a.at));
    const groups = new Map<string, Entry[]>();
    for (const e of entries) {
      const key = startOfZonedDay(new Date(e.at)).toISOString();
      const list = groups.get(key) ?? [];
      list.push(e);
      groups.set(key, list);
    }
    return [...groups.entries()];
  }, [data]);
  const visibleDays = showAll ? days : days.slice(0, 14);

  return (
    <div className="stack" data-testid="page-history">
      <h1 className="display chrome page-title">Trends</h1>

      <div className="trends">
        {pace ? (
          <div className="span-2">
            <PaceCard pace={pace} now={now} big />
          </div>
        ) : null}

        <section className="tile hb" data-testid="spend-chart">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span className="px tile-label">Sessions per week</span>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>
              avg <span style={{ color: 'var(--text)', fontWeight: 600 }}>{weekAvg.toFixed(1)}</span>
            </span>
          </div>
          <div className="bars" role="img" aria-label={`Sessions per week: ${weeks.map((w) => w.count).join(', ')}`}>
            {weeks.map((w) => (
              <span
                key={w.start.toISOString()}
                className={`b${w === peak && w.count > 0 ? ' hot' : ''}`}
                style={{ height: `${(w.count / weekMax) * 100}%` }}
              >
                {w === peak && w.count > 0 ? <span className="tag">peak · {w.count}</span> : null}
              </span>
            ))}
          </div>
          <div className="bar-labels" aria-hidden="true">
            {weeks.map((w) => (
              <span key={w.start.toISOString()} style={{ color: w.isCurrent ? 'var(--text)' : undefined }}>
                {w.isCurrent ? 'now' : w.label.split(' ')[0]}
              </span>
            ))}
          </div>
        </section>

        <section className="tile hb">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span className="px tile-label">Smoked per month</span>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>sessions × what each cost</span>
          </div>
          <div className="bars" role="img" aria-label={months.map((m) => `${m.label} ${formatRand(m.cents, { whole: true })}`).join(', ')}>
            {months.map((m) => (
              <span key={m.label} className={`b${m.current ? ' hot' : ''}`} style={{ height: `${(m.cents / monthMax) * 100}%` }}>
                {m.cents > 0 ? (
                  <span className="tag" style={{ background: 'transparent', color: 'var(--text)', top: -22 }}>
                    {formatRand(m.cents, { whole: true })}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
          <div className="bar-labels" aria-hidden="true">
            {months.map((m) => (
              <span key={m.label}>{m.label}</span>
            ))}
          </div>
        </section>

        <section className="tile hb span-2">
          <span className="px tile-label">Log</span>
          {days.length === 0 ? (
            <p className="muted" style={{ marginTop: 10 }}>Nothing logged yet.</p>
          ) : (
            <ul className="timeline" data-testid="history-timeline">
              {visibleDays.map(([key, entries]) => (
                <li key={key}>
                  <span className="px when">{dayFmt.format(new Date(key))}</span>
                  <div>
                    {entries.map((e) =>
                      e.kind === 'purchase' ? (
                        <div className="entry" key={`p-${e.id}`}>
                          <span>
                            {e.reUp ? 'Re-upped' : 'Bought'} <strong>{e.name}</strong>{' '}
                            <span className="muted">· {e.grams} g</span>
                          </span>
                          <span className="buy foil">
                            {e.cents === 0 ? 'Free' : formatRand(e.cents, { whole: e.cents % 100 === 0 })}
                          </span>
                        </div>
                      ) : (
                        <div className="entry" key={`s-${e.id}`}>
                          <span>
                            {e.name}
                            {e.note ? <span className="muted"> · {e.note}</span> : null}
                          </span>
                          <span className="muted">{timeFmt.format(new Date(e.at))}</span>
                        </div>
                      ),
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {days.length > 14 ? (
            <button type="button" className="btn btn-ghost btn-sm" style={{ border: 0, alignSelf: 'flex-start' }} onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Show less' : `Show all ${days.length} days`}
            </button>
          ) : null}
        </section>
      </div>
    </div>
  );
}
