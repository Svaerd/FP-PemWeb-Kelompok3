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
  const teknisiBertugas = penugasanAktif(laporan);

  const canAssign = role === 'ADMIN' && (status === 'Dilaporkan' || status === 'Ditugaskan');
  const canReject = role === 'ADMIN' && status === 'Dilaporkan';
  const canDuplicate = role === 'ADMIN' && status === 'Dilaporkan';
  const canWork = role === 'TEKNISI' && status === 'Ditugaskan' && isAssignedTo(laporan, activeUser?.id);
  const canComplete =
    role === 'TEKNISI' && status === 'Dikerjakan' && isAssignedTo(laporan, activeUser?.id);

  const adaAksi = canAssign || canReject || canDuplicate || canWork || canComplete;

  const tombolDasar =
    'inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.98] ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0165B9] ' +
    'disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <section className="surface-card p-6">
      <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">Aksi</h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Tindakan menyesuaikan peran aktif dan status laporan.
      </p>

      {feedback ? (
        <div
          role="status"
          className={`mt-4 rounded-xl px-3.5 py-2.5 text-sm ring-1 ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300'
              : 'bg-rose-500/10 text-rose-700 ring-rose-500/25 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {teknisiBertugas.length > 0 ? (
        <div className="mt-4 rounded-xl bg-slate-900/[0.03] px-3.5 py-2.5 text-sm text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">
          <span className="font-medium text-[#0F172A] dark:text-white">Teknisi bertugas:</span>{' '}
          {teknisiBertugas.map((p) => p.teknisi.nama).join(', ')}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {canAssign ? (
          <button
            type="button"
            onClick={() => bukaModal('tugaskan')}
            className={`${tombolDasar} bg-[#0165B9] text-white hover:bg-[#0277D4]`}
          >
            {status === 'Ditugaskan' ? 'Tugaskan Ulang' : 'Tugaskan Teknisi'}
          </button>
        ) : null}

        {canWork ? (
          <button
            type="button"
            onClick={() => bukaModal('kerjakan')}
            className={`${tombolDasar} bg-amber-600 text-white hover:bg-amber-700`}
          >
            Mulai Kerjakan
          </button>
        ) : null}

        {canComplete ? (
          <button
            type="button"
            onClick={() => (typeof onOpenCompleteModal === 'function' ? onOpenCompleteModal() : undefined)}
            className={`${tombolDasar} bg-[#16A394] text-white hover:bg-[#12897C]`}
          >
            Selesaikan Laporan
          </button>
        ) : null}

        {canDuplicate ? (
          <button
            type="button"
            onClick={() => bukaModal('duplikat')}
            className={`${tombolDasar} bg-purple-500/10 text-purple-700 ring-1 ring-purple-500/25 hover:bg-purple-500/20 dark:text-purple-300`}
          >
            Tandai Duplikat
          </button>
        ) : null}

        {canReject ? (
          <button
            type="button"
            onClick={() => bukaModal('tolak')}
            className={`${tombolDasar} bg-rose-500/10 text-rose-700 ring-1 ring-rose-500/25 hover:bg-rose-500/20 dark:text-rose-400`}
          >
            Tolak Laporan
          </button>
        ) : null}
      </div>

      {!adaAksi ? (
        <p className="mt-4 rounded-xl bg-slate-900/[0.025] px-3.5 py-4 text-center text-sm text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
          {sudahFinal
            ? 'Laporan berstatus final. Tidak ada aksi yang tersedia.'
            : role === 'TEKNISI'
              ? 'Hanya teknisi yang ditugaskan aktif yang dapat mengerjakan atau menyelesaikan laporan ini.'
              : 'Tidak ada aksi yang tersedia untuk peran ini pada status laporan saat ini.'}
        </p>
      ) : null}

      {modal ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="surface-card w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-900/[0.06] px-6 py-4 dark:border-white/[0.06]">
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                {JUDUL_MODAL[modal]}
              </h3>
              <button
                type="button"
                onClick={tutupModal}
                disabled={submitting}
                aria-label="Tutup"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/[0.05] hover:text-[#0F172A] disabled:opacity-50 dark:hover:bg-white/[0.06] dark:hover:text-white"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <form onSubmit={kirimAksi}>
              <div className="space-y-4 px-6 py-5">
                {modal === 'tugaskan' ? (
                  <div>
                    <label
                      htmlFor="teknisi-select"
                      className="mb-1.5 block text-sm font-medium text-[#0F172A] dark:text-slate-100"
                    >
                      Teknisi
                    </label>

                    {loadingTeknisi ? (
                      <div className="h-10 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" aria-hidden="true" />
                    ) : errorTeknisi ? (
                      <div className="rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-500/20 dark:text-rose-300">
                        <p>{errorTeknisi}</p>
                        <button
                          type="button"
                          onClick={loadTeknisi}
                          className="mt-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-rose-700 ring-1 ring-rose-300 dark:bg-[#14171D] dark:text-rose-300 dark:ring-rose-500/30"
                        >
                          Coba Lagi
                        </button>
                      </div>
                    ) : teknisiList && teknisiList.length === 0 ? (
                      <p className="rounded-xl bg-slate-900/[0.03] px-3.5 py-3 text-sm text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                        Belum ada data teknisi. Tambahkan melalui halaman Master Data Teknisi.
                      </p>
                    ) : (
                      <select
                        id="teknisi-select"
                        value={selectedTeknisi}
                        onChange={(e) => setSelectedTeknisi(e.target.value)}
                        className="field-input w-full"
                      >
                        <option value="">— Pilih teknisi —</option>
                        {(teknisiList || []).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.nama}
                            {t.keahlian ? ` — ${t.keahlian}` : ''}
                            {typeof t.batas_tugas_aktif === 'number'
                              ? ` (${t.tugas_aktif ?? 0}/${t.batas_tugas_aktif} tugas)`
                              : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="catatan-input"
                    className="mb-1.5 block text-sm font-medium text-[#0F172A] dark:text-slate-100"
                  >
                    Catatan <span className="font-normal text-slate-400">(opsional)</span>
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
                  <p className="mt-1 text-right font-mono text-xs text-slate-400">
                    {catatan.length}/500
                  </p>
                </div>

                {actionError ? (
                  <div
                    role="alert"
                    className="rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-500/20 dark:text-rose-300"
                  >
                    {actionError}
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-900/[0.06] px-6 py-4 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={tutupModal}
                  disabled={submitting}
                  className={`${tombolDasar} bg-slate-900/[0.05] text-[#0F172A] hover:bg-slate-900/[0.09] dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.1]`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || (modal === 'tugaskan' && (!selectedTeknisi || loadingTeknisi || !!errorTeknisi))}
                  className={`${tombolDasar} bg-[#0165B9] text-white hover:bg-[#0277D4]`}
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
