import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMasterOptions } from '../hooks/useMasterOptions.js';
import { IconChevronLeft } from '../components/Icons.jsx';
import {
  PRIORITAS_OPTIONS,
  SLA_LABEL,
  bisaUbahLaporan,
  formatLokasi,
  formatTanggal,
} from '../lib/laporan.js';

const EMPTY_FORM = {
  judul: '',
  deskripsi: '',
  prioritas: 'Sedang',
  kategori_id: '',
  lokasi_id: '',
};

const SLA_HOURS = {
  Tinggi: 24,
  Sedang: 72,
  Rendah: 120,
};

const inputClass = (hasError) =>
  `field-input mt-1.5 w-full ${hasError ? 'border-danger bg-danger-soft' : ''}`;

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

  useEffect(() => {
    if (!isEdit || !activeUser) return;

    async function loadLaporan() {
      try {
        setLoading(true);
        setLoadError(null);
        const data = await apiFetch(`/api/laporan/${id}`);
        setLaporan(data);
        setForm({
          judul: data.judul,
          deskripsi: data.deskripsi,
          prioritas: data.prioritas,
          kategori_id: String(data.kategori_id),
          lokasi_id: String(data.lokasi_id),
        });
      } catch (err) {
        setLoadError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadLaporan();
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
        state: { flash: isEdit ? 'Laporan berhasil diperbarui.' : 'Laporan berhasil dibuat.' },
      });
    } catch (err) {
      setSubmitError(err.message);
      setFieldErrors(err.errors || {});
    } finally {
      setSubmitting(false);
    }
  }

  const title = isEdit ? `Ubah Laporan #${id}` : 'Buat Laporan Baru';
  const backTo = isEdit ? `/laporan/${id}` : '/laporan';

  const baseDate = isEdit && laporan?.waktu_dibuat ? new Date(laporan.waktu_dibuat) : new Date();
  const slaHours = SLA_HOURS[form.prioritas] || 72;
  const estimatedDeadline = new Date(baseDate.getTime() + slaHours * 60 * 60 * 1000);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="h-6 w-48 animate-pulse rounded bg-subtle" />
        <div className="h-96 animate-pulse rounded-lg bg-subtle" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="surface-card p-6 text-center">
        <p className="text-sm text-danger">{loadError}</p>
        <Link to="/laporan" className="mt-3 inline-block text-sm font-medium text-accent-ink hover:underline">
          Kembali ke daftar laporan
        </Link>
      </div>
    );
  }

  if (isEdit && laporan && !bisaUbahLaporan(laporan, activeUser)) {
    return (
      <div className="surface-card p-6 text-center">
        <p className="text-sm text-warning">
          {laporan.status !== 'Dilaporkan'
            ? `Laporan berstatus ${laporan.status} tidak dapat diubah.`
            : 'Hanya admin atau pelapor pemilik yang dapat mengubah laporan ini.'}
        </p>
        <Link to={backTo} className="mt-3 inline-block text-sm font-medium text-accent-ink hover:underline">
          Kembali ke detail laporan
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-up mx-auto max-w-2xl space-y-5">
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-muted">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1 font-medium transition-colors hover:text-accent-ink"
          >
            <IconChevronLeft className="h-4 w-4" />
            <span>{isEdit ? `Laporan #${id}` : 'Daftar Laporan'}</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink">{isEdit ? 'Ubah' : 'Buat Baru'}</span>
        </nav>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Tenggat penanganan dihitung otomatis dari prioritas laporan.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="surface-card space-y-5 p-5 sm:p-6">
        {submitError && (
          <div role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm text-danger">
            {submitError}
          </div>
        )}

        {master.error && (
          <div className="rounded-md bg-warning-soft px-4 py-3 text-sm text-warning">
            Pilihan kategori dan lokasi gagal dimuat: {master.error}
          </div>
        )}

        <Field
          label="Judul"
          name="judul"
          error={fieldErrors.judul}
          counter={`${form.judul.length}/150`}
        >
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

        <Field
          label="Deskripsi"
          name="deskripsi"
          error={fieldErrors.deskripsi}
          counter={`${form.deskripsi.length}/2000`}
        >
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
          <legend className="block text-sm font-medium text-ink">Prioritas</legend>
          <div className="mt-1.5 grid gap-2.5 sm:grid-cols-3">
            {PRIORITAS_OPTIONS.map((p) => (
              <label
                key={p}
                className={`flex cursor-pointer flex-col rounded-md border px-3.5 py-2.5 text-sm transition-colors ${
                  form.prioritas === p
                    ? 'border-accent bg-accent-soft'
                    : 'border-hairline bg-canvas hover:bg-subtle'
                }`}
              >
                <span className="flex items-center gap-2 font-medium text-ink">
                  <input
                    type="radio"
                    name="prioritas"
                    value={p}
                    checked={form.prioritas === p}
                    onChange={handleChange}
                    className="accent-accent"
                  />
                  {p}
                </span>
                <span className="mt-0.5 text-xs text-ink-muted">
                  SLA {SLA_LABEL[p]}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            Estimasi tenggat:{' '}
            <span className="font-mono tabular-nums">{formatTanggal(estimatedDeadline)}</span>
          </p>
          {fieldErrors.prioritas && (
            <p className="mt-1 text-xs text-danger">{fieldErrors.prioritas}</p>
          )}
        </fieldset>

        <div className="flex justify-end gap-2 border-t border-hairline pt-4">
          <Link
            to={backTo}
            className="inline-flex h-9 items-center rounded-md border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-all hover:bg-subtle active:scale-[0.98]"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-medium text-white transition-all hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Kirim Laporan'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, name, error, counter, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={name} className="block text-sm font-medium text-ink">
          {label}
        </label>
        {counter && <span className="font-mono text-xs text-ink-muted">{counter}</span>}
      </div>
      {children}
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
