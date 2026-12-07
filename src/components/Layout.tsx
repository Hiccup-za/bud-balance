import { NavLink, Outlet } from 'react-router-dom';
import { TabIcon } from './TabIcon';

const links = [
  { to: '/', label: 'Home', icon: 'home' as const, end: true },
  { to: '/stashes', label: 'Stashes', icon: 'stashes' as const },
  { to: '/history', label: 'History', icon: 'history' as const },
  { to: '/settings', label: 'Settings', icon: 'settings' as const },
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
            <TabIcon name={l.icon} />
            <span>{l.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}