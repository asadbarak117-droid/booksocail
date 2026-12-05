import { Bell, BookOpen, Heart, Home, LogOut, Search, UserRound } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';

type AppShellProps = {
  children: ReactNode;
  readerName: string;
  isAuthenticated: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onLogout: () => void;
};

const navigation = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/favorite', label: 'Favorite', icon: Heart },
  { to: '/dashboard', label: 'Dashboard', icon: UserRound },
];

export default function AppShell({ children, readerName, isAuthenticated, query, onQueryChange, onLogout }: AppShellProps) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand-lockup" to="/home" aria-label="BOOKSCIAL home">
          <span className="brand-symbol"><BookOpen size={21} strokeWidth={1.8} /></span>
          <span className="brand-name">BOOKSCIAL<span>READERS’ COMMON</span></span>
        </NavLink>

        <div className="sidebar-section-label">YOUR LIBRARY</div>
        <nav className="primary-navigation" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-note">
          <span className="sidebar-note-spark">✳</span>
          <p>Good books grow<br />better in good company.</p>
          <span className="sidebar-note-caption">A NOTE TO OUR READERS</span>
        </div>

        {isAuthenticated && <button className="sidebar-account" onClick={onLogout}>
          <span className="avatar avatar-you">{readerName.slice(0, 1).toUpperCase()}</span>
          <span className="account-copy"><strong>{readerName}</strong><small>Reader profile</small></span>
          <LogOut size={16} />
        </button>}
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand"><BookOpen size={19} /><span>BOOKSCIAL</span></div>
          <label className="global-search">
            <Search size={17} />
            <input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Find a book, author, or reader" aria-label="Search books and readers" />
            <kbd>⌘ K</kbd>
          </label>
          <div className="topbar-actions">
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={19} /><span /></button>
            <span className="topbar-divider" />
            {isAuthenticated && <button className="topbar-reader" type="button" onClick={onLogout} aria-label={`Sign out, ${readerName}`}><span className="avatar avatar-you">{readerName.slice(0, 1).toUpperCase()}</span><span>{readerName}</span></button>}
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>

      <nav className="mobile-navigation" aria-label="Main navigation">
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
            <Icon size={20} strokeWidth={1.8} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
