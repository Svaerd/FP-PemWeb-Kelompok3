import { useEffect, useRef, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import {
  IconCategory,
  IconCheck,
  IconChevronDown,
  IconClose,
  IconDashboard,
  IconLocation,
  IconMenu,
  IconMoon,
  IconParts,
  IconReport,
  IconSun,
  IconTechnician,
} from './components/Icons.jsx';
import KategoriPage from './pages/KategoriPage.jsx';
import LokasiPage from './pages/LokasiPage.jsx';
import TeknisiPage from './pages/TeknisiPage.jsx';
import SukuCadangPage from './pages/SukuCadangPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LaporanListPage from './pages/LaporanListPage.jsx';
import LaporanFormPage from './pages/LaporanFormPage.jsx';
import LaporanDetailPage from './pages/LaporanDetailPage.jsx';

const OPERASIONAL_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: IconDashboard },
  { to: '/laporan', label: 'Laporan', icon: IconReport },
];

const MASTER_ITEMS = [
  { to: '/kategori', label: 'Kategori', icon: IconCategory },
  { to: '/lokasi', label: 'Lokasi', icon: IconLocation },
  { to: '/teknisi', label: 'Teknisi', icon: IconTechnician },
  { to: '/suku-cadang', label: 'Suku Cadang', icon: IconParts },
];

const ROLE_LABEL = {
  PELAPOR: 'Pelapor',
  ADMIN: 'Admin',
  TEKNISI: 'Teknisi',
};

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function getPageTitle(pathname) {
  if (pathname.startsWith('/dashboard')) return 'Dashboard';
  if (pathname === '/laporan/baru') return 'Buat Laporan Baru';
  if (/^\/laporan\/[^/]+\/edit/.test(pathname)) return 'Ubah Laporan';
  if (/^\/laporan\/[^/]+/.test(pathname)) return 'Detail Laporan';
  if (pathname.startsWith('/laporan')) return 'Daftar Laporan';
  if (pathname.startsWith('/kategori')) return 'Master Kategori';
  if (pathname.startsWith('/lokasi')) return 'Master Lokasi';
  if (pathname.startsWith('/teknisi')) return 'Master Teknisi';
  if (pathname.startsWith('/suku-cadang')) return 'Master Suku Cadang';
  return 'myITS Facility';
}

function RoleSwitcher({ users, activeUser, setActiveUser }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Pilih pengguna aktif"
        className="inline-flex h-9 items-center gap-2 rounded-md border border-hairline bg-surface px-2.5 text-left transition-colors hover:bg-subtle active:scale-[0.98]"
      >
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-white">
          {getInitials(activeUser?.nama)}
        </span>
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <span className="max-w-[130px] truncate text-xs font-medium text-ink">
            {activeUser?.nama || 'Pilih akun'}
          </span>
          <span className="text-xs text-ink-muted">
            {ROLE_LABEL[activeUser?.role] || activeUser?.role}
          </span>
        </span>
        <IconChevronDown
          className={`h-3.5 w-3.5 text-ink-muted transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Daftar akun pengguna"
          className="surface-card absolute right-0 z-50 mt-2 w-72 p-1.5 shadow-xl"
        >
          {users.map((u) => {
            const isSelected = u.id === activeUser?.id;
            return (
              <button
                key={u.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setActiveUser(u);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors ${
                  isSelected ? 'bg-accent-soft text-accent-ink' : 'text-ink hover:bg-subtle'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      isSelected ? 'bg-accent text-white' : 'bg-subtle text-ink-secondary'
                    }`}
                  >
                    {getInitials(u.nama)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{u.nama}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {ROLE_LABEL[u.role] || u.role}
                    </p>
                  </div>
                </div>
                {isSelected && <IconCheck className="h-4 w-4 shrink-0 text-accent-ink" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SidebarNav({ isAdmin, onNavigate }) {
  function renderLink(item) {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
            isActive
              ? 'bg-accent-soft text-accent-ink'
              : 'text-ink-muted hover:bg-subtle hover:text-ink'
          }`
        }
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{item.label}</span>
      </NavLink>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-hairline px-4">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-md"
        >
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent font-mono text-[11px] font-bold tracking-tight text-white">
            ITS
          </span>
          <span className="flex items-baseline gap-1">
            <span className="text-sm font-bold tracking-tight text-ink">myITS</span>
            <span className="text-sm font-medium tracking-tight text-ink-muted">Facility</span>
          </span>
        </Link>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div>
          <p className="px-3 text-xs font-medium text-ink-muted">Operasional</p>
          <div className="mt-1.5 space-y-1">{OPERASIONAL_ITEMS.map(renderLink)}</div>
        </div>

        <div>
          <div className="flex items-center justify-between px-3">
            <p className="text-xs font-medium text-ink-muted">Data Master</p>
            {!isAdmin && (
              <span className="text-xs text-ink-muted">
                Baca saja
              </span>
            )}
          </div>
          <div className="mt-1.5 space-y-1">{MASTER_ITEMS.map(renderLink)}</div>
        </div>
      </nav>
    </div>
  );
}

function AppShell() {
  const { users, activeUser, setActiveUser, loading, error } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = activeUser?.role === 'ADMIN';
  const pageTitle = getPageTitle(location.pathname);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    function handleEscape(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileOpen]);

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-hairline lg:bg-surface">
        <SidebarNav isAdmin={isAdmin} />
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-hairline bg-surface shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-3 rounded-md p-1.5 text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              <IconClose className="h-4 w-4" />
            </button>
            <SidebarNav isAdmin={isAdmin} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-h-[100dvh] flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-hairline bg-canvas/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface text-ink-secondary transition-colors hover:bg-subtle hover:text-ink lg:hidden"
            >
              <IconMenu className="h-4 w-4" />
            </button>
            <span className="truncate text-sm font-semibold text-ink lg:hidden">{pageTitle}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-hairline bg-surface text-ink-muted transition-colors hover:bg-subtle hover:text-ink active:scale-[0.98]"
            >
              {theme === 'dark' ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
            </button>

            {loading ? (
              <span className="inline-flex h-9 items-center rounded-md border border-hairline bg-surface px-3 text-xs text-ink-muted">
                Memuat akun...
              </span>
            ) : error ? (
              <span className="inline-flex h-9 items-center rounded-md bg-danger-soft px-3 text-xs text-danger">
                Gagal memuat akun
              </span>
            ) : (
              <RoleSwitcher
                users={users}
                activeUser={activeUser}
                setActiveUser={setActiveUser}
              />
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/laporan" element={<LaporanListPage />} />
            <Route path="/laporan/baru" element={<LaporanFormPage />} />
            <Route path="/laporan/:id" element={<LaporanDetailPage />} />
            <Route path="/laporan/:id/edit" element={<LaporanFormPage />} />
            <Route path="/kategori" element={<KategoriPage />} />
            <Route path="/lokasi" element={<LokasiPage />} />
            <Route path="/teknisi" element={<TeknisiPage />} />
            <Route path="/suku-cadang" element={<SukuCadangPage />} />
          </Routes>
        </main>

        <footer className="border-t border-hairline px-4 py-4 text-center text-xs text-ink-muted">
          © 2026 Institut Teknologi Sepuluh Nopember - Campus Facility Care (Kelompok 3)
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
