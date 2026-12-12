import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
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

const LIMIT_OPTIONS = [10, 20, 50];

const selectClass =
  'rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0165B9] focus:outline-none focus:ring-2 focus:ring-[#0165B9]/30 dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]';

export default function LaporanListPage() {
  const { activeUser } = useAuth();
  const master = useMasterOptions();
  const location = useLocation();

  // Filter disimpan di URL (mis. /laporan?status=Dilaporkan&page=2).
  // Cara kerjanya seperti useState, tetapi filter tetap ada saat halaman
  // di-refresh atau tombol back ditekan.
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

  const [searchText, setSearchText] = useState(filter.search);
  const [laporan, setLaporan] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Pesan sukses dari halaman lain (mis. setelah laporan dihapus).
  const [flash, setFlash] = useState(location.state?.flash || null);

  async function loadLaporan() {
    try {
      setLoading(true);
      setError(null);
      const result = await apiFetch(`/api/laporan?${searchParams.toString()}`);
      setLaporan(result.data);
      setMeta(result.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  // Muat ulang setiap kali filter di URL atau pengguna aktif berubah.
  useEffect(() => {
    if (activeUser) loadLaporan();
  }, [searchParams, activeUser?.id]);

  // Ubah satu filter di URL. Filter baru selalu mulai lagi dari halaman 1.
  function updateFilter(name, value) {
    const params = new URLSearchParams(searchParams); // salinan URL saat ini
    if (value) params.set(name, value);
    else params.delete(name);
    if (name !== 'page') params.delete('page');
    setSearchParams(params);
  }

  // Pencarian otomatis 400 ms setelah pengguna berhenti mengetik.
  // Polanya sama dengan timer + cleanup di Modul 5 bagian 9 (setTimeout/clearTimeout).
  useEffect(() => {
    if (searchText.trim() === filter.search) return;
    const timer = setTimeout(() => updateFilter('search', searchText.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchText, searchParams]);

  // Jika URL berubah dari luar (tombol back/reset), samakan isi kotak pencarian.
  useEffect(() => {
    setSearchText(filter.search);
  }, [filter.search]);

  function resetFilter() {
    setSearchParams({});
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            Daftar Laporan
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            Pantau laporan kerusakan fasilitas kampus beserta status dan tenggat SLA.
          </p>
        </div>
        <Link
          to="/laporan/baru"
          className="rounded-lg bg-[#0165B9] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0277D4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0165B9]"
        >
          + Buat Laporan
        </Link>
      </div>

      {flash && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash(null)} className="font-medium hover:underline">
            Tutup
          </button>
        </div>
      )}

      <section className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#232933] dark:bg-[#13171D]">
        <input
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Cari judul atau deskripsi laporan..."
          aria-label="Cari laporan"
          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0165B9] focus:outline-none focus:ring-2 focus:ring-[#0165B9]/30 dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter status"
            className={selectClass}
            value={filter.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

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

          {adaFilter && (
            <button
              type="button"
              onClick={resetFilter}
              className="text-sm font-medium text-[#0165B9] underline-offset-2 hover:underline dark:text-sky-400"
            >
              Reset filter
            </button>
          )}
        </div>

        {master.error && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Filter kategori dan gedung tidak tersedia: {master.error}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#232933] dark:bg-[#13171D]">
        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 animate-pulse rounded-lg bg-slate-200 dark:bg-[#1C212A]" />
            ))}
          </div>
        ) : error ? (
          <div className="space-y-3 p-8 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400">{error.message}</p>
            {Object.keys(error.errors || {}).length > 0 && (
              <ul className="text-xs text-rose-500 dark:text-rose-400">
                {Object.entries(error.errors).map(([field, msg]) => (
                  <li key={field}>{msg}</li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={loadLaporan}
              className="rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50 dark:border-[#232933] dark:text-[#F1F5F9] dark:hover:bg-[#1C212A]"
            >
              Coba Lagi
            </button>
          </div>
        ) : laporan.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              {adaFilter ? 'Tidak ada laporan yang cocok dengan filter.' : 'Belum ada laporan.'}
            </p>
            {adaFilter ? (
              <button
                type="button"
                onClick={resetFilter}
                className="mt-2 text-sm font-medium text-[#0165B9] hover:underline dark:text-sky-400"
              >
                Hapus semua filter
              </button>
            ) : (
              <Link
                to="/laporan/baru"
                className="mt-3 inline-block rounded-lg bg-[#0165B9] px-4 py-2 text-sm font-medium text-white hover:bg-[#0277D4]"
              >
                Buat Laporan Pertama
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-sm dark:divide-[#232933]">
              <thead className="bg-[#F8FAFC] dark:bg-[#1C212A]/60">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    Laporan
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    Lokasi
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    Prioritas
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    Tenggat
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#232933]">
                {laporan.map((l) => (
                  <tr
                    key={l.id}
                    className="transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#1C212A]"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/laporan/${l.id}`}
                        className="font-medium text-[#0F172A] hover:text-[#0165B9] dark:text-[#F1F5F9] dark:hover:text-sky-400"
                      >
                        <span className="mr-1.5 font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                          #{l.id}
                        </span>
                        {l.judul}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <span>{l.kategori?.nama}</span>
                        <span>·</span>
                        <span>{l.pelapor?.nama}</span>
                        <span>·</span>
                        <span className="font-mono">{formatTanggal(l.waktu_dibuat)}</span>
                        {l.potensi_duplikat && <DuplikatBadge />}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[#475569] dark:text-[#94A3B8]">
                      {formatLokasi(l.lokasi)}
                    </td>
                    <td className="px-4 py-3.5">
                      <PrioritasBadge prioritas={l.prioritas} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-mono text-xs text-[#475569] dark:text-[#94A3B8]">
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
        )}
      </section>

      {meta && meta.total > 0 && (
        <nav
          className="flex flex-wrap items-center justify-between gap-3 text-sm text-[#475569] dark:text-[#94A3B8]"
          aria-label="Navigasi halaman"
        >
          <span className="font-mono text-xs">
            Menampilkan {(meta.page - 1) * meta.limit + 1}
            {'-'}
            {Math.min(meta.page * meta.limit, meta.total)} dari {meta.total} laporan
          </span>
          <div className="flex items-center gap-2">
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
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#232933] dark:bg-[#13171D] dark:text-[#F1F5F9] dark:hover:bg-[#1C212A]"
            >
              Sebelumnya
            </button>
            <span className="font-mono text-xs">
              Hal {meta.page} / {meta.total_pages}
            </span>
            <button
              type="button"
              disabled={meta.page >= meta.total_pages}
              onClick={() => updateFilter('page', meta.page + 1)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#232933] dark:bg-[#13171D] dark:text-[#F1F5F9] dark:hover:bg-[#1C212A]"
            >
              Berikutnya
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
