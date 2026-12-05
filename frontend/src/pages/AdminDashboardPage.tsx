import { useEffect, useState } from 'react';
import { Activity, Ban, BookOpen, Check, ChevronLeft, ChevronRight, Clock3, LayoutDashboard, LibraryBig, LogOut, Menu, Search, Settings, ShieldCheck, Users, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { apiRequest, getApiErrorMessage } from '../services/api';

type Section = 'overview' | 'users' | 'books' | 'moderation' | 'settings';
type Stats = { totalUsers: number; totalBooks: number; pendingModeration: number };
type Pagination = { page: number; limit: number; total: number; pages: number };
type AdminUser = { id: string; name: string; email: string; role: 'USER' | 'ADMIN'; isDisabled: boolean; createdAt: string };
type AdminBook = { id: string; title: string; author: string; category: string; rightsStatus: string; createdAt: string; owner: { name: string; email: string } };
type ListResponse<T, K extends string> = { [key in K]: T[] } & { pagination: Pagination };

const navigation: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'moderation', label: 'Moderation', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const sectionCopy: Record<Section, { title: string; description: string }> = {
  overview: { title: 'Overview', description: 'A quick look at the BOOKSCIAL community.' },
  users: { title: 'Users', description: 'Manage reader accounts and access.' },
  books: { title: 'Books', description: 'Review the books in your library.' },
  moderation: { title: 'Moderation', description: 'Review books waiting for rights approval.' },
  settings: { title: 'Settings', description: 'Your administrator account and dashboard access.' },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value));
}

