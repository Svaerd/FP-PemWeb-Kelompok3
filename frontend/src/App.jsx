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

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function Navbar() {
  const { users, activeUser, setActiveUser, loading, error } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-900/[0.06] bg-[#F3F6FA]/85 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0B0D10]/85">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-6">
          <Link
            to="/dashboard"
            className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0165B9]"
          >
            <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="myits-emblem" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#0165B9" />
                  <stop offset="100%" stopColor="#16A394" />
                </linearGradient>
              </defs>
              <circle cx="16" cy="16" r="15" fill="url(#myits-emblem)" />
              <circle cx="16" cy="16" r="7.5" stroke="white" strokeWidth="2.2" strokeOpacity="0.92" />
              <circle cx="19" cy="13" r="2.2" fill="#38BDF8" />
            </svg>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-white">
                myITS
              </span>
              <span className="text-[15px] font-medium tracking-tight text-slate-500 dark:text-slate-400">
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
                  `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0165B9] ${
                    isActive
                      ? 'bg-[#0165B9]/10 text-[#0165B9] dark:bg-[#0B3B60]/90 dark:text-sky-300'
                      : 'text-slate-600 hover:bg-slate-900/[0.04] hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100'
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-900/[0.05] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0165B9] dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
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
            <span className="rounded-full bg-white px-3.5 py-1.5 text-xs text-slate-400 ring-1 ring-slate-900/[0.06] dark:bg-[#16191F] dark:ring-white/[0.07]">
              Memuat akun...
            </span>
          ) : error ? (
            <span className="rounded-full bg-rose-500/10 px-3.5 py-1.5 text-xs text-rose-600 ring-1 ring-rose-500/25 dark:text-rose-400">
              Gagal memuat akun
            </span>
          ) : (
            <div className="flex items-center gap-2 rounded-full bg-white py-1 pl-1.5 pr-3 ring-1 ring-slate-900/[0.07] dark:bg-[#16191F] dark:ring-white/[0.08]">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0165B9] to-[#4F46E5] text-[11px] font-semibold text-white">
                {getInitials(activeUser?.nama)}
              </span>
              <select
                aria-label="Pilih pengguna aktif"
                className="bg-transparent text-[13px] font-medium text-[#0F172A] focus:outline-none dark:text-slate-100"
                value={activeUser?.id || ''}
                onChange={(e) => {
                  const selected = users.find((u) => u.id === Number(e.target.value));
                  if (selected) setActiveUser(selected);
                }}
              >
                {users.map((u) => (
                  <option
                    key={u.id}
                    value={u.id}
                    className="bg-white text-[#0F172A] dark:bg-[#14171D] dark:text-[#F1F5F9]"
                  >
                    {u.nama} ({u.role})
                  </option>
                ))}
              </select>
            </div>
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
          <div className="flex min-h-screen flex-col bg-[#F3F6FA] text-[#0F172A] dark:bg-[#0B0D10] dark:text-[#F1F5F9]">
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
            <footer className="border-t border-slate-900/[0.06] py-5 text-center text-xs text-slate-500 dark:border-white/[0.06] dark:text-slate-500">
              © 2026 Institut Teknologi Sepuluh Nopember — Campus Facility Care (Kelompok 3)
            </footer>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
