import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { bisaUbahLaporan, formatLokasi, formatTanggal } from '../lib/laporan.js';
import {
  DuplikatBadge,
  PrioritasBadge,
  StatusBadge,
  TerlambatBadge,
} from '../components/laporan/LaporanBadges.jsx';
import ActionPanel from '../components/ActionPanel.jsx';
import StatusTimeline from '../components/StatusTimeline.jsx';
import CompleteReportModal from '../components/CompleteReportModal.jsx';

/**
 * Halaman Detail Laporan beserta komponen ActionPanel, StatusTimeline, dan CompleteReportModal.
 */
export default function LaporanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeUser } = useAuth();

  const [laporan, setLaporan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [flash, setFlash] = useState(location.state?.flash || null);
  const [completeOpen, setCompleteOpen] = useState(false);

  // Juga dipakai sebagai onSuccess oleh ActionPanel & CompleteReportModal:
  // data diperbarui di tempat tanpa menampilkan "Memuat..." lagi.
  async function loadLaporan() {
    try {
      setError(null);
      const data = await apiFetch(`/api/laporan/${id}`);
      setLaporan(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  // Muat saat halaman dibuka, saat id di URL berubah, atau saat pengguna aktif diganti.
  useEffect(() => {
    if (!activeUser) return;
    setLoading(true);
    loadLaporan();
  }, [id, activeUser?.id]);

  async function handleDelete() {
    if (!window.confirm(`Hapus laporan #${laporan.id} "${laporan.judul}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    try {
      setDeleting(true);
      setActionError(null);
      await apiFetch(`/api/laporan/${laporan.id}`, { method: 'DELETE' });
      navigate('/laporan', { state: { flash: `Laporan #${laporan.id} berhasil dihapus.` } });
    } catch (err) {
      setActionError(err.message);
      // Status mungkin sudah berubah (409), muat ulang agar tombol menyesuaikan.
      loadLaporan();
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-xl bg-slate-200 lg:col-span-2 dark:bg-[#1C212A]" />
          <div className="h-52 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
        <p className="text-sm text-rose-700 dark:text-rose-300">{error.message}</p>
        <div className="mt-3 flex justify-center gap-3 text-sm">
          {error.status !== 404 && (
            <button
              type="button"
              onClick={loadLaporan}
              className="font-medium text-[#0165B9] hover:underline dark:text-sky-400"
            >
              Coba Lagi
            </button>
          )}
          <Link
            to="/laporan"
            className="font-medium text-[#0165B9] hover:underline dark:text-sky-400"
          >
            Kembali ke daftar laporan
          </Link>
        </div>
      </div>
    );
  }

  if (!laporan) return null;

  const bisaUbah = bisaUbahLaporan(laporan, activeUser);
  const penugasanAktif = laporan.penugasan.filter((p) => p.aktif);
  const penugasanLama = laporan.penugasan.filter((p) => !p.aktif);

  return (
    <div className="space-y-6">
      <Link
        to="/laporan"
        className="inline-block text-sm font-medium text-[#475569] hover:text-[#0165B9] dark:text-[#94A3B8] dark:hover:text-sky-400"
      >
        &larr; Daftar laporan
      </Link>

      {flash && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash(null)} className="font-medium hover:underline">
            Tutup
          </button>
        </div>
      )}

      {laporan.potensi_duplikat && laporan.status === 'Dilaporkan' && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300">
          Ada laporan aktif lain di lokasi dan kategori yang sama. Admin perlu memverifikasi apakah laporan ini duplikat.
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {actionError}
        </div>
      )}

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-[#232933] dark:bg-[#13171D]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Laporan #{laporan.id}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              {laporan.judul}
            </h1>
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={laporan.status} />
              <PrioritasBadge prioritas={laporan.prioritas} />
              {laporan.terlambat && <TerlambatBadge />}
              {laporan.potensi_duplikat && <DuplikatBadge />}
            </div>
          </div>

          {bisaUbah && (
            <div className="flex gap-2">
              <Link
                to={`/laporan/${laporan.id}/edit`}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-100 dark:border-[#232933] dark:bg-[#1C212A] dark:text-[#F1F5F9] dark:hover:bg-[#232933]"
              >
                Ubah
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
              >
                {deleting ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          )}
        </div>

        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          {laporan.deskripsi}
        </p>

        <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-[#E2E8F0] pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3 dark:border-[#232933]">
          <Info label="Kategori" value={laporan.kategori?.nama} />
          <Info label="Lokasi" value={formatLokasi(laporan.lokasi)} />
          <Info label="Pelapor" value={laporan.pelapor?.nama} />
          <Info label="Dibuat" value={formatTanggal(laporan.waktu_dibuat)} mono />
          <Info
            label="Tenggat SLA"
            value={formatTanggal(laporan.tenggat)}
            highlight={laporan.terlambat}
            mono
          />
          <Info label="Selesai" value={formatTanggal(laporan.waktu_selesai)} mono />
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Teknisi Bertugas
            </h2>
            {penugasanAktif.length === 0 ? (
              <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">
                {penugasanLama.length > 0
                  ? 'Tidak ada teknisi yang aktif bertugas.'
                  : 'Belum ada teknisi yang ditugaskan.'}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E2E8F0] text-sm dark:divide-[#232933]">
                {penugasanAktif.map((p) => (
                  <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                    <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                      {p.teknisi.nama}
                    </span>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {p.teknisi.keahlian} · sejak{' '}
                      <span className="font-mono">{formatTanggal(p.tanggal_tugas)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {penugasanLama.length > 0 && (
              <p className="mt-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Penugasan sebelumnya: {penugasanLama.map((p) => p.teknisi.nama).join(', ')}
              </p>
            )}
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Suku Cadang Terpakai
            </h2>
            {laporan.pemakaian_suku_cadang.length === 0 ? (
              <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">
                Belum ada suku cadang yang dicatat.
              </p>
            ) : (
              <table className="mt-3 min-w-full text-sm">
                <thead className="text-left text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                  <tr>
                    <th className="py-2">Suku cadang</th>
                    <th className="py-2 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#232933]">
                  {laporan.pemakaian_suku_cadang.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 text-[#0F172A] dark:text-[#F1F5F9]">
                        {p.suku_cadang.nama}
                      </td>
                      <td className="py-2.5 text-right font-mono font-medium text-[#475569] dark:text-[#94A3B8]">
                        {p.jumlah}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <StatusTimeline logs={laporan.log_status} />
        </div>

        <div className="space-y-6">
          <ActionPanel
            laporan={laporan}
            onSuccess={loadLaporan}
            onOpenCompleteModal={() => setCompleteOpen(true)}
          />
          <CompleteReportModal
            isOpen={completeOpen}
            laporanId={laporan.id}
            onClose={() => setCompleteOpen(false)}
            onSuccess={loadLaporan}
          />
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, highlight = false, mono = false }) {
  return (
    <div>
      <dt className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">{label}</dt>
      <dd
        className={`mt-0.5 font-medium ${mono ? 'font-mono text-xs' : ''} ${
          highlight
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-[#0F172A] dark:text-[#F1F5F9]'
        }`}
      >
        {value || '-'}
      </dd>
    </div>
  );
}