function statusLabel(status: string) {
  return status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState<Section>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [books, setBooks] = useState<AdminBook[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [completedRequest, setCompletedRequest] = useState('');
  const requestKey = `${section}:${page}:${search}:${reloadKey}`;
  const isLoading = section !== 'settings' && completedRequest !== requestKey;

  useEffect(() => {
    let active = true;
    if (section === 'settings') return () => { active = false; };
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (search.trim()) params.set('q', search.trim());
    const task = section === 'overview'
      ? apiRequest<Stats>({ method: 'GET', url: '/admin/stats' }).then((value) => { if (active) setStats(value); })
      : section === 'users'
        ? apiRequest<ListResponse<AdminUser, 'users'>>({ method: 'GET', url: `/admin/users?${params}` }).then((value) => { if (active) { setUsers(value.users); setPagination(value.pagination); } })
        : apiRequest<ListResponse<AdminBook, 'books'>>({ method: 'GET', url: `/admin/books?${params}${section === 'moderation' ? '&rightsStatus=PENDING_REVIEW' : '&rightsStatus=ALL'}` }).then((value) => { if (active) { setBooks(value.books); setPagination(value.pagination); } });
    void task.catch((requestError: unknown) => { if (active) setError(getApiErrorMessage(requestError, 'This section could not be loaded.')); })
      .finally(() => { if (active) setCompletedRequest(requestKey); });
    return () => { active = false; };
  }, [section, page, search, reloadKey, requestKey]);

  function changeSection(value: Section) {
    setSection(value);
    setSearch('');
    setPage(1);
    setError('');
    setSidebarOpen(false);
  }

  async function updateUserStatus(target: AdminUser) {
    const disabled = !target.isDisabled;
    if (disabled && target.id === user?.id) return;
    setBusyId(target.id);
    setError('');
    try {
      await apiRequest({ method: 'PATCH', url: `/admin/users/${encodeURIComponent(target.id)}/status`, data: { disabled } });
      setReloadKey((value) => value + 1);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The account status could not be updated.'));
    } finally {
      setBusyId(null);
    }
  }

  async function updateBookStatus(book: AdminBook, rightsStatus: string) {
    setBusyId(book.id);
    setError('');
    try {
      await apiRequest({ method: 'PATCH', url: `/admin/books/${encodeURIComponent(book.id)}/rights`, data: { rightsStatus } });
      setReloadKey((value) => value + 1);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The book status could not be updated.'));
    } finally {
      setBusyId(null);
    }
  }

  async function signOut() {
    await logout();
    navigate('/login', { replace: true });
  }

  const copy = sectionCopy[section];

  return (
    <div className="admin-layout">
      <button className={`admin-backdrop ${sidebarOpen ? 'is-visible' : ''}`} onClick={() => setSidebarOpen(false)} aria-label="Close navigation" tabIndex={sidebarOpen ? 0 : -1} />
      <aside className={`admin-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="admin-brand"><span className="admin-brand-icon"><BookOpen size={20} /></span><span>BOOKSCIAL<small>ADMINISTRATION</small></span><button className="admin-close-menu" onClick={() => setSidebarOpen(false)} aria-label="Close menu"><X size={20} /></button></div>
        <div className="admin-nav-label">WORKSPACE</div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {navigation.map(({ id, label, icon: Icon }) => <button key={id} className={`admin-nav-item ${section === id ? 'active' : ''}`} onClick={() => changeSection(id)} aria-current={section === id ? 'page' : undefined}><Icon size={18} /><span>{label}</span>{id === 'moderation' && stats?.pendingModeration ? <span className="admin-nav-count">{stats.pendingModeration}</span> : null}</button>)}
        </nav>
        <div className="admin-sidebar-bottom"><div className="admin-user-chip"><span className="admin-avatar">{user?.name.slice(0, 1).toUpperCase() ?? 'A'}</span><span><strong>{user?.name}</strong><small>Administrator</small></span></div><button className="admin-logout" onClick={() => void signOut()}><LogOut size={17} /><span>Log out</span></button></div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar"><button className="admin-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={21} /></button><div className="admin-breadcrumb">BOOKSCIAL <span>/</span> ADMIN</div><div className="admin-topbar-user"><span className="admin-status-dot" />Admin access</div></header>
        <div className="admin-content">
          <div className="admin-page-heading"><div><span className="admin-eyebrow">ADMIN WORKSPACE</span><h1>{copy.title}</h1><p>{copy.description}</p></div>{section !== 'overview' && section !== 'settings' && <label className="admin-search"><Search size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); setError(''); }} placeholder={section === 'users' ? 'Search name or email' : 'Search title or author'} aria-label="Search this section" /></label>}</div>

          {error && <div className="admin-alert" role="alert">{error}</div>}
          {isLoading && <div className="admin-loading" role="status">Loading {section}…</div>}

          {!isLoading && section === 'overview' && <>
            <section className="admin-stat-grid" aria-label="Community statistics">
              <StatCard icon={Users} label="Total users" value={stats?.totalUsers} tone="navy" />
              <StatCard icon={LibraryBig} label="Total books" value={stats?.totalBooks} tone="green" />
              <StatCard icon={Clock3} label="Pending moderation" value={stats?.pendingModeration} tone="burgundy" />
            </section>
            <section className="admin-welcome-card"><div className="admin-welcome-icon"><Activity size={22} /></div><div><span className="admin-eyebrow">COMMUNITY AT A GLANCE</span><h2>A thoughtful library starts with good care.</h2><p>Review new submissions, support readers, and keep the BOOKSCIAL community welcoming.</p></div><button onClick={() => changeSection('moderation')}>Review submissions <ChevronRight size={16} /></button></section>
          </>}

          {!isLoading && section === 'users' && <section className="admin-panel"><PanelTitle title="Reader accounts" meta={pagination ? `${pagination.total} accounts` : ''} /><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reader</th><th>Role</th><th>Joined</th><th>Account</th><th><span className="sr-only">Action</span></th></tr></thead><tbody>{users.map((target) => <tr key={target.id}><td><strong>{target.name}</strong><small>{target.email}</small></td><td><span className={`admin-role-badge ${target.role === 'ADMIN' ? 'is-admin' : ''}`}>{target.role}</span></td><td>{formatDate(target.createdAt)}</td><td><span className={`admin-account-status ${target.isDisabled ? 'is-disabled' : ''}`}><i />{target.isDisabled ? 'Disabled' : 'Active'}</span></td><td><button className="admin-row-action" disabled={busyId === target.id || (target.id === user?.id && !target.isDisabled)} onClick={() => void updateUserStatus(target)}>{target.isDisabled ? <><Check size={14} /> Enable</> : <><Ban size={14} /> Disable</>}</button></td></tr>)}{users.length === 0 && <EmptyRow columns={5} message="No reader accounts found." />}</tbody></table></div><PaginationControls pagination={pagination} onPage={setPage} /></section>}

          {!isLoading && (section === 'books' || section === 'moderation') && <section className="admin-panel"><PanelTitle title={section === 'books' ? 'Library catalogue' : 'Awaiting review'} meta={pagination ? `${pagination.total} books` : ''} /><div className="admin-table-wrap"><table className="admin-table admin-books-table"><thead><tr><th>Book</th><th>Reader</th><th>Category</th><th>Rights status</th>{section === 'moderation' && <th>Review</th>}</tr></thead><tbody>{books.map((book) => <tr key={book.id}><td><strong>{book.title}</strong><small>by {book.author}</small></td><td><strong>{book.owner.name}</strong><small>{book.owner.email}</small></td><td>{book.category}</td><td><span className={`admin-book-status status-${book.rightsStatus.toLowerCase()}`}>{statusLabel(book.rightsStatus)}</span></td>{section === 'moderation' && <td><div className="admin-review-actions"><button aria-label={`Authorize ${book.title}`} title="Authorize" disabled={busyId === book.id} onClick={() => void updateBookStatus(book, 'AUTHORIZED')}><Check size={15} /></button><button aria-label={`Mark ${book.title} licensed`} title="Licensed" disabled={busyId === book.id} onClick={() => void updateBookStatus(book, 'LICENSED')}><ShieldCheck size={15} /></button><button aria-label={`Mark ${book.title} public domain`} title="Public domain" disabled={busyId === book.id} onClick={() => void updateBookStatus(book, 'PUBLIC_DOMAIN')}><BookOpen size={15} /></button><button aria-label={`Remove ${book.title}`} title="Remove" disabled={busyId === book.id} onClick={() => void updateBookStatus(book, 'REMOVED')}><Ban size={15} /></button></div></td>}</tr>)}{books.length === 0 && <EmptyRow columns={section === 'moderation' ? 5 : 4} message={section === 'moderation' ? 'There are no books waiting for review.' : 'No books found.'} />}</tbody></table></div><PaginationControls pagination={pagination} onPage={setPage} /></section>}

          {!isLoading && section === 'settings' && <section className="admin-panel admin-settings-panel"><PanelTitle title="Administrator profile" meta="Account" /><div className="admin-settings-profile"><span className="admin-settings-avatar">{user?.name.slice(0, 1).toUpperCase() ?? 'A'}</span><div><strong>{user?.name}</strong><span>{user?.email}</span></div><span className="admin-role-badge is-admin">ADMIN</span></div><div className="admin-settings-note"><ShieldCheck size={19} /><div><strong>Protected administrator access</strong><p>This workspace is restricted to accounts with the ADMIN role. Public registration and profile editing cannot grant admin privileges.</p></div></div></section>}
        </div>
      </main>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }: { icon: typeof Users; label: string; value?: number; tone: string }) {
  return <article className="admin-stat-card"><span className={`admin-stat-icon ${tone}`}><Icon size={20} /></span><span className="admin-stat-label">{label}</span><strong>{value?.toLocaleString() ?? '—'}</strong><small>BOOKSCIAL community</small></article>;
}

function PanelTitle({ title, meta }: { title: string; meta: string }) {
  return <div className="admin-panel-title"><h2>{title}</h2><span>{meta}</span></div>;
}

function EmptyRow({ columns, message }: { columns: number; message: string }) {
  return <tr><td colSpan={columns} className="admin-empty">{message}</td></tr>;
}

function PaginationControls({ pagination, onPage }: { pagination: Pagination | null; onPage: (value: number) => void }) {
  if (!pagination || pagination.pages < 2) return null;
  return <div className="admin-pagination"><span>Page {pagination.page} of {pagination.pages}</span><div><button disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)} aria-label="Previous page"><ChevronLeft size={17} /></button><button disabled={pagination.page >= pagination.pages} onClick={() => onPage(pagination.page + 1)} aria-label="Next page"><ChevronRight size={17} /></button></div></div>;
}
