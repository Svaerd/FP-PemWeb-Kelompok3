import { useCallback, useEffect, useState } from 'react';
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

/**
 * Kerangka Detail Laporan (Anggota 2).
 * Slot integrasi Tahap 2 (kontrak props di AGENTS.md):
 *   - ActionPanel      (Anggota 3): { laporan, onSuccess: reload, onOpenCompleteModal }
 *   - StatusTimeline   (Anggota 3): { logs: laporan.log_status }
 *   - CompleteReportModal (Anggota 4): { isOpen, laporanId, onClose, onSuccess: reload }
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

  // Dipakai ulang sebagai onSuccess oleh ActionPanel & CompleteReportModal.
  const reload = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const data = await apiFetch(`/api/laporan/${id}`);
      setLaporan(data);
    } catch (err) {
      setError(err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (activeUser) reload();
  }, [reload, activeUser?.id]);

  // Pesan sukses dari halaman form cukup tampil sekali.
  useEffect(() => {
    if (location.state?.flash) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, []);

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
      reload({ silent: true });
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-500">Memuat detail laporan...</p>;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="text-sm text-rose-700">{error.message}</p>
        <div className="mt-3 flex justify-center gap-3 text-sm">
          {error.status !== 404 && (
            <button type="button" onClick={() => reload()} className="font-medium text-slate-700 hover:underline">
              Coba lagi
            </button>
          )}
          <Link to="/laporan" className="font-medium text-slate-700 hover:underline">Kembali ke daftar laporan</Link>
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
      <Link to="/laporan" className="text-sm text-slate-500 hover:text-slate-900">&larr; Daftar laporan</Link>

      {flash && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash(null)} className="text-emerald-700 hover:underline">Tutup</button>
        </div>
      )}

      {laporan.potensi_duplikat && laporan.status === 'Dilaporkan' && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
          Ada laporan aktif lain di lokasi dan kategori yang sama. Admin perlu memverifikasi apakah laporan ini duplikat.
        </div>
      )}

      {actionError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {actionError}
        </div>
      )}

      <section className="rounded-lg border border-slate-200 bg-white shadow-xs p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Laporan #{laporan.id}</p>
            <h1 className="text-2xl font-bold text-slate-900">{laporan.judul}</h1>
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
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Ubah
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              >
                {deleting ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          )}
        </div>

        <p className="mt-4 whitespace-pre-line text-sm text-slate-700">{laporan.deskripsi}</p>

        <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Kategori" value={laporan.kategori?.nama} />
          <Info label="Lokasi" value={formatLokasi(laporan.lokasi)} />
          <Info label="Pelapor" value={laporan.pelapor?.nama} />
          <Info label="Dibuat" value={formatTanggal(laporan.waktu_dibuat)} />
          <Info label="Tenggat SLA" value={formatTanggal(laporan.tenggat)} highlight={laporan.terlambat} />
          <Info label="Selesai" value={formatTanggal(laporan.waktu_selesai)} />
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="rounded-lg border border-slate-200 bg-white shadow-xs p-5">
            <h2 className="text-sm font-semibold text-slate-900">Teknisi Bertugas</h2>
            {penugasanAktif.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                {penugasanLama.length > 0 ? 'Tidak ada teknisi yang aktif bertugas.' : 'Belum ada teknisi yang ditugaskan.'}
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-200 text-sm">
                {penugasanAktif.map((p) => (
                  <li key={p.id} className="flex justify-between py-2">
                    <span className="font-medium text-slate-800">{p.teknisi.nama}</span>
                    <span className="text-slate-500">{p.teknisi.keahlian} · sejak {formatTanggal(p.tanggal_tugas)}</span>
                  </li>
                ))}
              </ul>
            )}
            {penugasanLama.length > 0 && (
              <p className="mt-2 text-xs text-slate-400">
                Penugasan sebelumnya: {penugasanLama.map((p) => p.teknisi.nama).join(', ')}
              </p>
            )}
          </section>

          <section className="rounded-lg border border-slate-200 bg-white shadow-xs p-5">
            <h2 className="text-sm font-semibold text-slate-900">Suku Cadang Terpakai</h2>
            {laporan.pemakaian_suku_cadang.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Belum ada suku cadang yang dicatat.</p>
            ) : (
              <table className="mt-2 min-w-full text-sm">
                <thead className="text-left text-slate-700">
                  <tr>
                    <th className="py-1.5 font-semibold">Suku cadang</th>
                    <th className="py-1.5 font-semibold text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {laporan.pemakaian_suku_cadang.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 text-slate-800">{p.suku_cadang.nama}</td>
                      <td className="py-2 text-right text-slate-700">{p.jumlah}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {/* Slot Tahap 2: <StatusTimeline logs={laporan.log_status} /> (Anggota 3) */}
          <IntegrationSlot
            title="Linimasa Status"
            owner="StatusTimeline, Anggota 3"
            note={`${laporan.log_status.length} entri riwayat status siap ditampilkan.`}
          />
        </div>

        <div className="space-y-4">
          {/*
            Slot Tahap 2:
            <ActionPanel laporan={laporan} onSuccess={() => reload({ silent: true })}
                         onOpenCompleteModal={() => setCompleteOpen(true)} />   (Anggota 3)
            <CompleteReportModal isOpen={completeOpen} laporanId={laporan.id}
                                 onClose={() => setCompleteOpen(false)}
                                 onSuccess={() => reload({ silent: true })} />    (Anggota 4)
          */}
          <IntegrationSlot
            title="Aksi"
            owner="ActionPanel (Anggota 3) & CompleteReportModal (Anggota 4)"
            note="Tombol tugaskan, kerjakan, selesaikan, tolak, dan tandai duplikat muncul di sini sesuai peran dan status."
          />
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, highlight = false }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`mt-0.5 font-medium ${highlight ? 'text-rose-600' : 'text-slate-800'}`}>{value || '-'}</dd>
    </div>
  );
}

function IntegrationSlot({ title, owner, note }) {
  return (
    <section className="rounded-lg border border-dashed border-slate-300 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">Diisi oleh {owner} saat integrasi Tahap 2.</p>
      <p className="mt-2 text-sm text-slate-600">{note}</p>
    </section>
  );
}
