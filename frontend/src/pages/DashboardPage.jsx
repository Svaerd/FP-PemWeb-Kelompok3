import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../lib/api.js';
import { PrioritasBadge, StatusBadge } from '../components/laporan/LaporanBadges.jsx';

const ROLE_INFO = {
  PELAPOR: {
    label: 'Pelapor • Mahasiswa / Staf',
    badge: 'bg-sky-500/10 text-[#0165B9] ring-1 ring-[#0165B9]/20 dark:text-sky-300 dark:ring-sky-400/25',
  },
  ADMIN: {
    label: 'Admin Sarana',
    badge: 'bg-indigo-500/10 text-indigo-700 ring-1 ring-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-400/25',
  },
  TEKNISI: {
    label: 'Teknisi Lapangan',
    badge: 'bg-teal-500/10 text-teal-700 ring-1 ring-teal-500/20 dark:text-teal-300 dark:ring-teal-400/25',
  },
};

const QUICK_APPS = [
  {
    to: '/laporan/baru',
    title: 'Buat Laporan',
    subtitle: 'Laporkan kerusakan baru',
    tint: 'bg-sky-500/15 text-[#0165B9] dark:text-sky-400',
    icon: <path d="M10 4.5v11M4.5 10h11" />,
  },
  {
    to: '/laporan',
    title: 'Daftar Laporan',
    subtitle: 'Cari, filter & pantau SLA',
    tint: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
    icon: (
      <>
        <path d="M5 4.5h10a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z" />
        <path d="M7.5 8.5h5M7.5 11.5h3.5" />
      </>
    ),
  },
  {
    to: '/kategori',
    title: 'Kategori',
    subtitle: 'Listrik, AC, Air, IT',
    tint: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400',
    icon: <path d="M4 5.5h5v5H4v-5zM11 5.5h5v5h-5v-5zM4 12.5h5v4H4v-4zM11 12.5h5v4h-5v-4z" />,
  },
  {
    to: '/lokasi',
    title: 'Lokasi Kampus',
    subtitle: 'Gedung, lantai & ruang',
    tint: 'bg-teal-500/15 text-teal-700 dark:text-teal-400',
    icon: (
      <>
        <path d="M10 17s5-4.3 5-8a5 5 0 1 0-10 0c0 3.7 5 8 5 8z" />
        <circle cx="10" cy="9" r="1.5" />
      </>
    ),
  },
  {
    to: '/teknisi',
    title: 'Teknisi',
    subtitle: 'Profil & kuota aktif',
    tint: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
    icon: (
      <>
        <circle cx="10" cy="7" r="2.75" />
        <path d="M4.5 16.5a5.5 5.5 0 0 1 11 0" />
      </>
    ),
  },
  {
    to: '/suku-cadang',
    title: 'Suku Cadang',
    subtitle: 'Inventaris & stok minimum',
    tint: 'bg-rose-500/15 text-rose-700 dark:text-rose-400',
    icon: <path d="M10 3.5l6 3.2v6.6l-6 3.2-6-3.2V6.7l6-3.2zM4 6.7l6 3.3 6-3.3M10 10v6.5" />,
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
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#14171D]" />
          <div className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#14171D]" />
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#14171D]" />
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className="h-36 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#14171D]" />
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#14171D]" />
          <div className="h-56 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#14171D]" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="surface-card p-8 text-center">
        <p className="font-medium text-rose-600 dark:text-rose-400">{error}</p>
        <button
          type="button"
          onClick={() => fetchRingkasan(true)}
          className="mt-4 rounded-full bg-[#0165B9] px-5 py-2 text-sm font-medium text-white transition-all hover:bg-[#0277D4] active:scale-[0.98]"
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
  const roleMeta = ROLE_INFO[activeUser?.role] || ROLE_INFO.PELAPOR;

  const now = new Date();
  const weekday = now.toLocaleDateString('id-ID', { weekday: 'long' });
  const fullDate = now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="animate-fade-up space-y-6">
      {error && (
        <div className="flex items-center justify-between rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-500/20 dark:text-rose-300">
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Kolom Kiri (8/12) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Signature myITS Ocean-Blue/Teal Hero Banner */}
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#004680] via-[#0165B9] to-[#129A90] p-6 text-white sm:p-7">
            <svg
              viewBox="0 0 600 260"
              className="pointer-events-none absolute -right-12 -top-10 h-72 w-auto opacity-30"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M420 20c55-22 120 12 135 72 16 62-28 128-92 142-62 14-126-34-142-94-15-58 38-96 99-120z"
                fill="#38BDF8"
                fillOpacity="0.45"
              />
              <path
                d="M190 190c70-48 168-30 220 28 38 42 40 96 10 132H140c-22-48-8-120 50-160z"
                fill="#2DD4BF"
                fillOpacity="0.35"
              />
            </svg>

            <div className="relative z-10 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-300" />
                  Live Monitoring • 8s
                </span>
                {lastUpdated && (
                  <span className="font-mono text-xs text-white/75">
                    Sync {lastUpdated.toLocaleTimeString('id-ID')}
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-[26px]">
                  Campus Facility Care
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-sky-100/90">
                  Platform terpadu pelaporan kerusakan, penugasan teknisi, dan kontrol suku cadang.
                  Saat ini tercatat{' '}
                  <span className="font-mono font-semibold text-white">{totalLaporan}</span> laporan
                  dengan{' '}
                  <span className="font-mono font-semibold text-white">{terlambat.jumlah}</span>{' '}
                  melewati tenggat SLA.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/laporan/baru"
                  className="group inline-flex items-center gap-3 rounded-full bg-[#0E1319]/90 py-1.5 pl-5 pr-2 text-sm font-medium text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#0E1319] active:scale-[0.98]"
                >
                  <span>Buat Laporan Baru</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:scale-105">
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                      <path d="M6 14L14 6M8 6h6v6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </Link>

                <Link
                  to="/laporan"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/25"
                >
                  Lihat Semua Laporan
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>
          </section>

          {/* 4 Metrik dalam 1 Panel Terpadu */}
          <section className="surface-card grid grid-cols-2 divide-y divide-slate-900/[0.06] sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-white/[0.06]">
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Laporan</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0F172A] sm:text-3xl dark:text-white">
                {totalLaporan}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Terlambat SLA</p>
              <p
                className={`mt-2 font-mono text-2xl font-semibold tabular-nums sm:text-3xl ${
                  terlambat.jumlah > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-[#0F172A] dark:text-white'
                }`}
              >
                {terlambat.jumlah}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Rata-rata Selesai</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0F172A] sm:text-3xl dark:text-white">
                {data?.rata_rata_waktu_selesai_jam ?? 0}
                <span className="ml-1 text-xs font-normal text-slate-400">jam</span>
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tepat Waktu</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0F766E] sm:text-3xl dark:text-teal-400">
                {data?.persentase_tepat_waktu ?? 0}
                <span className="ml-0.5 text-sm font-normal">%</span>
              </p>
            </div>
          </section>

          {/* Distribusi Status & Kategori */}
          <div className="grid gap-6 md:grid-cols-2">
            <section className="surface-card p-6">
              <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                Distribusi Status
              </h2>
              {perStatus.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  Belum ada data status.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {perStatus.map((item) => {
                    const persen =
                      totalLaporan > 0 ? Math.round((item.jumlah / totalLaporan) * 100) : 0;
                    return (
                      <div key={item.status} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <StatusBadge status={item.status} />
                          <span className="font-mono text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
                            {item.jumlah}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.05] dark:bg-white/[0.05]">
                          <div
                            className="h-full rounded-full bg-[#0165B9] transition-all duration-500 dark:bg-sky-500"
                            style={{ width: `${persen}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="surface-card p-6">
              <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                Laporan per Kategori
              </h2>
              {perKategori.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  Belum ada data kategori.
                </p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {perKategori.map((kat) => {
                    const persen =
                      totalLaporan > 0 ? Math.round((kat.jumlah / totalLaporan) * 100) : 0;
                    return (
                      <div key={kat.kategori_id} className="space-y-1.5 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600 dark:text-slate-300">{kat.nama}</span>
                          <span className="font-mono text-xs font-medium tabular-nums text-[#0F172A] dark:text-white">
                            {kat.jumlah}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.05] dark:bg-white/[0.05]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0165B9] to-[#16A394] transition-all duration-500"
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

          {/* Applications-style Tile Grid ala myITS Portal */}
          <section className="surface-card p-6">
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Layanan & Master Data
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {QUICK_APPS.map((app) => (
                <Link
                  key={app.to}
                  to={app.to}
                  className="group flex flex-col items-center rounded-xl p-4 text-center transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${app.tint}`}
                  >
                    <svg
                      viewBox="0 0 20 20"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {app.icon}
                    </svg>
                  </span>
                  <span className="mt-3 text-sm font-medium text-[#0F172A] dark:text-slate-100">
                    {app.title}
                  </span>
                  <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {app.subtitle}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Daftar Laporan Terlambat */}
          <section className="surface-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                Laporan Melewati Tenggat SLA
              </h2>
              <Link
                to="/laporan"
                className="text-xs font-medium text-[#0165B9] hover:underline dark:text-sky-400"
              >
                Lihat semua &rarr;
              </Link>
            </div>
            {terlambat.daftar.length === 0 ? (
              <div className="mt-4 rounded-xl bg-slate-900/[0.02] p-6 text-center dark:bg-white/[0.02]">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Tidak ada laporan yang melewati tenggat SLA saat ini.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-900/[0.05] dark:divide-white/[0.05]">
                {terlambat.daftar.map((lap) => (
                  <li key={lap.id} className="py-3.5 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        to={`/laporan/${lap.id}`}
                        className="font-medium text-[#0F172A] transition-colors hover:text-[#0165B9] dark:text-slate-100 dark:hover:text-sky-400"
                      >
                        <span className="mr-2 rounded-md bg-slate-900/[0.04] px-1.5 py-0.5 font-mono text-xs text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">
                          #{lap.id}
                        </span>
                        {lap.judul}
                      </Link>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <PrioritasBadge prioritas={lap.prioritas} />
                        <StatusBadge status={lap.status} />
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {lap.kategori?.nama} • {lap.lokasi?.gedung} ({lap.lokasi?.ruang})
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Kolom Kanan (4/12) ala myITS Portal Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          {/* Account Card (Husam Danish style) */}
          <section className="surface-card p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0165B9] to-[#4F46E5] text-base font-bold text-white">
                {getInitials(activeUser?.nama)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-[#0F172A] dark:text-white">
                  {activeUser?.nama || '-'}
                </p>
                <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                  {activeUser?.email || '-'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/[0.05] pt-4 dark:border-white/[0.06]">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${roleMeta.badge}`}
              >
                {roleMeta.label}
              </span>
              <Link
                to="/laporan"
                className="text-xs font-medium text-[#0165B9] hover:underline dark:text-sky-400"
              >
                Lihat Laporan &rarr;
              </Link>
            </div>
          </section>

          {/* Date & SLA Status Card (Thursday / Lecture Week style) */}
          <section className="surface-card p-6">
            <p className="text-lg font-semibold capitalize text-[#0F172A] dark:text-white">
              {weekday}
            </p>
            <p className="mt-0.5 text-sm font-medium text-[#0165B9] dark:text-sky-400">
              {fullDate}
            </p>
            <div className="mt-4 rounded-xl bg-slate-900/[0.03] px-3.5 py-3 dark:bg-white/[0.04]">
              <div className="border-l-2 border-[#0165B9] pl-3 dark:border-sky-400">
                <p className="text-xs text-slate-500 dark:text-slate-400">Kepatuhan SLA</p>
                <p className="mt-0.5 font-mono text-sm font-medium text-[#0F172A] dark:text-slate-100">
                  {data?.persentase_tepat_waktu ?? 0}% tepat waktu • {data?.rata_rata_waktu_selesai_jam ?? 0} jam
                </p>
              </div>
            </div>
          </section>

          {/* Peringatan Stok Minimum (Announcement style) */}
          <section className="surface-card p-6">
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Peringatan Stok Minimum
            </h2>
            {stokMenipis.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                Semua stok suku cadang masih di atas batas minimum.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {stokMenipis.map((sc) => (
                  <li
                    key={sc.id}
                    className="flex items-start gap-3 rounded-xl bg-slate-900/[0.025] p-3 dark:bg-white/[0.03]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <path d="M10 3.5l7 12.5H3L10 3.5zM10 8.5v3M10 13.7h.01" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#0F172A] dark:text-slate-100">
                        {sc.nama}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          Min: {sc.stok_minimum}
                        </span>
                        <span className="rounded-full bg-rose-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-rose-600 ring-1 ring-rose-500/20 dark:text-rose-400">
                          Sisa {sc.stok}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link
              to="/suku-cadang"
              className="mt-4 flex w-full items-center justify-center rounded-xl bg-slate-900/[0.04] px-4 py-2.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-900/[0.08] dark:bg-white/[0.05] dark:text-slate-200 dark:hover:bg-white/[0.09]"
            >
              Kelola Semua Suku Cadang
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
