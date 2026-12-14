import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { apiFetch, getCached } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMasterOptions } from '../hooks/useMasterOptions.js';
import {
  PRIORITAS_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  formatLokasi,
  formatTanggal,
} from '../lib/laporan.js';
import { IconPlus, IconSearch, IconSliders } from '../components/Icons.jsx';
import {
  DuplikatBadge,
  PrioritasBadge,
  StatusBadge,
  TerlambatBadge,
} from '../components/laporan/LaporanBadges.jsx';

const LIMIT_OPTIONS = [10, 20, 50];
const STATUS_TABS = ['', ...STATUS_OPTIONS];

const selectClass = 'field-input h-9 py-0';

export default function LaporanListPage() {
  const { activeUser } = useAuth();
  const master = useMasterOptions();
  const location = useLocation();

  const [searchParams, setSearchParams] = useSearchParams();
  const filter = {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    kategori: searchParams.get('kategori') || '',
    prioritas: searchParams.get('prioritas') || '',
    gedung: searchParams.get('gedung') || '',
    sort: searchParams.get('sort') || 'terbaru',
    page: Number(searchParams.get('page')) || 1,
    limit: Number(searchParams.get('limit')) || 10,
  };
  const adaFilter = filter.search || filter.status || filter.kategori || filter.prioritas || filter.gedung;
  const extraFilterCount = [filter.prioritas, filter.kategori, filter.gedung].filter(Boolean).length;
  const [showMoreFilters, setShowMoreFilters] = useState(extraFilterCount > 0);

  const queryPath = `/api/laporan?${searchParams.toString()}`;
  const [searchText, setSearchText] = useState(filter.search);
  const [laporan, setLaporan] = useState(() => getCached(queryPath)?.data || []);
  const [meta, setMeta] = useState(() => getCached(queryPath)?.meta || null);
  const [loading, setLoading] = useState(() => !getCached(queryPath));
  const [error, setError] = useState(null);
  const [flash, setFlash] = useState(location.state?.flash || null);

  async function loadLaporan() {
    const cached = getCached(queryPath);
    if (cached) {
      setLaporan(cached.data);
      setMeta(cached.meta);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      setError(null);
      const result = await apiFetch(queryPath);
      setLaporan(result.data);
      setMeta(result.meta);
    } catch (err) {
      if (!cached) setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeUser) loadLaporan();
  }, [searchParams, activeUser?.id]);

  function updateFilter(name, value) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(name, value);
    else params.delete(name);
    if (name !== 'page') params.delete('page');
    setSearchParams(params);
  }

  useEffect(() => {
    if (searchText.trim() === filter.search) return;
    const timer = setTimeout(() => updateFilter('search', searchText.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchText, searchParams]);

  useEffect(() => {
    setSearchText(filter.search);
  }, [filter.search]);

  function resetFilter() {
    setSearchParams({});
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Daftar Laporan</h1>
        <Link
          to="/laporan/baru"
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-all hover:bg-accent-hover active:scale-[0.98]"
        >
          <IconPlus className="h-4 w-4" />
          <span>Buat Laporan</span>
        </Link>
      </div>

      {flash && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border border-success/20 bg-success-soft px-4 py-3 text-sm text-success"
        >
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash(null)} className="font-medium hover:underline">
            Tutup
          </button>
        </div>
      )}

      <section className="surface-card overflow-hidden">
        <div
          role="tablist"
          aria-label="Filter status laporan"
          className="flex items-center gap-1 overflow-x-auto border-b border-hairline px-4"
        >
          {STATUS_TABS.map((status) => {
            const isActive = filter.status === status;
            return (
              <button
                key={status || 'all'}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => updateFilter('status', status)}
                className={`border-b-2 px-3 py-2.5 text-xs whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-accent font-semibold text-ink'
                    : 'border-transparent font-medium text-ink-muted hover:text-ink'
                }`}
              >
                {status || 'Semua'}
              </button>
            );
          })}
        </div>

        <div className="space-y-3 border-b border-hairline px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Cari judul atau deskripsi laporan..."
                aria-label="Cari laporan"
                className="field-input h-9 w-full pl-9"
              />
            </div>

            <select
              aria-label="Urutkan"
              className={selectClass}
              value={filter.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>Urutkan: {o.label}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowMoreFilters((prev) => !prev)}
              aria-expanded={showMoreFilters}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-all active:scale-[0.98] ${
                showMoreFilters || extraFilterCount > 0
                  ? 'border-accent bg-accent-soft text-accent-ink'
                  : 'border-hairline bg-canvas text-ink-secondary hover:bg-subtle'
              }`}
            >
              <IconSliders className="h-4 w-4" />
              <span>Filter{extraFilterCount > 0 ? ` (${extraFilterCount})` : ''}</span>
            </button>

            {adaFilter && (
              <button
                type="button"
                onClick={resetFilter}
                className="px-2 text-sm font-medium text-accent-ink hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          {(showMoreFilters || extraFilterCount > 0) && (
            <div className="grid gap-2.5 border-t border-hairline pt-3 sm:grid-cols-3">
              <select
                aria-label="Filter prioritas"
                className={selectClass}
                value={filter.prioritas}
                onChange={(e) => updateFilter('prioritas', e.target.value)}
              >
                <option value="">Semua prioritas</option>
                {PRIORITAS_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              <select
                aria-label="Filter kategori"
                className={selectClass}
                value={filter.kategori}
                onChange={(e) => updateFilter('kategori', e.target.value)}
                disabled={master.loading || Boolean(master.error)}
              >
                <option value="">Semua kategori</option>
                {master.kategori.map((k) => (
                  <option key={k.id} value={k.id}>{k.nama}</option>
                ))}
              </select>

              <select
                aria-label="Filter gedung"
                className={selectClass}
                value={filter.gedung}
                onChange={(e) => updateFilter('gedung', e.target.value)}
                disabled={master.loading || Boolean(master.error)}
              >
                <option value="">Semua gedung</option>
                {master.gedungList.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          )}

          {master.error && (
            <p className="text-xs text-warning">
              Filter kategori dan gedung tidak tersedia: {master.error}
            </p>
          )}
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 animate-pulse rounded-md bg-subtle" />
            ))}
          </div>
        ) : error ? (
          <div className="space-y-3 p-8 text-center">
            <p className="text-sm text-danger">{error.message}</p>
            {Object.keys(error.errors || {}).length > 0 && (
              <ul className="text-xs text-danger">
                {Object.entries(error.errors).map(([field, msg]) => (
                  <li key={field}>{msg}</li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={loadLaporan}
              className="inline-flex h-9 items-center rounded-md border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-all hover:bg-subtle active:scale-[0.98]"
            >
              Coba Lagi
            </button>
          </div>
        ) : laporan.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-ink-muted">
              {adaFilter ? 'Tidak ada laporan yang cocok dengan filter.' : 'Belum ada laporan.'}
            </p>
            {adaFilter ? (
              <button
                type="button"
                onClick={resetFilter}
                className="mt-2 text-sm font-medium text-accent-ink hover:underline"
              >
                Hapus semua filter
              </button>
            ) : (
              <Link
                to="/laporan/baru"
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
              >
                <IconPlus className="h-4 w-4" />
                <span>Buat laporan pertama</span>
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-hairline md:hidden">
              {laporan.map((l) => (
                <Link
                  key={l.id}
                  to={`/laporan/${l.id}`}
                  className="block p-4 transition-colors hover:bg-subtle/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-ink">
                      <span className="mr-1.5 font-mono text-xs text-ink-muted">#{l.id}</span>
                      {l.judul}
                    </p>
                    <StatusBadge status={l.status} />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
                    <PrioritasBadge prioritas={l.prioritas} />
                    <span>{l.kategori?.nama}</span>
                    <span>{formatLokasi(l.lokasi)}</span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                    <span>
                      Tenggat{' '}
                      <span className="font-mono tabular-nums">{formatTanggal(l.tenggat)}</span>
                    </span>
                    <div className="flex items-center gap-2.5">
                      {l.potensi_duplikat && <DuplikatBadge />}
                      {l.terlambat && <TerlambatBadge />}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-hairline text-sm">
                <thead className="bg-subtle/50">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-medium text-ink-muted">
                      Laporan
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-ink-muted">
                      Lokasi
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-ink-muted">
                      Prioritas
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-ink-muted">
                      Status
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-ink-muted">
                      Tenggat
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {laporan.map((l) => (
                    <tr
                      key={l.id}
                      className="transition-colors hover:bg-subtle/40"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/laporan/${l.id}`}
                          className="font-medium text-ink transition-colors hover:text-accent-ink"
                        >
                          <span className="mr-2 font-mono text-xs text-ink-muted">
                            #{l.id}
                          </span>
                          {l.judul}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                          <span>{l.kategori?.nama}</span>
                          <span>{l.pelapor?.nama}</span>
                          <span className="font-mono">{formatTanggal(l.waktu_dibuat)}</span>
                          {l.potensi_duplikat && <DuplikatBadge />}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-ink-secondary">
                        {formatLokasi(l.lokasi)}
                      </td>
                      <td className="px-5 py-3.5">
                        <PrioritasBadge prioritas={l.prioritas} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={l.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-mono text-xs tabular-nums text-ink-muted">
                            {formatTanggal(l.tenggat)}
                          </span>
                          {l.terlambat && <TerlambatBadge />}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {meta && meta.total > 0 && (
        <nav
          className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted"
          aria-label="Navigasi halaman"
        >
          <span className="text-xs text-ink-muted">
            Menampilkan{' '}
            <span className="font-mono tabular-nums">
              {(meta.page - 1) * meta.limit + 1}-{Math.min(meta.page * meta.limit, meta.total)}
            </span>{' '}
            dari <span className="font-mono tabular-nums">{meta.total}</span> laporan
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Jumlah per halaman"
              className={selectClass}
              value={filter.limit}
              onChange={(e) => updateFilter('limit', e.target.value)}
            >
              {LIMIT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n} / halaman
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={meta.page <= 1}
              onClick={() => updateFilter('page', meta.page - 1)}
              className="inline-flex h-9 items-center rounded-md border border-hairline bg-surface px-3 text-sm text-ink transition-all hover:bg-subtle active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="text-xs text-ink-muted">
              Hal{' '}
              <span className="font-mono tabular-nums">
                {meta.page} / {meta.total_pages}
              </span>
            </span>
            <button
              type="button"
              disabled={meta.page >= meta.total_pages}
              onClick={() => updateFilter('page', meta.page + 1)}
              className="inline-flex h-9 items-center rounded-md border border-hairline bg-surface px-3 text-sm text-ink transition-all hover:bg-subtle active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
