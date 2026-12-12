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
    'inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0165B9] ' +
    'disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]">
      <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Aksi</h2>
      <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
        Tindakan yang tersedia menyesuaikan peran aktif dan status laporan.
      </p>

      {feedback ? (
        <div
          role="status"
          className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {teknisiBertugas.length > 0 ? (
        <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#475569] dark:border-[#232933] dark:bg-[#1C212A]/60 dark:text-[#94A3B8]">
          <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">Teknisi bertugas:</span>{' '}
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
            className={`${tombolDasar} border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 dark:border-purple-500/30 dark:bg-purple-500/10 dark:text-purple-300 dark:hover:bg-purple-500/20`}
          >
            Tandai Duplikat
          </button>
        ) : null}

        {canReject ? (
          <button
            type="button"
            onClick={() => bukaModal('tolak')}
            className={`${tombolDasar} border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20`}
          >
            Tolak Laporan
          </button>
        ) : null}
      </div>

      {!adaAksi ? (
        <p className="mt-4 rounded-lg border border-dashed border-[#E2E8F0] px-3 py-4 text-center text-sm text-[#64748B] dark:border-[#232933] dark:text-[#94A3B8]">
          {sudahFinal
            ? 'Laporan berstatus final. Tidak ada aksi yang tersedia.'
            : role === 'TEKNISI'
              ? 'Hanya teknisi yang ditugaskan aktif yang dapat mengerjakan atau menyelesaikan laporan ini.'
              : 'Tidak ada aksi yang tersedia untuk peran ini pada status laporan saat ini.'}
        </p>
      ) : null}

      {modal ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white shadow-xl dark:border-[#232933] dark:bg-[#13171D]">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4 dark:border-[#232933]">
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {JUDUL_MODAL[modal]}
              </h3>
              <button
                type="button"
                onClick={tutupModal}
                disabled={submitting}
                aria-label="Tutup"
                className="rounded-md p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] disabled:opacity-50 dark:text-[#94A3B8] dark:hover:bg-[#1C212A] dark:hover:text-[#F1F5F9]"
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
                    <label
                      htmlFor="teknisi-select"
                      className="mb-1 block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                    >
                      Teknisi
                    </label>

                    {loadingTeknisi ? (
                      <div className="h-10 animate-pulse rounded-lg bg-slate-200 dark:bg-[#1C212A]" aria-hidden="true" />
                    ) : errorTeknisi ? (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                        <p>{errorTeknisi}</p>
                        <button
                          type="button"
                          onClick={loadTeknisi}
                          className="mt-2 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-[#13171D] dark:text-rose-300"
                        >
                          Coba Lagi
                        </button>
                      </div>
                    ) : teknisiList && teknisiList.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-[#E2E8F0] px-3 py-3 text-sm text-[#64748B] dark:border-[#232933] dark:text-[#94A3B8]">
                        Belum ada data teknisi. Tambahkan melalui halaman Master Data Teknisi.
                      </p>
                    ) : (
                      <select
                        id="teknisi-select"
                        value={selectedTeknisi}
                        onChange={(e) => setSelectedTeknisi(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0165B9] focus:outline-none focus:ring-2 focus:ring-[#0165B9]/30 dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]"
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
                    className="mb-1 block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    Catatan <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">(opsional)</span>
                  </label>
                  <textarea
                    id="catatan-input"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder="Tambahkan keterangan untuk audit log..."
                    className="w-full resize-none rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0165B9] focus:outline-none focus:ring-2 focus:ring-[#0165B9]/30 dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]"
                  />
                  <p className="mt-1 text-right font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {catatan.length}/500
                  </p>
                </div>

                {actionError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    {actionError}
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#E2E8F0] px-5 py-3 dark:border-[#232933]">
                <button
                  type="button"
                  onClick={tutupModal}
                  disabled={submitting}
                  className={`${tombolDasar} border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100 dark:border-[#232933] dark:bg-[#1C212A] dark:text-[#F1F5F9] dark:hover:bg-[#232933]`}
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
