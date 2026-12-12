import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../lib/api.js';
import { PrioritasBadge, StatusBadge } from '../components/laporan/LaporanBadges.jsx';

const ROLE_INFO = {
  PELAPOR: {
    label: 'Pelapor (Mahasiswa atau Staf)',
    badge: 'border border-hairline text-ink-secondary',
  },
  ADMIN: {
    label: 'Admin Sarana',
    badge: 'border border-hairline text-ink-secondary',
  },
  TEKNISI: {
    label: 'Teknisi Lapangan',
    badge: 'border border-hairline text-ink-secondary',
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
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="h-44 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-24 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-64 animate-pulse rounded-2xl bg-subtle" />
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className="h-36 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-32 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-56 animate-pulse rounded-2xl bg-subtle" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="surface-card p-8 text-center">
        <p className="font-medium text-danger">{error}</p>
        <button
          type="button"
          onClick={() => fetchRingkasan(true)}
          className="mt-4 rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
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
        <div className="flex items-center justify-between rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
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
        <div className="space-y-6 lg:col-span-8">
          <section className="hero-banner relative overflow-hidden rounded-2xl p-6 text-white sm:p-7">
            <svg
              viewBox="0 0 600 260"
              className="pointer-events-none absolute -right-12 -top-10 h-72 w-auto opacity-30"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M420 20c55-22 120 12 135 72 16 62-28 128-92 142-62 14-126-34-142-94-15-58 38-96 99-120z"
                style={{ fill: 'var(--hero-wave-a)' }}
                fillOpacity="0.45"
              />
              <path
                d="M190 190c70-48 168-30 220 28 38 42 40 96 10 132H140c-22-48-8-120 50-160z"
                style={{ fill: 'var(--hero-wave-b)' }}
                fillOpacity="0.35"
              />
            </svg>

            <div className="relative z-10 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/80">
                <span className="rounded-full bg-white/15 px-3 py-1 font-medium text-white backdrop-blur-xs">
                  Pembaruan otomatis 8 detik
                </span>
                {lastUpdated && (
                  <span className="font-mono">
                    Diperbarui {lastUpdated.toLocaleTimeString('id-ID')}
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-[26px]">
                  Campus Facility Care
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-white/90">
                  Pelaporan kerusakan fasilitas, penugasan teknisi, dan kendali suku cadang kampus dalam satu alur kerja.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/laporan/baru"
                  style={{ backgroundColor: 'var(--hero-cta-bg)' }}
                  className="inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium text-white transition-transform duration-200 active:scale-[0.98]"
                >
                  Buat laporan baru
                </Link>

                <Link
                  to="/laporan"
                  className="inline-flex items-center rounded-full bg-white/15 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/25"
                >
                  Lihat daftar laporan
                </Link>
              </div>
            </div>
          </section>

          <section className="surface-card grid grid-cols-2 divide-y divide-hairline sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-xs font-medium text-ink-muted">Total laporan</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
                {totalLaporan}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-ink-muted">Terlambat SLA</p>
              <p
                className={`mt-2 font-mono text-2xl font-semibold tabular-nums sm:text-3xl ${
                  terlambat.jumlah > 0 ? 'text-danger' : 'text-ink'
                }`}
              >
                {terlambat.jumlah}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-ink-muted">Rata-rata selesai</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
                {data?.rata_rata_waktu_selesai_jam ?? 0}
                <span className="ml-1 text-xs font-normal text-ink-muted">jam</span>
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-ink-muted">Tepat waktu</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-teal-accent sm:text-3xl">
                {data?.persentase_tepat_waktu ?? 0}
                <span className="ml-0.5 text-sm font-normal">%</span>
              </p>
            </div>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="surface-card p-6">
              <h2 className="text-[15px] font-semibold text-ink">Distribusi status</h2>
              {perStatus.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">Belum ada data status.</p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {perStatus.map((item) => {
                    const persen =
                      totalLaporan > 0 ? Math.round((item.jumlah / totalLaporan) * 100) : 0;
                    return (
                      <div key={item.status} className="space-y-1.5 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-ink-secondary">{item.status}</span>
                          <span className="font-mono text-xs font-medium tabular-nums text-ink">
                            {item.jumlah}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-accent"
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
              <h2 className="text-[15px] font-semibold text-ink">Laporan per kategori</h2>
              {perKategori.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">Belum ada data kategori.</p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {perKategori.map((kat) => {
                    const persen =
                      totalLaporan > 0 ? Math.round((kat.jumlah / totalLaporan) * 100) : 0;
                    return (
                      <div key={kat.kategori_id} className="space-y-1.5 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-ink-secondary">{kat.nama}</span>
                          <span className="font-mono text-xs font-medium tabular-nums text-ink">
                            {kat.jumlah}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-teal-accent"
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

          <section className="surface-card p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink">
                Laporan melewati tenggat SLA
              </h2>
              <Link
                to="/laporan"
                className="text-xs font-medium text-accent-ink hover:underline"
              >
                Lihat semua
              </Link>
            </div>
            {terlambat.daftar.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">
                Tidak ada laporan yang melewati tenggat SLA saat ini.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-hairline">
                {terlambat.daftar.map((lap) => (
                  <li key={lap.id} className="py-3.5 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        to={`/laporan/${lap.id}`}
                        className="font-medium text-ink transition-colors hover:text-accent-ink"
                      >
                        <span className="mr-2 rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink-muted">
                          #{lap.id}
                        </span>
                        {lap.judul}
                      </Link>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <PrioritasBadge prioritas={lap.prioritas} />
                        <StatusBadge status={lap.status} />
                      </div>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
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
        </div>

        <div className="space-y-6 lg:col-span-4">
          <section className="surface-card p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-white">
                {getInitials(activeUser?.nama)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-ink">
                  {activeUser?.nama || '-'}
                </p>
                <p className="truncate font-mono text-xs text-ink-muted">
                  {activeUser?.email || '-'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-4">
              <span
                className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ${roleMeta.badge}`}
              >
                {roleMeta.label}
              </span>
              <Link
                to="/laporan"
                className="text-xs font-medium text-accent-ink hover:underline"
              >
                Daftar laporan
              </Link>
            </div>
          </section>

          <section className="surface-card p-6">
            <p className="text-lg font-semibold capitalize text-ink">{weekday}</p>
            <p className="mt-0.5 text-sm font-medium text-accent-ink">{fullDate}</p>
            <div className="mt-4 border-l-2 border-accent pl-3.5">
              <p className="text-xs text-ink-muted">Kepatuhan SLA</p>
              <p className="mt-0.5 font-mono text-sm font-medium text-ink">
                {data?.persentase_tepat_waktu ?? 0}% tepat waktu
              </p>
              <p className="font-mono text-xs text-ink-muted">
                Rata-rata {data?.rata_rata_waktu_selesai_jam ?? 0} jam selesai
              </p>
            </div>
          </section>

          <section className="surface-card p-6">
            <h2 className="text-[15px] font-semibold text-ink">Peringatan stok minimum</h2>
            {stokMenipis.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">
                Semua stok suku cadang masih di atas batas minimum.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-hairline">
                {stokMenipis.map((sc) => (
                  <li key={sc.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{sc.nama}</p>
                      <p className="font-mono text-xs text-ink-muted">
                        Minimum {sc.stok_minimum}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-danger-soft px-2 py-0.5 font-mono text-xs font-medium text-danger">
                      Sisa {sc.stok}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              to="/suku-cadang"
              className="mt-4 flex w-full items-center justify-center rounded-full border border-hairline bg-subtle px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-canvas"
            >
              Kelola suku cadang
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
