import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';

export default function CompleteReportModal({
  isOpen,
  laporanId,
  onClose,
  onSuccess,
}) {
  const [sukuCadangList, setSukuCadangList] = useState([]);
  const [loadingMaster, setLoadingMaster] = useState(false);
  const [masterError, setMasterError] = useState(null);

  const [rows, setRows] = useState([]);
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setRows([]);
    setCatatan('');
    setSubmitError(null);
    setMasterError(null);

    async function loadSukuCadang() {
      try {
        setLoadingMaster(true);
        const data = await apiFetch('/api/suku-cadang');
        if (!cancelled) {
          setSukuCadangList(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setMasterError(err.message || 'Gagal memuat daftar suku cadang');
        }
      } finally {
        if (!cancelled) {
          setLoadingMaster(false);
        }
      }
    }

    loadSukuCadang();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  function handleAddRow() {
    setRows((prev) => [...prev, { suku_cadang_id: '', jumlah: 1 }]);
  }

  function handleRemoveRow(index) {
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleChangeRow(index, field, value) {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);

    const payloadItems = [];
    for (let i = 0; i < rows.length; i += 1) {
      const scId = Number(rows[i].suku_cadang_id);
      const jumlah = Number(rows[i].jumlah);

      if (!Number.isInteger(scId) || scId <= 0) {
        setSubmitError(`Baris ke-${i + 1}: pilih suku cadang terlebih dahulu.`);
        return;
      }
      if (!Number.isInteger(jumlah) || jumlah <= 0) {
        setSubmitError(`Baris ke-${i + 1}: jumlah harus bilangan bulat lebih dari 0.`);
        return;
      }
      payloadItems.push({ suku_cadang_id: scId, jumlah });
    }

    try {
      setSubmitting(true);
      const result = await apiFetch(`/api/laporan/${laporanId}/selesaikan`, {
        method: 'POST',
        body: {
          suku_cadang: payloadItems,
          catatan: catatan.trim() || undefined,
        },
      });
      onSuccess?.(result);
      onClose?.();
    } catch (err) {
      setSubmitError(err.message || 'Gagal menyelesaikan laporan');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-modal-title"
    >
      <div className="surface-card w-full max-w-lg p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="complete-modal-title"
              className="text-lg font-semibold text-[#0F172A] dark:text-white"
            >
              Selesaikan Laporan <span className="font-mono">#{laporanId}</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Catat suku cadang yang terpakai (kosongkan jika tanpa material).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg px-2.5 py-1 text-sm text-slate-500 hover:bg-slate-900/[0.05] hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            Tutup
          </button>
        </div>

        {masterError && (
          <div className="mt-4 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-500/20 dark:text-rose-300">
            {masterError}
          </div>
        )}

        {submitError && (
          <div className="mt-4 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-500/20 dark:text-rose-300">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#0F172A] dark:text-slate-100">
                Pemakaian Suku Cadang
              </span>
              <button
                type="button"
                onClick={handleAddRow}
                disabled={loadingMaster || submitting || sukuCadangList.length === 0}
                className="rounded-full bg-slate-900/[0.05] px-3 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-900/[0.09] disabled:opacity-50 dark:bg-white/[0.06] dark:text-slate-100 dark:hover:bg-white/[0.1]"
              >
                + Tambah Suku Cadang
              </button>
            </div>

            {loadingMaster ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Memuat daftar suku cadang...
              </p>
            ) : rows.length === 0 ? (
              <p className="mt-2 rounded-xl bg-slate-900/[0.025] p-3.5 text-center text-xs text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                Belum ada suku cadang ditambahkan (laporan akan diselesaikan tanpa pemakaian stok).
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {rows.map((row, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <select
                      aria-label={`Pilih suku cadang baris ${index + 1}`}
                      value={row.suku_cadang_id}
                      onChange={(e) =>
                        handleChangeRow(index, 'suku_cadang_id', e.target.value)
                      }
                      disabled={submitting}
                      className="field-input flex-1"
                    >
                      <option value="">-- Pilih Suku Cadang --</option>
                      {sukuCadangList.map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          {sc.nama} (Stok: {sc.stok})
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      aria-label={`Jumlah baris ${index + 1}`}
                      value={row.jumlah}
                      onChange={(e) => handleChangeRow(index, 'jumlah', e.target.value)}
                      disabled={submitting}
                      className="field-input w-20 font-mono"
                    />

                    <button
                      type="button"
                      onClick={() => handleRemoveRow(index)}
                      disabled={submitting}
                      className="rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="complete-catatan"
              className="block text-sm font-medium text-[#0F172A] dark:text-slate-100"
            >
              Catatan Penyelesaian (opsional)
            </label>
            <textarea
              id="complete-catatan"
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              disabled={submitting}
              placeholder="Contoh: Komponen sudah diganti dan diuji normal"
              className="field-input mt-1.5 w-full"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-900/[0.06] pt-4 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full bg-slate-900/[0.05] px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-900/[0.09] dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.1]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#16A394] px-5 py-2 text-sm font-medium text-white transition-all hover:bg-[#12897C] active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Selesaikan Laporan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}