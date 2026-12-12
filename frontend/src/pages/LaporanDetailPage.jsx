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
        <div className="h-44 animate-pulse rounded-2xl bg-subtle" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-2xl bg-subtle lg:col-span-8" />
          <div className="h-52 animate-pulse rounded-2xl bg-subtle lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="surface-card p-6 text-center">
        <p className="text-sm text-danger">{error.message}</p>
        <div className="mt-3 flex justify-center gap-4 text-sm">
          {error.status !== 404 && (
            <button type="button" onClick={loadLaporan} className="font-medium text-accent-ink hover:underline">
              Coba Lagi
            </button>
          )}
          <Link to="/laporan" className="font-medium text-accent-ink hover:underline">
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
    <div className="animate-fade-up space-y-6">
      <Link to="/laporan" className="inline-block text-sm font-medium text-ink-muted hover:text-accent-ink">
        Daftar laporan
      </Link>

      {flash && (
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash(null)} className="font-medium hover:underline">
            Tutup
          </button>
        </div>
      )}

      {laporan.potensi_duplikat && laporan.status === 'Dilaporkan' && (
        <div className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning">
          Ada laporan aktif lain di lokasi dan kategori yang sama. Admin perlu memverifikasi apakah laporan ini duplikat.
        </div>
      )}

      {actionError && (
        <div role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      <section className="surface-card p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <p className="font-mono text-xs font-medium text-ink-muted">
              Laporan #{laporan.id}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-ink">{laporan.judul}</h1>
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
                className="rounded-full bg-subtle px-4 py-2 text-sm font-medium text-ink transition-colors hover:opacity-85"
              >
                Ubah
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-full bg-danger-soft px-4 py-2 text-sm font-medium text-danger transition-colors hover:opacity-85 disabled:opacity-50"
              >
                {deleting ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          )}
        </div>

        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
          {laporan.deskripsi}
        </p>

        <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-hairline pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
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

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="surface-card p-6">
            <h2 className="text-[15px] font-semibold text-ink">Teknisi bertugas</h2>
            {penugasanAktif.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">
                {penugasanLama.length > 0
                  ? 'Tidak ada teknisi yang aktif bertugas.'
                  : 'Belum ada teknisi yang ditugaskan.'}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline text-sm">
                {penugasanAktif.map((p) => (
                  <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                    <span className="font-medium text-ink">{p.teknisi.nama}</span>
                    <span className="text-xs text-ink-muted">
                      {p.teknisi.keahlian} — sejak{' '}
                      <span className="font-mono">{formatTanggal(p.tanggal_tugas)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {penugasanLama.length > 0 && (
              <p className="mt-3 text-xs text-ink-muted">
                Penugasan sebelumnya: {penugasanLama.map((p) => p.teknisi.nama).join(', ')}
              </p>
            )}
          </section>

          <section className="surface-card p-6">
            <h2 className="text-[15px] font-semibold text-ink">Suku cadang terpakai</h2>
            {laporan.pemakaian_suku_cadang.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Belum ada suku cadang yang dicatat.</p>
            ) : (
              <table className="mt-3 min-w-full text-sm">
                <thead className="text-left text-xs font-medium text-ink-muted">
                  <tr>
                    <th className="py-2">Suku cadang</th>
                    <th className="py-2 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {laporan.pemakaian_suku_cadang.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 text-ink">{p.suku_cadang.nama}</td>
                      <td className="py-2.5 text-right font-mono font-medium text-ink-secondary">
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

        <div className="space-y-6 lg:col-span-4">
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
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd
        className={`mt-0.5 font-medium ${mono ? 'font-mono text-xs' : ''} ${
          highlight ? 'text-danger' : 'text-ink'
        }`}
      >
        {value || '-'}
      </dd>
    </div>
  );
}
