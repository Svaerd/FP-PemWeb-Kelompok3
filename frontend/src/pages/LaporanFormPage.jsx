import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMasterOptions } from '../hooks/useMasterOptions.js';
import { PRIORITAS_OPTIONS, SLA_LABEL, bisaUbahLaporan, formatLokasi } from '../lib/laporan.js';

const EMPTY_FORM = {
  judul: '',
  deskripsi: '',
  prioritas: 'Sedang',
  kategori_id: '',
  lokasi_id: '',
};

const inputClass = (hasError) =>
  `w-full rounded-md border px-3 py-2 text-sm ${hasError ? 'border-rose-400 bg-rose-50' : 'border-slate-300 bg-white'}`;

/** Satu komponen untuk /laporan/baru (buat) dan /laporan/:id/edit (ubah). */
export default function LaporanFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { activeUser } = useAuth();
  const master = useMasterOptions();

  const [form, setForm] = useState(EMPTY_FORM);
  const [laporan, setLaporan] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // Mode edit: ambil data laporan untuk mengisi formulir.
  useEffect(() => {
    if (!isEdit || !activeUser) return undefined;
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setLoadError(null);
        const data = await apiFetch(`/api/laporan/${id}`);
        if (cancelled) return;
        setLaporan(data);
        setForm({
          judul: data.judul,
          deskripsi: data.deskripsi,
          prioritas: data.prioritas,
          kategori_id: String(data.kategori_id),
          lokasi_id: String(data.lokasi_id),
        });
      } catch (err) {
        if (!cancelled) setLoadError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit, activeUser?.id]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});

    const payload = {
      judul: form.judul,
      deskripsi: form.deskripsi,
      prioritas: form.prioritas,
      kategori_id: form.kategori_id === '' ? '' : Number(form.kategori_id),
      lokasi_id: form.lokasi_id === '' ? '' : Number(form.lokasi_id),
    };

    try {
      const saved = await apiFetch(isEdit ? `/api/laporan/${id}` : '/api/laporan', {
        method: isEdit ? 'PUT' : 'POST',
        body: payload,
      });
      navigate(`/laporan/${saved.id}`, {
        state: {
          flash: isEdit ? 'Laporan berhasil diperbarui.' : 'Laporan berhasil dibuat.',
          duplikat: saved.potensi_duplikat,
        },
      });
    } catch (err) {
      // Pesan validasi dari backend ditampilkan per field.
      setSubmitError(err.message);
      setFieldErrors(err.errors || {});
    } finally {
      setSubmitting(false);
    }
  }

  const title = isEdit ? `Ubah Laporan #${id}` : 'Buat Laporan Baru';
  const backTo = isEdit ? `/laporan/${id}` : '/laporan';

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-500">Memuat laporan...</p>;
  }

  if (loadError) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="text-sm text-rose-700">{loadError}</p>
        <Link to="/laporan" className="mt-3 inline-block text-sm font-medium text-slate-700 hover:underline">
          Kembali ke daftar laporan
        </Link>
      </div>
    );
  }

  // Backend tetap menegakkan aturan ini (403/409); pengecekan di sini hanya untuk UX.
  if (isEdit && laporan && !bisaUbahLaporan(laporan, activeUser)) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
        <p className="text-sm text-amber-800">
          {laporan.status !== 'Dilaporkan'
            ? `Laporan berstatus ${laporan.status} tidak dapat diubah.`
            : 'Hanya admin atau pelapor pemilik yang dapat mengubah laporan ini.'}
        </p>
        <Link to={backTo} className="mt-3 inline-block text-sm font-medium text-slate-700 hover:underline">
          Kembali ke detail laporan
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link to={backTo} className="text-sm text-slate-500 hover:text-slate-900">&larr; Kembali</Link>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">
          Tenggat penanganan dihitung otomatis dari prioritas saat laporan dibuat.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
        {submitError && (
          <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {submitError}
          </div>
        )}

        {master.error && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Pilihan kategori dan lokasi gagal dimuat: {master.error}
          </div>
        )}

        <Field label="Judul" name="judul" error={fieldErrors.judul}>
          <input
            id="judul"
            name="judul"
            value={form.judul}
            onChange={handleChange}
            maxLength={150}
            placeholder="Contoh: AC ruang A-203 tidak dingin"
            className={inputClass(fieldErrors.judul)}
          />
        </Field>

        <Field label="Deskripsi" name="deskripsi" error={fieldErrors.deskripsi}>
          <textarea
            id="deskripsi"
            name="deskripsi"
            rows={4}
            value={form.deskripsi}
            onChange={handleChange}
            maxLength={2000}
            placeholder="Jelaskan kerusakan secara rinci: gejala, sejak kapan, dan posisi tepatnya."
            className={inputClass(fieldErrors.deskripsi)}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kategori" name="kategori_id" error={fieldErrors.kategori_id}>
            <select
              id="kategori_id"
              name="kategori_id"
              value={form.kategori_id}
              onChange={handleChange}
              disabled={master.loading}
              className={inputClass(fieldErrors.kategori_id)}
            >
              <option value="">{master.loading ? 'Memuat...' : 'Pilih kategori'}</option>
              {master.kategori.map((k) => (
                <option key={k.id} value={k.id}>{k.nama}</option>
              ))}
            </select>
          </Field>

          <Field label="Lokasi" name="lokasi_id" error={fieldErrors.lokasi_id}>
            <select
              id="lokasi_id"
              name="lokasi_id"
              value={form.lokasi_id}
              onChange={handleChange}
              disabled={master.loading}
              className={inputClass(fieldErrors.lokasi_id)}
            >
              <option value="">{master.loading ? 'Memuat...' : 'Pilih lokasi'}</option>
              {master.lokasi.map((l) => (
                <option key={l.id} value={l.id}>{formatLokasi(l)}</option>
              ))}
            </select>
          </Field>
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-slate-700">Prioritas</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {PRIORITAS_OPTIONS.map((p) => (
              <label
                key={p}
                className={`flex cursor-pointer flex-col rounded-md border px-3 py-2 text-sm ${
                  form.prioritas === p ? 'border-slate-900 bg-slate-50' : 'border-slate-300'
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <input type="radio" name="prioritas" value={p} checked={form.prioritas === p} onChange={handleChange} />
                  {p}
                </span>
                <span className="text-xs text-slate-500">Tenggat {SLA_LABEL[p]}</span>
              </label>
            ))}
          </div>
          {fieldErrors.prioritas && <p className="mt-1 text-xs text-rose-600">{fieldErrors.prioritas}</p>}
        </fieldset>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Link to={backTo} className="rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">
            Batal
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Kirim Laporan'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, name, error, children }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
