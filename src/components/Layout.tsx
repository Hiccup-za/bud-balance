import { NavLink, Outlet } from 'react-router-dom';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/stashes', label: 'Stashes' },
  { to: '/history', label: 'History' },
  { to: '/settings', label: 'Settings' },
] as const;

export function Layout() {
  return (
    <div className="shell">
      <main className="main">
        <Outlet />
      </main>
      <nav className="tab-bar" aria-label="Main" data-testid="tab-bar">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={'end' in l ? l.end : undefined}
            className={({ isActive }) => (isActive ? 'tab active' : 'tab')}
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}