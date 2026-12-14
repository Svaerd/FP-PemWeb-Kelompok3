import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch, getCached } from '../lib/api.js';
import { STATUS_OPTIONS } from '../lib/laporan.js';
import { IconArrowRight, IconPlus, IconRefresh } from '../components/Icons.jsx';
import { PrioritasBadge, StatusBadge } from '../components/laporan/LaporanBadges.jsx';

const STATUS_ORDER = Object.fromEntries(STATUS_OPTIONS.map((status, idx) => [status, idx]));

function getQuickActions(role) {
  if (role === 'ADMIN') {
    return [
      {
        to: '/laporan?status=Dilaporkan',
        title: 'Tinjau laporan masuk',
        desc: 'Verifikasi laporan baru dan tugaskan teknisi.',
      },
      {
        to: '/teknisi',
        title: 'Kelola teknisi',
        desc: 'Pantau beban tugas aktif dan kuota teknisi.',
      },
    ];
  }
  if (role === 'TEKNISI') {
    return [
      {
        to: '/laporan?status=Ditugaskan',
        title: 'Tugas menunggu dikerjakan',
        desc: 'Lihat laporan yang sudah ditugaskan kepada teknisi.',
      },
      {
        to: '/laporan?status=Dikerjakan',
        title: 'Sedang dikerjakan',
        desc: 'Selesaikan perbaikan dan catat suku cadang.',
      },
    ];
  }
  return [
    {
      to: '/laporan',
      title: 'Pantau semua laporan',
      desc: 'Cek perkembangan status dan tenggat SLA fasilitas.',
    },
  ];
}

