import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { IconClose } from './Icons.jsx';

const STATUS_FINAL = ['Selesai', 'Ditolak', 'Duplikat'];

const JUDUL_MODAL = {
  tugaskan: 'Tugaskan Teknisi',
  kerjakan: 'Mulai Kerjakan Laporan',
  tolak: 'Tolak Laporan',
  duplikat: 'Tandai Duplikat',
};

const TOMBOL_MODAL = {
  tugaskan: 'Tugaskan',
  kerjakan: 'Mulai Kerjakan',
  tolak: 'Tolak Laporan',
  duplikat: 'Tandai Duplikat',
};

function penugasanAktif(laporan) {
  const list = Array.isArray(laporan?.penugasan) ? laporan.penugasan : [];
  return list.filter((p) => p && p.aktif !== false && p.teknisi);
}

function isAssignedTo(laporan, userId) {
  if (!userId) return false;
  return penugasanAktif(laporan).some((p) => p.teknisi.user_id === userId);
}

export default function ActionPanel({ laporan, onSuccess, onOpenCompleteModal }) {
  const { activeUser } = useAuth();

  const [modal, setModal] = useState(null); // 'tugaskan' | 'kerjakan' | 'tolak' | 'duplikat'
  const [catatan, setCatatan] = useState('');
  const [selectedTeknisi, setSelectedTeknisi] = useState('');
  const [teknisiList, setTeknisiList] = useState(null);
  const [loadingTeknisi, setLoadingTeknisi] = useState(false);
  const [errorTeknisi, setErrorTeknisi] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setModal(null);
    setFeedback(null);
    setActionError(null);
    setCatatan('');
    setSelectedTeknisi('');
  }, [laporan?.id]);

  useEffect(() => {
    if (!modal) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        setModal(null);
        setActionError(null);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [modal, submitting]);

  const loadTeknisi = useCallback(async () => {
    setLoadingTeknisi(true);
    setErrorTeknisi(null);
    try {
      const res = await apiFetch('/api/teknisi');
      const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      setTeknisiList(list);
      if (list.length === 1) setSelectedTeknisi(String(list[0].id));
    } catch (err) {
      setErrorTeknisi(err?.message || 'Gagal memuat daftar teknisi');
    } finally {
      setLoadingTeknisi(false);
    }
  }, []);

  function bukaModal(action) {
    setModal(action);
    setCatatan('');
    setActionError(null);
    setFeedback(null);
    if (action === 'tugaskan') {
      setSelectedTeknisi('');
      loadTeknisi();
    }
  }

  function tutupModal() {
    if (submitting) return;
    setModal(null);
    setActionError(null);
  }

  async function kirimAksi(event) {
    event?.preventDefault?.();
    if (!modal || submitting || !laporan?.id) return;

    if (modal === 'tugaskan' && !selectedTeknisi) {
      setActionError('Pilih teknisi terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setActionError(null);
    try {
      if (modal === 'tugaskan') {
        await apiFetch(`/api/laporan/${laporan.id}/tugaskan`, {
          method: 'POST',
          body: {
            teknisi_id: Number(selectedTeknisi),
            catatan: catatan.trim() || undefined,
          },
        });
      } else {
        await apiFetch(`/api/laporan/${laporan.id}/${modal}`, {
          method: 'POST',
          body: { catatan: catatan.trim() || undefined },
        });
      }

      const pesanSukses =
        modal === 'tugaskan'
          ? 'Teknisi berhasil ditugaskan.'
          : modal === 'kerjakan'
            ? 'Laporan mulai dikerjakan.'
            : modal === 'tolak'
              ? 'Laporan ditolak.'
              : 'Laporan ditandai duplikat.';

      setModal(null);
      setCatatan('');
      setFeedback({ type: 'success', text: pesanSukses });
      if (typeof onSuccess === 'function') await onSuccess();
    } catch (err) {
      setActionError(err?.message || 'Aksi gagal dijalankan');
    } finally {
      setSubmitting(false);
    }
  }

  const role = activeUser?.role;
  const status = laporan?.status;
  const sudahFinal = STATUS_FINAL.includes(status);

  const canAssign = role === 'ADMIN' && (status === 'Dilaporkan' || status === 'Ditugaskan');
  const canReject = role === 'ADMIN' && status === 'Dilaporkan';
  const canDuplicate = role === 'ADMIN' && status === 'Dilaporkan';
  const canWork = role === 'TEKNISI' && status === 'Ditugaskan' && isAssignedTo(laporan, activeUser?.id);
  const canComplete =
    role === 'TEKNISI' && status === 'Dikerjakan' && isAssignedTo(laporan, activeUser?.id);

  const adaAksi = canAssign || canReject || canDuplicate || canWork || canComplete;

  const tombolDasar =
    'inline-flex items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium transition-all active:scale-[0.98] ' +
    'disabled:cursor-not-allowed disabled:opacity-60';

  const confirmToneClass =
    modal === 'tolak'
      ? 'bg-danger-solid text-white hover:opacity-90'
      : 'bg-accent text-white hover:bg-accent-hover';

  return (
    <section className="surface-card p-5 sm:p-6">
      <h2 className="text-base font-semibold text-ink">Aksi</h2>
      <p className="mt-1 text-xs text-ink-muted">
        Tindakan menyesuaikan peran aktif dan status laporan.
      </p>

      {feedback ? (
        <div
          role="status"
          className={`mt-4 rounded-md px-3.5 py-2.5 text-sm ${
            feedback.type === 'success'
              ? 'bg-success-soft text-success'
              : 'bg-danger-soft text-danger'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {adaAksi ? (
        <div className="mt-4 flex flex-col gap-2">
          {canAssign ? (
            <button
              type="button"
              onClick={() => bukaModal('tugaskan')}
              className={`${tombolDasar} w-full bg-accent text-white hover:bg-accent-hover`}
            >
              {status === 'Ditugaskan' ? 'Tugaskan Ulang' : 'Tugaskan Teknisi'}
            </button>
          ) : null}

          {canWork ? (
            <button
              type="button"
              onClick={() => bukaModal('kerjakan')}
              className={`${tombolDasar} w-full bg-accent text-white hover:bg-accent-hover`}
            >
              Mulai Kerjakan
            </button>
          ) : null}

          {canComplete ? (
            <button
              type="button"
              onClick={() => (typeof onOpenCompleteModal === 'function' ? onOpenCompleteModal() : undefined)}
              className={`${tombolDasar} w-full bg-success-solid text-white hover:opacity-90`}
            >
              Selesaikan Laporan
            </button>
          ) : null}

          {canDuplicate ? (
            <button
              type="button"
              onClick={() => bukaModal('duplikat')}
              className={`${tombolDasar} w-full border border-hairline bg-surface text-ink hover:bg-subtle`}
            >
              Tandai Duplikat
            </button>
          ) : null}

          {canReject ? (
            <button
              type="button"
              onClick={() => bukaModal('tolak')}
              className={`${tombolDasar} w-full border border-danger/30 text-danger hover:bg-danger-soft`}
            >
              Tolak Laporan
            </button>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 border-t border-hairline pt-4 text-sm text-ink-muted">
          {sudahFinal
            ? 'Laporan berstatus final. Tidak ada aksi yang tersedia.'
            : role === 'TEKNISI'
              ? 'Hanya teknisi yang ditugaskan aktif yang dapat mengerjakan atau menyelesaikan laporan ini.'
              : 'Tidak ada aksi yang tersedia untuk peran ini pada status laporan saat ini.'}
        </p>
      )}

      {modal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="action-modal-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) tutupModal();
          }}
        >
          <div className="surface-card w-full max-w-md overflow-hidden shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4">
              <h3 id="action-modal-title" className="text-base font-semibold text-ink">
                {JUDUL_MODAL[modal]}
              </h3>
              <button
                type="button"
                onClick={tutupModal}
                disabled={submitting}
                aria-label="Tutup dialog"
                className="rounded-md p-1 text-ink-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-50"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={kirimAksi}>
              <div className="space-y-4 px-5 py-4">
                {modal === 'tugaskan' ? (
                  <div>
                    <label htmlFor="teknisi-select" className="mb-1.5 block text-sm font-medium text-ink">
                      Teknisi
                    </label>

                    {loadingTeknisi ? (
                      <div className="h-10 animate-pulse rounded-md bg-subtle" aria-hidden="true" />
                    ) : errorTeknisi ? (
                      <div className="rounded-md bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
                        <p>{errorTeknisi}</p>
                        <button
                          type="button"
                          onClick={loadTeknisi}
                          className="mt-2 rounded-md border border-hairline bg-surface px-3 py-1 text-xs font-medium text-danger"
                        >
                          Coba Lagi
                        </button>
                      </div>
                    ) : teknisiList && teknisiList.length === 0 ? (
                      <p className="text-sm text-ink-muted">
                        Belum ada data teknisi. Tambahkan melalui halaman Master Data Teknisi.
                      </p>
                    ) : (
                      <select
                        id="teknisi-select"
                        value={selectedTeknisi}
                        onChange={(e) => setSelectedTeknisi(e.target.value)}
                        className="field-input w-full"
                      >
                        <option value="">Pilih teknisi</option>
                        {(teknisiList || []).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.nama}
                            {t.keahlian ? ` (${t.keahlian})` : ''}
                            {typeof t.batas_tugas_aktif === 'number'
                              ? ` - ${t.tugas_aktif ?? 0}/${t.batas_tugas_aktif} tugas`
                              : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : null}

                <div>
                  <label htmlFor="catatan-input" className="mb-1.5 block text-sm font-medium text-ink">
                    Catatan <span className="font-normal text-ink-muted">(opsional)</span>
                  </label>
                  <textarea
                    id="catatan-input"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder="Tambahkan keterangan untuk audit log..."
                    className="field-input w-full resize-none"
                  />
                  <p className="mt-1 text-right font-mono text-xs text-ink-muted">
                    {catatan.length}/500
                  </p>
                </div>

                {actionError ? (
                  <div role="alert" className="rounded-md bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
                    {actionError}
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end gap-2 border-t border-hairline bg-subtle/40 px-5 py-3.5">
                <button
                  type="button"
                  onClick={tutupModal}
                  disabled={submitting}
                  className={`${tombolDasar} border border-hairline bg-surface text-ink hover:bg-subtle`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || (modal === 'tugaskan' && (!selectedTeknisi || loadingTeknisi || !!errorTeknisi))}
                  className={`${tombolDasar} ${confirmToneClass}`}
                >
                  {submitting ? 'Memproses...' : TOMBOL_MODAL[modal]}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
