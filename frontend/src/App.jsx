import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import KategoriPage from './pages/KategoriPage.jsx';
import LokasiPage from './pages/LokasiPage.jsx';
import TeknisiPage from './pages/TeknisiPage.jsx';
import SukuCadangPage from './pages/SukuCadangPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LaporanListPage from './pages/LaporanListPage.jsx';
import LaporanFormPage from './pages/LaporanFormPage.jsx';
import LaporanDetailPage from './pages/LaporanDetailPage.jsx';

const NAV_ITEMS = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: (
      <path d="M3.5 9.5L10 4l6.5 5.5v6a1 1 0 0 1-1 1h-3.5v-4.5h-4V16.5H4.5a1 1 0 0 1-1-1v-6z" />
    ),
  },
  {
    to: '/laporan',
    label: 'Laporan',
    icon: (
      <>
        <path d="M5 4.5h10a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z" />
        <path d="M7.5 8.5h5M7.5 11.5h3.5" />
      </>
    ),
  },
  {
    to: '/kategori',
    label: 'Kategori',
    icon: (
      <path d="M4 5.5h5v5H4v-5zM11 5.5h5v5h-5v-5zM4 12.5h5v4H4v-4zM11 12.5h5v4h-5v-4z" />
    ),
  },
  {
    to: '/lokasi',
    label: 'Lokasi',
    icon: (
      <>
        <path d="M10 17s5-4.3 5-8a5 5 0 1 0-10 0c0 3.7 5 8 5 8z" />
        <circle cx="10" cy="9" r="1.5" />
      </>
    ),
  },
  {
    to: '/teknisi',
    label: 'Teknisi',
    icon: (
      <>
        <circle cx="10" cy="7" r="2.75" />
        <path d="M4.5 16.5a5.5 5.5 0 0 1 11 0" />
      </>
    ),
  },
  {
    to: '/suku-cadang',
    label: 'Suku Cadang',
    icon: (
      <path d="M10 3.5l6 3.2v6.6l-6 3.2-6-3.2V6.7l6-3.2zM4 6.7l6 3.3 6-3.3M10 10v6.5" />
    ),
  },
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
        className="flex items-center gap-2.5 rounded-full border border-hairline bg-surface py-1 pl-1.5 pr-3 text-left transition-colors hover:bg-subtle"
      >
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-white">
          {getInitials(activeUser?.nama)}
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block text-[13px] font-medium text-ink">
            {activeUser?.nama || 'Pilih akun'}
          </span>
          <span className="block text-[11px] text-ink-muted">
            {ROLE_LABEL[activeUser?.role] || activeUser?.role}
          </span>
        </span>
        <svg
          viewBox="0 0 20 20"
          className={`h-4 w-4 text-ink-muted transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M5.5 7.5L10 12l4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Daftar akun pengguna"
          className="surface-card absolute right-0 z-50 mt-2 w-72 p-1.5 shadow-2xl"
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
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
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
                    <p className="truncate text-[13px] font-medium">{u.nama}</p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {ROLE_LABEL[u.role] || u.role}
                    </p>
                  </div>
                </div>
                {isSelected && (
                  <svg
                    viewBox="0 0 20 20"
                    className="h-4 w-4 shrink-0 text-accent-ink"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M4.5 10.5l3.5 3.5 7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Navbar() {
  const { users, activeUser, setActiveUser, loading, error } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-2.5 rounded-xl">
            <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
              <circle cx="16" cy="16" r="15" style={{ fill: 'var(--accent)' }} />
              <circle cx="16" cy="16" r="7.5" stroke="white" strokeWidth="2.2" strokeOpacity="0.92" />
              <circle cx="19" cy="13" r="2.2" style={{ fill: 'var(--teal-accent)' }} />
            </svg>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-bold tracking-tight text-ink">myITS</span>
              <span className="text-[15px] font-medium tracking-tight text-ink-muted">
                Facility
              </span>
            </div>
          </Link>

          <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-accent-soft text-accent-ink'
                      : 'text-ink-muted hover:bg-subtle hover:text-ink'
                  }`
                }
              >
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {item.icon}
                </svg>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            {theme === 'dark' ? (
              <svg viewBox="0 0 20 20" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="10" cy="10" r="3.5" />
                <path d="M10 2v2M10 16v2M3.9 3.9l1.4 1.4M14.7 14.7l1.4 1.4M2 10h2M16 10h2M3.9 16.1l1.4-1.4M14.7 5.3l1.4-1.4" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M16.5 11.8A6.5 6.5 0 0 1 8.2 3.5a6.5 6.5 0 1 0 8.3 8.3z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>

          {loading ? (
            <span className="rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-xs text-ink-muted">
              Memuat akun...
            </span>
          ) : error ? (
            <span className="rounded-full bg-danger-soft px-3.5 py-1.5 text-xs text-danger">
              Gagal memuat akun
            </span>
          ) : (
            <RoleSwitcher users={users} activeUser={activeUser} setActiveUser={setActiveUser} />
          )}
        </div>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col bg-canvas text-ink">
            <Navbar />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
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
            <footer className="border-t border-hairline py-5 text-center text-xs text-ink-muted">
              © 2026 Institut Teknologi Sepuluh Nopember — Campus Facility Care (Kelompok 3)
            </footer>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