export default function DashboardPage() {
  const { activeUser } = useAuth();
  const [data, setData] = useState(() => getCached('/api/dashboard/ringkasan'));
  const [loading, setLoading] = useState(() => !getCached('/api/dashboard/ringkasan'));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchRingkasan = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      else setRefreshing(true);
      const res = await apiFetch('/api/dashboard/ringkasan');
      setData(res);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Gagal memuat data dashboard');
    } finally {
      if (isInitial) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!activeUser) return;

    let cancelled = false;

    async function loadInitial() {
      const cached = getCached('/api/dashboard/ringkasan');
      if (cached && !cancelled) {
        setData(cached);
        setLoading(false);
      }
      if (!cancelled) {
        await fetchRingkasan(!cached);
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
      <div className="space-y-5">
        <div className="h-36 animate-pulse rounded-lg bg-subtle" />
        <div className="h-24 animate-pulse rounded-lg bg-subtle" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="h-44 animate-pulse rounded-lg bg-subtle" />
            <div className="grid gap-6 md:grid-cols-2">
              <div className="h-56 animate-pulse rounded-lg bg-subtle" />
              <div className="h-56 animate-pulse rounded-lg bg-subtle" />
            </div>
          </div>
          <div className="space-y-6 lg:col-span-4">
            <div className="h-52 animate-pulse rounded-lg bg-subtle" />
            <div className="h-40 animate-pulse rounded-lg bg-subtle" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="surface-card p-8 text-center">
        <p className="text-sm font-medium text-danger">{error}</p>
        <button
          type="button"
          onClick={() => fetchRingkasan(true)}
          className="mt-4 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover active:scale-[0.98]"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const totalLaporan = data?.total_laporan ?? 0;
  const perStatus = [...(data?.per_status ?? [])].sort(
    (a, b) => (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99)
  );
  const perKategori = data?.per_kategori ?? [];
  const terlambat = data?.terlambat ?? { jumlah: 0, daftar: [] };
  const stokMenipis = data?.stok_menipis ?? [];
  const tepatWaktu = data?.persentase_tepat_waktu ?? 0;
  const quickActions = getQuickActions(activeUser?.role);

  return (
    <div className="animate-fade-up space-y-5">
      <section className="hero-banner rounded-lg p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/80">
          <span>
            Pembaruan otomatis <span className="font-mono tabular-nums">8</span> detik
          </span>
          <div className="flex items-center gap-2">
            {lastUpdated && (
              <span>
                Diperbarui{' '}
                <span className="font-mono tabular-nums">
                  {lastUpdated.toLocaleTimeString('id-ID')}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchRingkasan(false)}
              disabled={refreshing}
              aria-label="Muat ulang ringkasan"
              title="Muat ulang sekarang"
              className="inline-flex h-6 w-6 items-center justify-center rounded text-white/80 transition-colors hover:bg-white/15 hover:text-white disabled:opacity-50"
            >
              <IconRefresh className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Campus Facility Care
            </h1>
            <p className="mt-1 max-w-xl text-sm text-white/90">
              Pelaporan kerusakan fasilitas, penugasan teknisi, dan kendali suku cadang kampus dalam satu alur kerja.
            </p>
          </div>

          <Link
            to="/laporan/baru"
            className="hero-cta inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium text-white transition-all active:scale-[0.98]"
          >
            <IconPlus className="h-4 w-4" />
            <span>Buat Laporan</span>
          </Link>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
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

      <section
        aria-label="Metrik utama"
        className="surface-card grid grid-cols-2 gap-px overflow-hidden bg-hairline lg:grid-cols-4"
      >
        <div className="bg-surface p-5">
          <p className="text-xs font-medium text-ink-muted">Total Laporan</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
            {totalLaporan}
          </p>
        </div>

        <div className="bg-surface p-5">
          <p className="text-xs font-medium text-ink-muted">Terlambat SLA</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums sm:text-3xl ${
              terlambat.jumlah > 0 ? 'text-danger' : 'text-ink'
            }`}
          >
            {terlambat.jumlah}
          </p>
        </div>

        <div className="bg-surface p-5">
          <p className="text-xs font-medium text-ink-muted">Rata-rata Selesai</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
            {data?.rata_rata_waktu_selesai_jam ?? 0}
            <span className="ml-1 text-xs font-normal text-ink-muted">jam</span>
          </p>
        </div>

        <div className="bg-surface p-5">
          <p className="text-xs font-medium text-ink-muted">Tepat Waktu</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums sm:text-3xl ${
              tepatWaktu >= 80 ? 'text-success' : 'text-ink'
            }`}
          >
            {tepatWaktu}
            <span className="ml-0.5 text-sm font-normal">%</span>
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">
                Laporan Melewati Tenggat SLA
              </h2>
              <Link
                to="/laporan"
                className="text-xs font-medium text-accent-ink hover:underline"
              >
                Lihat semua
              </Link>
            </div>

            {terlambat.daftar.length === 0 ? (
              <p className="mt-3 text-sm text-success">
                Semua laporan aktif berada dalam batas tenggat SLA.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-hairline">
                {terlambat.daftar.map((lap) => (
                  <li key={lap.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        to={`/laporan/${lap.id}`}
                        className="text-sm font-medium text-ink transition-colors hover:text-accent-ink"
                      >
                        <span className="mr-2 font-mono text-xs text-ink-muted">
                          #{lap.id}
                        </span>
                        {lap.judul}
                      </Link>
                      <div className="flex shrink-0 items-center gap-3.5">
                        <PrioritasBadge prioritas={lap.prioritas} />
                        <StatusBadge status={lap.status} />
                      </div>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                      <span>{lap.kategori?.nama}</span>
                      <span>
                        {lap.lokasi?.gedung} ({lap.lokasi?.ruang})
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="surface-card p-5 sm:p-6">
              <h2 className="text-base font-semibold text-ink">Distribusi Status</h2>
              {perStatus.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">Belum ada data status.</p>
              ) : (
                <div className="mt-3 space-y-1.5">
                  {perStatus.map((item) => {
                    const persen =
                      totalLaporan > 0 ? Math.round((item.jumlah / totalLaporan) * 100) : 0;
                    return (
                      <Link
                        key={item.status}
                        to={`/laporan?status=${encodeURIComponent(item.status)}`}
                        className="block rounded-md px-2 py-1.5 transition-colors hover:bg-subtle"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-ink-secondary">{item.status}</span>
                          <span className="font-mono text-xs font-medium tabular-nums text-ink">
                            {item.jumlah} ({persen}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-[width] duration-300"
                            style={{ width: `${persen}%` }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="surface-card p-5 sm:p-6">
              <h2 className="text-base font-semibold text-ink">Laporan per Kategori</h2>
              {perKategori.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">Belum ada data kategori.</p>
              ) : (
                <div className="mt-3 space-y-1.5">
                  {perKategori.map((kat) => {
                    const persen =
                      totalLaporan > 0 ? Math.round((kat.jumlah / totalLaporan) * 100) : 0;
                    return (
                      <Link
                        key={kat.kategori_id}
                        to={`/laporan?kategori=${kat.kategori_id}`}
                        className="block rounded-md px-2 py-1.5 transition-colors hover:bg-subtle"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-ink-secondary">{kat.nama}</span>
                          <span className="font-mono text-xs font-medium tabular-nums text-ink">
                            {kat.jumlah} ({persen}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-[width] duration-300"
                            style={{ width: `${persen}%` }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">Peringatan Stok Minimum</h2>
              <Link
                to="/suku-cadang"
                className="text-xs font-medium text-accent-ink hover:underline"
              >
                Kelola
              </Link>
            </div>

            {stokMenipis.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                Semua stok suku cadang masih di atas batas minimum.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-hairline">
                {stokMenipis.map((sc) => (
                  <li key={sc.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{sc.nama}</p>
                      <p className="text-xs text-ink-muted">
                        Min <span className="font-mono tabular-nums">{sc.stok_minimum}</span>
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-danger">
                      Sisa <span className="font-mono font-semibold tabular-nums">{sc.stok}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-ink">Aksi Cepat</h2>
            <div className="mt-3 divide-y divide-hairline">
              {quickActions.map((act) => (
                <Link
                  key={act.to}
                  to={act.to}
                  className="group flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink transition-colors group-hover:text-accent-ink">
                      {act.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{act.desc}</p>
                  </div>
                  <IconArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent-ink" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
