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
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/laporan', label: 'Laporan' },
  { to: '/kategori', label: 'Kategori' },
  { to: '/lokasi', label: 'Lokasi' },
  { to: '/teknisi', label: 'Teknisi' },
  { to: '/suku-cadang', label: 'Suku Cadang' },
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
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-md dark:border-[#232933] dark:bg-[#0D1015]/90">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-5">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0165B9]"
          >
            <svg
              viewBox="0 0 32 32"
              className="h-8 w-8 shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <rect width="32" height="32" rx="8" fill="#0165B9" />
              <path
                d="M16 6.5L23.5 11v10L16 25.5 8.5 21V11L16 6.5z"
                stroke="#FFFFFF"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="16" r="3" fill="#16A394" />
            </svg>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Campus Facility Care
              </span>
              <span className="block text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                myITS Sarana Portal
              </span>
            </div>
          </Link>

          <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0165B9] ${
                    isActive
                      ? 'border-sky-200 bg-sky-50 text-[#0165B9] dark:border-sky-500/25 dark:bg-[#0B3B60]/80 dark:text-sky-300'
                      : 'border-transparent text-[#475569] hover:bg-slate-100 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#1C212A] dark:hover:text-[#F1F5F9]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 text-sm">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] transition-colors hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0165B9] dark:border-[#232933] dark:bg-[#13171D] dark:text-[#94A3B8] dark:hover:bg-[#1C212A] dark:hover:text-[#F1F5F9]"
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
            <span className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#64748B] dark:border-[#232933] dark:text-[#94A3B8]">
              Memuat akun...
            </span>
          ) : error ? (
            <span className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
              Gagal memuat akun
            </span>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 dark:border-[#232933] dark:bg-[#13171D]">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0165B9] text-xs font-semibold text-white">
                {getInitials(activeUser?.nama)}
              </span>
              <select
                aria-label="Pilih pengguna aktif"
                className="bg-transparent pr-1 text-sm font-medium text-[#0F172A] focus:outline-none dark:text-[#F1F5F9]"
                value={activeUser?.id || ''}
                onChange={(e) => {
                  const selected = users.find((u) => u.id === Number(e.target.value));
                  if (selected) setActiveUser(selected);
                }}
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id} className="bg-white text-[#0F172A] dark:bg-[#13171D] dark:text-[#F1F5F9]">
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
          <div className="flex min-h-screen flex-col bg-[#F4F7FA] text-[#0F172A] dark:bg-[#090B0E] dark:text-[#F1F5F9]">
            <Navbar />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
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
            <footer className="border-t border-[#E2E8F0] py-4 text-center text-xs text-[#64748B] dark:border-[#232933] dark:text-[#94A3B8]">
              © 2026 Campus Facility Care — Kelompok 3 PemWeb ITS
            </footer>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
