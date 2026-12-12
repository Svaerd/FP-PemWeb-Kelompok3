import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../lib/api.js';
import { PrioritasBadge, StatusBadge } from '../components/laporan/LaporanBadges.jsx';

const ROLE_INFO = {
  PELAPOR: {
    label: 'Pelapor (Mahasiswa / Staf)',
    desc: 'Buat laporan kerusakan, pantau progres, dan ubah/hapus saat masih Dilaporkan.',
    badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/25',
  },
  ADMIN: {
    label: 'Admin Sarana',
    desc: 'Kelola data master, tugaskan atau tugaskan ulang teknisi, tolak, dan tandai duplikat.',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/25',
  },
  TEKNISI: {
    label: 'Teknisi Lapangan',
    desc: 'Mulai pengerjaan tugas aktif dan selesaikan laporan beserta catatan suku cadang.',
    badge: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/10 dark:text-teal-400 dark:border-teal-500/25',
  },
};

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
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" />
        </div>
        <div className="space-y-6">
          <div className="h-44 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" />
          <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
        <p className="font-medium text-rose-800 dark:text-rose-300">{error}</p>
        <button
          type="button"
          onClick={() => fetchRingkasan(true)}
          className="mt-3 rounded-lg bg-[#0165B9] px-4 py-2 text-sm font-medium text-white hover:bg-[#0277D4]"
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

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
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

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Kolom Kiri (2/3) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Header Strip */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                    Dashboard Monitoring
                  </h1>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#16A394]" />
                    Live • 8s
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
                  Ringkasan laporan fasilitas kampus dan stok suku cadang secara real-time.
                </p>
                {lastUpdated && (
                  <p className="mt-2 font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Diperbarui pukul {lastUpdated.toLocaleTimeString('id-ID')}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/laporan/baru"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0165B9] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0277D4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0165B9]"
                >
                  + Buat Laporan
                </Link>
                <Link
                  to="/laporan"
                  className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-[#232933] dark:bg-[#1C212A] dark:text-[#F1F5F9] dark:hover:bg-[#232933]"
                >
                  Semua Laporan
                </Link>
              </div>
            </div>
          </section>

          {/* 4 Kartu KPI */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#232933] dark:bg-[#13171D]">
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                Total Laporan
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                {totalLaporan}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#232933] dark:bg-[#13171D]">
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                Terlambat SLA
              </p>
              <p
                className={`mt-2 font-mono text-3xl font-bold tabular-nums ${
                  terlambat.jumlah > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {terlambat.jumlah}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#232933] dark:bg-[#13171D]">
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                Rata-rata Selesai
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                {data?.rata_rata_waktu_selesai_jam ?? 0}
                <span className="ml-1 text-sm font-normal text-[#64748B] dark:text-[#94A3B8]">
                  jam
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#232933] dark:bg-[#13171D]">
              <p className="text-xs font-medium uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                Tepat Waktu
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#0F766E] dark:text-[#16A394]">
                {data?.persentase_tepat_waktu ?? 0}
                <span className="ml-0.5 text-sm font-normal">%</span>
              </p>
            </div>
          </div>

          {/* Distribusi Status & Kategori */}
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Laporan per Status
              </h2>
              {perStatus.length === 0 ? (
                <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">
                  Belum ada data status.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {perStatus.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm dark:border-[#232933] dark:bg-[#1C212A]/60"
                    >
                      <StatusBadge status={item.status} />
                      <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                        {item.jumlah}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Laporan per Kategori
              </h2>
              {perKategori.length === 0 ? (
                <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">
                  Belum ada data kategori.
                </p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {perKategori.map((kat) => {
                    const persen =
                      totalLaporan > 0 ? Math.round((kat.jumlah / totalLaporan) * 100) : 0;
                    return (
                      <div key={kat.kategori_id} className="space-y-1.5 text-sm">
                        <div className="flex justify-between">
                          <span className="text-[#475569] dark:text-[#94A3B8]">{kat.nama}</span>
                          <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                            {kat.jumlah}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1C212A]">
                          <div
                            className="h-full rounded-full bg-[#0165B9] transition-all dark:bg-[#16A394]"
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

          {/* Daftar Laporan Terlambat */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Laporan Melewati Tenggat SLA
              </h2>
              <Link
                to="/laporan"
                className="text-xs font-medium text-[#0165B9] hover:underline dark:text-sky-400"
              >
                Lihat semua
              </Link>
            </div>
            {terlambat.daftar.length === 0 ? (
              <p className="mt-4 text-sm text-[#64748B] dark:text-[#94A3B8]">
                Tidak ada laporan yang terlambat saat ini.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#E2E8F0] dark:divide-[#232933]">
                {terlambat.daftar.map((lap) => (
                  <li key={lap.id} className="py-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/laporan/${lap.id}`}
                        className="font-medium text-[#0F172A] hover:text-[#0165B9] dark:text-[#F1F5F9] dark:hover:text-sky-400"
                      >
                        <span className="mr-1.5 font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                          #{lap.id}
                        </span>
                        {lap.judul}
                      </Link>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <PrioritasBadge prioritas={lap.prioritas} />
                        <StatusBadge status={lap.status} />
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lap.kategori?.nama} • {lap.lokasi?.gedung} ({lap.lokasi?.ruang})
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Kolom Kanan (1/3) ala myITS Portal */}
        <div className="space-y-6">
          {/* Kartu Profil Peran Aktif */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0165B9] text-base font-bold text-white">
                {getInitials(activeUser?.nama)}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {activeUser?.nama || '-'}
                </p>
                <p className="truncate font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {activeUser?.email || '-'}
                </p>
              </div>
            </div>
            <div className="mt-4 border-t border-[#E2E8F0] pt-3.5 dark:border-[#232933]">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${roleMeta.badge}`}
              >
                {roleMeta.label}
              </span>
              <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {roleMeta.desc}
              </p>
            </div>
          </section>

          {/* Kartu Peringatan Stok Menipis */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Peringatan Stok Minimum
              </h2>
              <Link
                to="/suku-cadang"
                className="text-xs font-medium text-[#0165B9] hover:underline dark:text-sky-400"
              >
                Kelola stok
              </Link>
            </div>
            {stokMenipis.length === 0 ? (
              <p className="mt-4 text-sm text-[#64748B] dark:text-[#94A3B8]">
                Semua stok suku cadang masih di atas batas minimum.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {stokMenipis.map((sc) => (
                  <li
                    key={sc.id}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm dark:border-[#232933] dark:bg-[#1C212A]/60"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {sc.nama}
                      </p>
                      <p className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                        Min: {sc.stok_minimum}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400">
                      Sisa {sc.stok}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
