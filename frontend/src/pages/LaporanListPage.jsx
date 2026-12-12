import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMasterOptions } from '../hooks/useMasterOptions.js';
import {
  PRIORITAS_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  formatLokasi,
  formatTanggal,
} from '../lib/laporan.js';
import {
  DuplikatBadge,
  PrioritasBadge,
  StatusBadge,
  TerlambatBadge,
} from '../components/laporan/LaporanBadges.jsx';

const FILTER_KEYS = ['search', 'status', 'kategori', 'prioritas', 'gedung', 'sort', 'page', 'limit'];
const LIMIT_OPTIONS = [10, 20, 50];
const SEARCH_DEBOUNCE_MS = 400;

const selectClass = 'rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm';

export default function LaporanListPage() {
  const { activeUser } = useAuth();
  const master = useMasterOptions();
  const [searchParams, setSearchParams] = useSearchParams();

  // URL adalah sumber kebenaran filter: bisa di-refresh, dibagikan, dan tombol back tetap bekerja.
  const queryString = buildQueryString(searchParams);
  const page = Number(searchParams.get('page')) || 1;
  const limit = Number(searchParams.get('limit')) || 10;

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Pesan sukses dari halaman detail (mis. setelah hapus) cukup tampil sekali.
  const location = useLocation();
  const navigate = useNavigate();
  const [flash, setFlash] = useState(location.state?.flash || null);
  useEffect(() => {
    if (location.state?.flash) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, []);

  // Debounce kotak pencarian sebelum menulis ke URL.
  useEffect(() => {
    const current = searchParams.get('search') || '';
    if (searchInput.trim() === current) return undefined;
    const timer = setTimeout(() => updateParams({ search: searchInput.trim() }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!activeUser) return undefined;
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const payload = await apiFetch(`/api/laporan${queryString ? `?${queryString}` : ''}`);
        if (!cancelled) setResult(payload);
      } catch (err) {
        if (!cancelled) {
          setError(err);
          setResult({ data: [], meta: null });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [queryString, activeUser?.id, reloadKey]);

  // Bentuk fungsi (prev => next) agar timer debounce tidak menimpa filter
  // lain yang diubah pengguna selama jeda 400 ms.
  function updateParams(changes, { resetPage = true } = {}) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(changes)) {
        if (value === '' || value === null || value === undefined) next.delete(key);
        else next.set(key, String(value));
      }
      // Filter berubah -> kembali ke halaman 1.
      if (resetPage && !('page' in changes)) next.delete('page');
      return next;
    });
  }

  function resetFilters() {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  }

  const hasFilter = ['search', 'status', 'kategori', 'prioritas', 'gedung'].some((k) => searchParams.get(k));
  const meta = result.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daftar Laporan</h1>
          <p className="mt-1 text-sm text-slate-600">Pantau laporan kerusakan fasilitas kampus beserta status dan tenggat SLA.</p>
        </div>
        <Link
          to="/laporan/baru"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Buat Laporan
        </Link>
      </div>

      {flash && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash(null)} className="text-emerald-700 hover:underline">Tutup</button>
        </div>
      )}

      <section className="space-y-3 rounded-lg border border-slate-200 bg-white shadow-xs p-4">
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Cari judul atau deskripsi laporan..."
          aria-label="Cari laporan"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter status"
            className={selectClass}
            value={searchParams.get('status') || ''}
            onChange={(e) => updateParams({ status: e.target.value })}
          >
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            aria-label="Filter prioritas"
            className={selectClass}
            value={searchParams.get('prioritas') || ''}
            onChange={(e) => updateParams({ prioritas: e.target.value })}
          >
            <option value="">Semua prioritas</option>
            {PRIORITAS_OPTIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            aria-label="Filter kategori"
            className={selectClass}
            value={searchParams.get('kategori') || ''}
            onChange={(e) => updateParams({ kategori: e.target.value })}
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
            value={searchParams.get('gedung') || ''}
            onChange={(e) => updateParams({ gedung: e.target.value })}
            disabled={master.loading || Boolean(master.error)}
          >
            <option value="">Semua gedung</option>
            {master.gedungList.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <select
            aria-label="Urutkan"
            className={selectClass}
            value={searchParams.get('sort') || 'terbaru'}
            onChange={(e) => updateParams({ sort: e.target.value === 'terbaru' ? '' : e.target.value })}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>Urutkan: {o.label}</option>
            ))}
          </select>

          {hasFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-sm font-medium text-slate-600 underline-offset-2 hover:underline"
            >
              Reset filter
            </button>
          )}
        </div>

        {master.error && (
          <p className="text-xs text-amber-700">
            Filter kategori dan gedung tidak tersedia: {master.error}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Memuat laporan...</p>
        ) : error ? (
          <div className="space-y-3 p-8 text-center">
            <p className="text-sm text-rose-600">{error.message}</p>
            {Object.keys(error.errors || {}).length > 0 && (
              <ul className="text-xs text-rose-500">
                {Object.entries(error.errors).map(([field, msg]) => (
                  <li key={field}>{msg}</li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Coba lagi
            </button>
          </div>
        ) : result.data.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500">
              {hasFilter ? 'Tidak ada laporan yang cocok dengan filter.' : 'Belum ada laporan.'}
            </p>
            {hasFilter && (
              <button type="button" onClick={resetFilters} className="mt-2 text-sm font-medium text-slate-700 hover:underline">
                Hapus semua filter
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Laporan</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Lokasi</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Prioritas</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Tenggat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {result.data.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link to={`/laporan/${l.id}`} className="font-medium text-slate-900 hover:underline">
                        #{l.id} {l.judul}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span>{l.kategori?.nama}</span>
                        <span>·</span>
                        <span>{l.pelapor?.nama}</span>
                        <span>·</span>
                        <span>{formatTanggal(l.waktu_dibuat)}</span>
                        {l.potensi_duplikat && <DuplikatBadge />}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatLokasi(l.lokasi)}</td>
                    <td className="px-4 py-3"><PrioritasBadge prioritas={l.prioritas} /></td>
                    <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-slate-600">{formatTanggal(l.tenggat)}</span>
                        {l.terlambat && <TerlambatBadge />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {meta && meta.total > 0 && (
        <nav className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600" aria-label="Navigasi halaman">
          <span>
            Menampilkan {(meta.page - 1) * meta.limit + 1}
            {'-'}
            {Math.min(meta.page * meta.limit, meta.total)} dari {meta.total} laporan
          </span>
          <div className="flex items-center gap-2">
            <select
              aria-label="Jumlah per halaman"
              className={selectClass}
              value={limit}
              onChange={(e) => updateParams({ limit: e.target.value === '10' ? '' : e.target.value })}
            >
              {LIMIT_OPTIONS.map((n) => (
                <option key={n} value={n}>{n} / halaman</option>
              ))}
            </select>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => updateParams({ page: page - 1 > 1 ? page - 1 : '' }, { resetPage: false })}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span>
              Halaman {meta.page} / {meta.total_pages}
            </span>
            <button
              type="button"
              disabled={page >= meta.total_pages}
              onClick={() => updateParams({ page: page + 1 }, { resetPage: false })}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

/** Hanya meneruskan parameter yang dikenal backend, dalam urutan tetap. */
function buildQueryString(searchParams) {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = searchParams.get(key);
    if (value) params.set(key, value);
  }
  return params.toString();
}
