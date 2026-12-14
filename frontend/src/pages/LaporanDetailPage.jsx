import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, getCached } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { bisaUbahLaporan, formatLokasi, formatTanggal } from '../lib/laporan.js';
import { IconCheck, IconChevronLeft } from '../components/Icons.jsx';
import {
  DuplikatBadge,
  PrioritasBadge,
  StatusBadge,
  TerlambatBadge,
} from '../components/laporan/LaporanBadges.jsx';
import ActionPanel from '../components/ActionPanel.jsx';
import StatusTimeline from '../components/StatusTimeline.jsx';
import CompleteReportModal from '../components/CompleteReportModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const LIFECYCLE_STEPS = ['Dilaporkan', 'Ditugaskan', 'Dikerjakan', 'Selesai'];

function WorkflowStepper({ status }) {
  const isTerminalClosed = status === 'Ditolak' || status === 'Duplikat';

  if (isTerminalClosed) {
    return (
      <div className="mt-5 flex items-center justify-between gap-3 rounded-md border border-hairline bg-subtle/60 px-3.5 py-2.5 text-xs text-ink-secondary">
        <span>
          Alur dihentikan dengan status akhir <strong className="text-ink">{status}</strong>.
        </span>
        <StatusBadge status={status} />
      </div>
    );
  }

  const activeIdx = LIFECYCLE_STEPS.indexOf(status);

  return (
    <ol
      aria-label="Tahapan status laporan"
      className="mt-5 grid grid-cols-2 gap-2 border-t border-hairline pt-4 sm:grid-cols-4"
    >
      {LIFECYCLE_STEPS.map((step, idx) => {
        const isDone = activeIdx > idx || status === 'Selesai';
        const isCurrent = activeIdx === idx && status !== 'Selesai';

        return (
          <li
            key={step}
            className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs ${
              isCurrent
                ? 'border-accent/40 bg-accent-soft font-semibold text-accent-ink'
                : isDone
                  ? 'border-hairline bg-subtle/60 font-medium text-ink'
                  : 'border-hairline bg-canvas text-ink-muted'
            }`}
          >
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] ${
                isCurrent
                  ? 'bg-accent text-white'
                  : isDone
                    ? 'bg-success-soft text-success'
                    : 'bg-subtle text-ink-muted'
              }`}
            >
              {isDone ? <IconCheck className="h-3 w-3" /> : idx + 1}
            </span>
            <span className="truncate">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Halaman Detail Laporan beserta komponen ActionPanel, StatusTimeline, dan CompleteReportModal.
 */
export default function LaporanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeUser } = useAuth();

  const detailPath = `/api/laporan/${id}`;
  const [laporan, setLaporan] = useState(() => getCached(detailPath));
  const [loading, setLoading] = useState(() => !getCached(detailPath));
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [flash, setFlash] = useState(location.state?.flash || null);
  const [completeOpen, setCompleteOpen] = useState(false);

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

  useEffect(() => {
    if (!activeUser) return;
    const cached = getCached(detailPath);
    if (cached) {
      setLaporan(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    loadLaporan();
  }, [id, activeUser?.id]);

  async function handleConfirmDelete() {
    if (!laporan) return;
    try {
      setDeleting(true);
      setActionError(null);
      await apiFetch(`/api/laporan/${laporan.id}`, { method: 'DELETE' });
      setConfirmDeleteOpen(false);
      navigate('/laporan', { state: { flash: `Laporan #${laporan.id} berhasil dihapus.` } });
    } catch (err) {
      setActionError(err.message);
      setConfirmDeleteOpen(false);
      loadLaporan();
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-5 w-36 animate-pulse rounded bg-subtle" />
        <div className="h-48 animate-pulse rounded-lg bg-subtle" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-lg bg-subtle lg:col-span-8" />
          <div className="h-52 animate-pulse rounded-lg bg-subtle lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="surface-card p-8 text-center">
        <p className="text-sm text-danger">{error.message}</p>
        <div className="mt-4 flex justify-center gap-4 text-sm">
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
    <div className="animate-fade-up space-y-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-muted">
        <Link
          to="/laporan"
          className="inline-flex items-center gap-1 font-medium transition-colors hover:text-accent-ink"
        >
          <IconChevronLeft className="h-4 w-4" />
          <span>Daftar Laporan</span>
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-mono text-xs text-ink">#{laporan.id}</span>
      </nav>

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

      {laporan.potensi_duplikat && laporan.status === 'Dilaporkan' && (
        <div className="rounded-lg border border-warning/25 bg-warning-soft px-4 py-3 text-sm text-warning">
          Ada laporan aktif lain di lokasi dan kategori yang sama. Admin perlu memverifikasi apakah laporan ini duplikat.
        </div>
      )}

      {actionError && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      <section className="surface-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="font-mono text-xs font-medium text-ink-muted">
              Laporan #{laporan.id}
            </p>
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{laporan.judul}</h1>
            <div className="flex flex-wrap items-center gap-3.5">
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
                className="inline-flex h-9 items-center rounded-md border border-hairline bg-surface px-3.5 text-sm font-medium text-ink transition-all hover:bg-subtle active:scale-[0.98]"
              >
                Ubah
              </Link>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={deleting}
                className="inline-flex h-9 items-center rounded-md border border-danger/30 px-3.5 text-sm font-medium text-danger transition-all hover:bg-danger-soft active:scale-[0.98] disabled:opacity-50"
              >
                {deleting ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          )}
        </div>

        <WorkflowStepper status={laporan.status} />

        <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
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
          <Info
            label="Selesai"
            value={laporan.waktu_selesai ? formatTanggal(laporan.waktu_selesai) : 'Belum selesai'}
            muted={!laporan.waktu_selesai}
            mono={Boolean(laporan.waktu_selesai)}
          />
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="surface-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-ink">Teknisi Bertugas</h2>
            {penugasanAktif.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">
                {penugasanLama.length > 0
                  ? 'Tidak ada teknisi yang aktif bertugas.'
                  : 'Belum ada teknisi yang ditugaskan.'}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline text-sm">
                {penugasanAktif.map((p) => (
                  <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <span className="font-medium text-ink">{p.teknisi.nama}</span>
                    <span className="text-xs text-ink-muted">
                      {p.teknisi.keahlian} - sejak{' '}
                      <span className="font-mono">{formatTanggal(p.tanggal_tugas)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {penugasanLama.length > 0 && (
              <p className="mt-3 border-t border-hairline pt-3 text-xs text-ink-muted">
                Penugasan sebelumnya: {penugasanLama.map((p) => p.teknisi.nama).join(', ')}
              </p>
            )}
          </section>

          <section className="surface-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-ink">Suku Cadang Terpakai</h2>
            {laporan.pemakaian_suku_cadang.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Belum ada suku cadang yang dicatat.</p>
            ) : (
              <table className="mt-3 min-w-full text-sm">
                <thead className="border-b border-hairline text-left text-xs font-medium text-ink-muted">
                  <tr>
                    <th className="py-2">Suku cadang</th>
                    <th className="py-2 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {laporan.pemakaian_suku_cadang.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 text-ink">{p.suku_cadang.nama}</td>
                      <td className="py-2.5 text-right font-mono font-medium tabular-nums text-ink-secondary">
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

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        title={`Hapus Laporan #${laporan.id}`}
        message={`Laporan "${laporan.judul}" akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Laporan"
        cancelLabel="Batal"
        tone="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}

function Info({ label, value, highlight = false, mono = false, muted = false }) {
  return (
    <div>
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd
        className={`mt-0.5 font-medium ${mono ? 'font-mono text-xs' : ''} ${
          highlight ? 'text-danger' : muted ? 'text-ink-muted' : 'text-ink'
        }`}
      >
        {value || '-'}
      </dd>
    </div>
  );
}
