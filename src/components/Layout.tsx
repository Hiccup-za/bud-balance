import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useNow } from '../hooks/useNow';
import { applyHue, readHue } from '../lib/hue';
import { TZ } from '../lib/timezone';
import { TripBackground } from './TripBackground';

const links = [
  { to: '/', label: 'Tonight', end: true },
  { to: '/stashes', label: 'Strains' },
  { to: '/history', label: 'Trends' },
  { to: '/settings', label: 'You' },
] as const;

const chipFmt = new Intl.DateTimeFormat('en-ZA', {
  timeZone: TZ,
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
});

/** "Mon 07.12" */
function chipDate(d: Date): string {
  const parts = chipFmt.formatToParts(d);
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('weekday')} ${get('day')}.${get('month')}`;
}

export function Layout() {
  const [now] = useNow();

  useEffect(() => {
    applyHue(readHue());
  }, []);

  return (
    <div className="shell">
      <TripBackground />
      <header className="topbar">
        <NavLink to="/" className="wordmark" aria-label="Bud Balance home">
          bud balance
        </NavLink>
        <nav className="nav" aria-label="Main">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={'end' in l ? l.end : undefined}
              viewTransition
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              <span className="px">{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <span className="chip px">{chipDate(now)}</span>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
