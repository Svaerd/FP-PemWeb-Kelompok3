import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../lib/api.js';

const STATUS_BADGE = {
  Dilaporkan: 'bg-sky-100 text-sky-800',
  Ditugaskan: 'bg-indigo-100 text-indigo-800',
  Dikerjakan: 'bg-amber-100 text-amber-800',
  Selesai: 'bg-emerald-100 text-emerald-800',
  Ditolak: 'bg-rose-100 text-rose-800',
  Duplikat: 'bg-purple-100 text-purple-800',
};

export default function DashboardPage() {
  const { activeUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchRingkasan = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const res = await apiFetch('/api/dashboard/ringkasan');
      setData(res);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Gagal memuat data dashboard');
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!activeUser) return;

    let cancelled = false;

    async function loadInitial() {
      if (!cancelled) {
        await fetchRingkasan(true);
      }
    }

    loadInitial();

    const intervalId = setInterval(() => {
      if (!cancelled) {
        fetchRingkasan(false);
      }
    }, 8000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [activeUser, fetchRingkasan]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-lg bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="font-medium text-rose-800">{error}</p>
        <button
          type="button"
          onClick={() => fetchRingkasan(true)}
          className="mt-3 rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const totalLaporan = data?.total_laporan ?? 0;
  const perStatus = data?.per_status ?? [];
  const perKategori = data?.per_kategori ?? [];
  const terlambat = data?.terlambat ?? { jumlah: 0, daftar: [] };
  const stokMenipis = data?.stok_menipis ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Monitoring</h1>
          <p className="text-sm text-slate-500">
            Pemantauan laporan kerusakan fasilitas dan stok suku cadang (auto-refresh 8 detik).
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live • 8s
          </span>
          {lastUpdated && (
            <span>Diperbarui {lastUpdated.toLocaleTimeString('id-ID')}</span>
          )}
        </div>
      </div>

      {/* Banner error jika polling gagal sementara */}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          <span>Gagal memperbarui data: {error}</span>
          <button
            type="button"
            onClick={() => fetchRingkasan(false)}
            className="font-medium underline"
          >
            Muat ulang
          </button>
        </div>
      )}

      {/* 4 Kartu KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-slate-500">Total Laporan</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalLaporan}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-slate-500">Terlambat SLA</p>
          <p className="mt-2 text-3xl font-bold text-rose-600">{terlambat.jumlah}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-slate-500">Rata-rata Selesai</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {data?.rata_rata_waktu_selesai_jam ?? 0}{' '}
            <span className="text-sm font-normal text-slate-500">jam</span>
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-slate-500">Tepat Waktu</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {data?.persentase_tepat_waktu ?? 0}%
          </p>
        </div>
      </div>

      {/* Rekap Status & Kategori */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Laporan per Status</h2>
          {perStatus.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Belum ada data status laporan.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {perStatus.map((item) => (
                <div key={item.status} className="flex items-center justify-between text-sm">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      STATUS_BADGE[item.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.status}
                  </span>
                  <span className="font-semibold text-slate-900">{item.jumlah}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Laporan per Kategori</h2>
          {perKategori.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Belum ada data kategori.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {perKategori.map((kat) => {
                const persen =
                  totalLaporan > 0 ? Math.round((kat.jumlah / totalLaporan) * 100) : 0;
                return (
                  <div key={kat.kategori_id} className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-700">{kat.nama}</span>
                      <span className="font-semibold text-slate-900">{kat.jumlah}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-sky-600"
                        style={{ width: `${persen}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Daftar Laporan Terlambat & Peringatan Stok Menipis */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Laporan Melewati Tenggat SLA
            </h2>
            <Link to="/laporan" className="text-xs font-medium text-sky-600 hover:underline">
              Lihat semua
            </Link>
          </div>
          {terlambat.daftar.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Tidak ada laporan yang terlambat saat ini.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {terlambat.daftar.map((lap) => (
                <li key={lap.id} className="py-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/laporan/${lap.id}`}
                      className="font-medium text-slate-900 hover:text-sky-600"
                    >
                      #{lap.id} {lap.judul}
                    </Link>
                    <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">
                      {lap.prioritas}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {lap.kategori?.nama} • {lap.lokasi?.gedung} ({lap.lokasi?.ruang}) • Status:{' '}
                    {lap.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Peringatan Stok Suku Cadang Menipis
            </h2>
            <Link to="/suku-cadang" className="text-xs font-medium text-sky-600 hover:underline">
              Kelola stok
            </Link>
          </div>
          {stokMenipis.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Semua stok suku cadang masih di atas batas minimum.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {stokMenipis.map((sc) => (
                <li key={sc.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{sc.nama}</p>
                    <p className="text-xs text-slate-500">Stok minimum: {sc.stok_minimum}</p>
                  </div>
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                    Sisa {sc.stok}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}