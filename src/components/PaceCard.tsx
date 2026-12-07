import { formatRand } from '../lib/format';
import type { MonthPace } from '../lib/glance';

const monthFmt = new Intl.DateTimeFormat('en-ZA', {
  timeZone: 'Africa/Johannesburg',
  month: 'long',
});

/** This month's smoked value against where you'd usually be by today. */
export function PaceCard({ pace, now, big = false }: { pace: NonNullable<MonthPace>; now: Date; big?: boolean }) {
  const scale = Math.max(pace.usualMonthCents, pace.smokedCents, 1);
  const fill = Math.min(100, (pace.smokedCents / scale) * 100);
  const mark = Math.min(100, (pace.usualByTodayCents / scale) * 100);
  const under = pace.underCents >= 0;

  return (
    <section className="tile hb" aria-label={`${monthFmt.format(now)} so far`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <span className="px tile-label">{monthFmt.format(now)} so far</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: under ? 'var(--mint)' : 'var(--amber)' }}>
          {formatRand(Math.abs(pace.underCents), { whole: true })} {under ? 'under' : 'over'} usual
        </span>
      </div>
      {big ? (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 10 }}>
          <span className="display chrome" style={{ fontSize: 44 }} data-testid="month-smoked">
            {formatRand(pace.smokedCents, { whole: true })}
          </span>
          <span className="muted">
            smoked · {pace.sessions} {pace.sessions === 1 ? 'session' : 'sessions'}
          </span>
        </div>
      ) : null}
      <div
        className="pace-bar"
        role="img"
        aria-label={`Smoked ${formatRand(pace.smokedCents, { whole: true })}. By today you'd usually be at ${formatRand(pace.usualByTodayCents, { whole: true })}.`}
      >
        <div className="fill foil" style={{ width: `${fill}%` }} />
        <div className="mark" style={{ left: `${mark}%` }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
        {big ? null : (
          <span>
            <span style={{ color: 'var(--text)', fontWeight: 600 }} data-testid="month-smoked">
              {formatRand(pace.smokedCents, { whole: true })}
            </span>{' '}
            smoked
          </span>
        )}
        <span data-testid="month-usual">usual by today {formatRand(pace.usualByTodayCents, { whole: true })}</span>
        <span>{formatRand(pace.usualMonthCents, { whole: true })} month</span>
      </div>
    </section>
  );
}
