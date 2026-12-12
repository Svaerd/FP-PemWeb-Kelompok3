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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl dark:border-[#232933] dark:bg-[#13171D]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="complete-modal-title"
              className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              Selesaikan Laporan <span className="font-mono">#{laporanId}</span>
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Catat suku cadang yang terpakai (kosongkan jika tanpa material).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg px-2.5 py-1 text-sm text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#1C212A] dark:hover:text-[#F1F5F9]"
          >
            Tutup
          </button>
        </div>

        {masterError && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {masterError}
          </div>
        )}

        {submitError && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Pemakaian Suku Cadang
              </span>
              <button
                type="button"
                onClick={handleAddRow}
                disabled={loadingMaster || submitting || sukuCadangList.length === 0}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-100 disabled:opacity-50 dark:border-[#232933] dark:bg-[#1C212A] dark:text-[#F1F5F9] dark:hover:bg-[#232933]"
              >
                + Tambah Suku Cadang
              </button>
            </div>

            {loadingMaster ? (
              <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Memuat daftar suku cadang...
              </p>
            ) : rows.length === 0 ? (
              <p className="mt-2 rounded-lg border border-dashed border-[#E2E8F0] p-3 text-center text-xs text-[#64748B] dark:border-[#232933] dark:text-[#94A3B8]">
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
                      className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-sm text-[#0F172A] focus:border-[#0165B9] focus:outline-none dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]"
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
                      className="w-20 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 font-mono text-sm text-[#0F172A] focus:border-[#0165B9] focus:outline-none dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]"
                    />

                    <button
                      type="button"
                      onClick={() => handleRemoveRow(index)}
                      disabled={submitting}
                      className="rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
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
              className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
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
              className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0165B9] focus:outline-none focus:ring-2 focus:ring-[#0165B9]/30 dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4 dark:border-[#232933]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-100 dark:border-[#232933] dark:bg-[#1C212A] dark:text-[#F1F5F9] dark:hover:bg-[#232933]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#16A394] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#12897C] disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Selesaikan Laporan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}