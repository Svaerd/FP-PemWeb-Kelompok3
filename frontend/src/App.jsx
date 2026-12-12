import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import KategoriPage from './pages/KategoriPage.jsx';
import LokasiPage from './pages/LokasiPage.jsx';
import TeknisiPage from './pages/TeknisiPage.jsx';
import SukuCadangPage from './pages/SukuCadangPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

function Navbar() {
  const { users, activeUser, setActiveUser, loading, error } = useAuth();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="text-lg font-bold text-slate-900">
            Campus Facility Care
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-600">
            <Link to="/dashboard" className="hover:text-slate-900">Dashboard</Link>
            <Link to="/laporan" className="hover:text-slate-900">Laporan</Link>
            <Link to="/kategori" className="hover:text-slate-900">Kategori</Link>
            <Link to="/lokasi" className="hover:text-slate-900">Lokasi</Link>
            <Link to="/teknisi" className="hover:text-slate-900">Teknisi</Link>
            <Link to="/suku-cadang" className="hover:text-slate-900">Suku Cadang</Link>
          </nav>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">Peran aktif:</span>
          {loading ? (
            <span className="text-slate-400">Memuat...</span>
          ) : error ? (
            <span className="text-rose-600">Gagal memuat akun</span>
          ) : (
            <select
              aria-label="Pilih pengguna aktif"
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              value={activeUser?.id || ''}
              onChange={(e) => {
                const selected = users.find((u) => u.id === Number(e.target.value));
                if (selected) setActiveUser(selected);
              }}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama} ({u.role})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </header>
  );
}

function PlaceholderPage({ title, owner }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
      <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">Kerangka Tahap 0 — siap dikerjakan oleh {owner}.</p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50">
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-6">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/dashboard" element={<PlaceholderPage title="Dashboard Monitoring" owner="Anggota 4" />} />
              <Route path="/laporan" element={<PlaceholderPage title="Daftar Laporan" owner="Anggota 2" />} />
              <Route path="/laporan/baru" element={<PlaceholderPage title="Buat Laporan Baru" owner="Anggota 2" />} />
              <Route path="/laporan/:id" element={<PlaceholderPage title="Detail Laporan" owner="Anggota 2, 3 & 4" />} />
              <Route path="/laporan/:id/edit" element={<PlaceholderPage title="Edit Laporan" owner="Anggota 2" />} />
              <Route path="/kategori" element={<KategoriPage />} />
              <Route path="/lokasi" element={<LokasiPage />} />
              <Route path="/teknisi" element={<TeknisiPage />} />
              <Route path="/suku-cadang" element={<SukuCadangPage />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
