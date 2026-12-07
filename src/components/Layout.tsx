import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useNow } from '../hooks/useNow';
import { stashOrder, strainLook } from '../lib/foil';
import { applyHue, readHue } from '../lib/hue';
import { TZ } from '../lib/timezone';
import { useData } from '../store/DataContext';

const links = [
  { to: '/', label: 'Tonight', end: true },
  { to: '/stashes', label: 'Strains' },
  { to: '/history', label: 'Trends' },
  { to: '/settings', label: 'You' },
] as const;

const chipFmt = new Intl.DateTimeFormat('en-ZA', {
  timeZone: TZ,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

export function Layout() {
  const [now] = useNow();
  const { data } = useData();

  useEffect(() => {
    applyHue(readHue());
  }, []);

  // the whole app takes its colours from the stash you're on (or the last one)
  const current =
    data.stashes.find((s) => s.id === data.activeStashId && !s.finishedAt) ??
    [...data.stashes].sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt))[0];
  const paletteKey = current ? `${current.name}|${stashOrder(data.stashes, current.id)}` : '';
  useEffect(() => {
    const root = document.documentElement.style;
    if (!paletteKey) {
      ['--c1', '--c2', '--c3'].forEach((k) => root.removeProperty(k));
      return;
    }
    const [name, order] = paletteKey.split('|');
    const [c1, c2, c3] = strainLook(name!, Number(order)).palette;
    root.setProperty('--c1', c1);
    root.setProperty('--c2', c2);
    root.setProperty('--c3', c3);
  }, [paletteKey]);

  return (
    <div className="shell">
      <div className="ambient" aria-hidden="true" />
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
        <span className="chip px">{chipFmt.format(now).replace(',', '')}</span>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
