import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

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
  const [feedback, setFeedback] = useState(null); // { type, text }

  useEffect(() => {
    setModal(null);
    setFeedback(null);
    setActionError(null);
    setCatatan('');
    setSelectedTeknisi('');
  }, [laporan?.id]);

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
      if (teknisiList === null) loadTeknisi();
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
  const teknisiBertugas = penugasanAktif(laporan);

  const canAssign = role === 'ADMIN' && (status === 'Dilaporkan' || status === 'Ditugaskan');
  const canReject = role === 'ADMIN' && status === 'Dilaporkan';
  const canDuplicate = role === 'ADMIN' && status === 'Dilaporkan';
  const canWork = role === 'TEKNISI' && status === 'Ditugaskan' && isAssignedTo(laporan, activeUser?.id);
  const canComplete =
    role === 'TEKNISI' && status === 'Dikerjakan' && isAssignedTo(laporan, activeUser?.id);

  const adaAksi = canAssign || canReject || canDuplicate || canWork || canComplete;

  const tombolDasar =
    'inline-flex items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium transition-colors ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ' +
    'disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold text-slate-900">Aksi</h2>
      <p className="mt-1 text-xs text-slate-500">
        Tindakan yang tersedia menyesuaikan peran aktif dan status laporan.
      </p>

      {feedback ? (
        <div
          role="status"
          className={`mt-4 rounded-md border px-3 py-2 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {teknisiBertugas.length > 0 ? (
        <div className="mt-4 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">
          <span className="font-medium text-slate-700">Teknisi bertugas:</span>{' '}
          {teknisiBertugas.map((p) => p.teknisi.nama).join(', ')}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {canAssign ? (
          <button
            type="button"
            onClick={() => bukaModal('tugaskan')}
            className={`${tombolDasar} bg-blue-600 text-white hover:bg-blue-700`}
          >
            {status === 'Ditugaskan' ? 'Tugaskan Ulang' : 'Tugaskan Teknisi'}
          </button>
        ) : null}

        {canWork ? (
          <button
            type="button"
            onClick={() => bukaModal('kerjakan')}
            className={`${tombolDasar} bg-amber-500 text-white hover:bg-amber-600`}
          >
            Mulai Kerjakan
          </button>
        ) : null}

        {canComplete ? (
          <button
            type="button"
            onClick={() => (typeof onOpenCompleteModal === 'function' ? onOpenCompleteModal() : undefined)}
            className={`${tombolDasar} bg-emerald-600 text-white hover:bg-emerald-700`}
          >
            Selesaikan Laporan
          </button>
        ) : null}

        {canDuplicate ? (
          <button
            type="button"
            onClick={() => bukaModal('duplikat')}
            className={`${tombolDasar} border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100`}
          >
            Tandai Duplikat
          </button>
        ) : null}

        {canReject ? (
          <button
            type="button"
            onClick={() => bukaModal('tolak')}
            className={`${tombolDasar} border border-rose-200 bg-white text-rose-600 hover:bg-rose-50`}
          >
            Tolak Laporan
          </button>
        ) : null}
      </div>

      {!adaAksi ? (
        <p className="mt-4 rounded-md border border-dashed border-slate-300 px-3 py-4 text-center text-sm text-slate-500">
          {sudahFinal
            ? 'Laporan berstatus final. Tidak ada aksi yang tersedia.'
            : role === 'TEKNISI'
              ? 'Hanya teknisi yang ditugaskan aktif yang dapat mengerjakan atau menyelesaikan laporan ini.'
              : 'Tidak ada aksi yang tersedia untuk peran ini pada status laporan saat ini.'}
        </p>
      ) : null}

      {modal ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
              <h3 className="text-base font-semibold text-slate-900">{JUDUL_MODAL[modal]}</h3>
              <button
                type="button"
                onClick={tutupModal}
                disabled={submitting}
                aria-label="Tutup"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <form onSubmit={kirimAksi}>
              <div className="space-y-4 px-5 py-4">
                {modal === 'tugaskan' ? (
                  <div>
                    <label htmlFor="teknisi-select" className="mb-1 block text-sm font-medium text-slate-700">
                      Teknisi
                    </label>

                    {loadingTeknisi ? (
                      <div className="h-10 animate-pulse rounded-md bg-slate-100" aria-hidden="true" />
                    ) : errorTeknisi ? (
                      <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                        <p>{errorTeknisi}</p>
                        <button
                          type="button"
                          onClick={loadTeknisi}
                          className="mt-2 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                          Coba Lagi
                        </button>
                      </div>
                    ) : teknisiList && teknisiList.length === 0 ? (
                      <p className="rounded-md border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-500">
                        Belum ada data teknisi. Tambahkan melalui halaman Master Data Teknisi.
                      </p>
                    ) : (
                      <select
                        id="teknisi-select"
                        value={selectedTeknisi}
                        onChange={(e) => setSelectedTeknisi(e.target.value)}
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      >
                        <option value="">— Pilih teknisi —</option>
                        {(teknisiList || []).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.nama}
                            {t.keahlian ? ` — ${t.keahlian}` : ''}
                            {typeof t.batas_tugas_aktif === 'number'
                              ? ` (maks ${t.batas_tugas_aktif} tugas)`
                              : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : null}

                <div>
                  <label htmlFor="catatan-input" className="mb-1 block text-sm font-medium text-slate-700">
                    Catatan <span className="font-normal text-slate-400">(opsional)</span>
                  </label>
                  <textarea
                    id="catatan-input"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder="Tambahkan keterangan untuk audit log..."
                    className="w-full resize-none rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                  <p className="mt-1 text-right text-xs text-slate-400">{catatan.length}/500</p>
                </div>

                {actionError ? (
                  <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    {actionError}
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
                <button
                  type="button"
                  onClick={tutupModal}
                  disabled={submitting}
                  className={`${tombolDasar} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || (modal === 'tugaskan' && (!selectedTeknisi || loadingTeknisi || !!errorTeknisi))}
                  className={`${tombolDasar} bg-blue-600 text-white hover:bg-blue-700`}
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
