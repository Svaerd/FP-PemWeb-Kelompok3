import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function MasterCrudPage({
  title,
  description,
  endpoint,
  columns,
  fields,
  emptyMessage = 'Belum ada data.',
  transformPayload,
}) {
  const { activeUser } = useAuth();
  const isAdmin = activeUser?.role === 'ADMIN';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [formValues, setFormValues] = useState(() => buildInitialValues(fields));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [actionMessage, setActionMessage] = useState(null);

  function buildInitialValues(fieldDefs, source = null) {
    const obj = {};
    for (const f of fieldDefs) {
      if (source && source[f.name] !== undefined && source[f.name] !== null) {
        obj[f.name] = String(source[f.name]);
      } else {
        obj[f.name] = f.defaultValue !== undefined ? String(f.defaultValue) : '';
      }
    }
    return obj;
  }

  async function fetchItems() {
    try {
      setLoading(true);
      setLoadError(null);
      const data = await apiFetch(endpoint);
      setItems(data);
    } catch (err) {
      setLoadError(err.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeUser) {
      fetchItems();
    }
  }, [endpoint, activeUser?.id]);

  function resetForm() {
    setEditingId(null);
    setFormValues(buildInitialValues(fields));
    setSubmitError(null);
    setFieldErrors({});
  }

  function startEdit(item) {
    setEditingId(item.id);
    setFormValues(buildInitialValues(fields, item));
    setSubmitError(null);
    setFieldErrors({});
    setActionMessage(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});
    setActionMessage(null);

    try {
      const rawPayload = { ...formValues };
      for (const f of fields) {
        if (f.type === 'number') {
          rawPayload[f.name] = rawPayload[f.name] === '' ? '' : Number(rawPayload[f.name]);
        }
      }
      const payload = transformPayload ? transformPayload(rawPayload, Boolean(editingId)) : rawPayload;

      if (editingId) {
        await apiFetch(`${endpoint}/${editingId}`, { method: 'PUT', body: payload });
        setActionMessage('Data berhasil diperbarui.');
      } else {
        await apiFetch(endpoint, { method: 'POST', body: payload });
        setActionMessage('Data berhasil ditambahkan.');
      }

      resetForm();
      await fetchItems();
    } catch (err) {
      setSubmitError(err.message || 'Gagal menyimpan data');
      setFieldErrors(err.errors || {});
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm('Yakin ingin menghapus data ini?')) return;
    setSubmitError(null);
    setActionMessage(null);
    try {
      await apiFetch(`${endpoint}/${item.id}`, { method: 'DELETE' });
      setActionMessage('Data berhasil dihapus.');
      if (editingId === item.id) resetForm();
      await fetchItems();
    } catch (err) {
      setSubmitError(err.message || 'Gagal menghapus data');
    }
  }

  return (
    <div className="animate-fade-up space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        )}
      </div>

      {!isAdmin && (
        <div className="rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-500/25 dark:text-amber-300">
          Mode lihat saja. Ubah peran ke <strong>ADMIN</strong> di Navbar untuk menambah, mengubah, atau menghapus data.
        </div>
      )}

      {actionMessage && (
        <div className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300">
          {actionMessage}
        </div>
      )}

      {submitError && (
        <div className="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-500/25 dark:text-rose-300">
          {submitError}
        </div>
      )}

      {isAdmin && (
        <form onSubmit={handleSubmit} className="surface-card p-6">
          <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
            {editingId ? 'Ubah Data' : 'Tambah Data Baru'}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields
              .filter((f) => !(editingId && f.createOnly))
              .map((f) => (
                <div key={f.name}>
                  <label
                    className="block text-sm font-medium text-[#0F172A] dark:text-slate-100"
                    htmlFor={`field-${f.name}`}
                  >
                    {f.label}
                  </label>
                  {f.type === 'select' ? (
                    <select
                      id={`field-${f.name}`}
                      className="field-input mt-1.5 w-full"
                      value={formValues[f.name] || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormValues((prev) => {
                          const next = { ...prev, [f.name]: val };
                          if (f.onSelectChange) {
                            return { ...next, ...f.onSelectChange(val) };
                          }
                          return next;
                        });
                      }}
                    >
                      <option value="">-- Pilih {f.label} --</option>
                      {(f.options || []).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`field-${f.name}`}
                      type={f.type || 'text'}
                      min={f.min}
                      placeholder={f.placeholder}
                      className="field-input mt-1.5 w-full"
                      value={formValues[f.name] ?? ''}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [f.name]: e.target.value }))
                      }
                    />
                  )}
                  {fieldErrors[f.name] && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors[f.name]}
                    </p>
                  )}
                </div>
              ))}
          </div>
          <div className="mt-5 flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#0165B9] px-5 py-2 text-sm font-medium text-white transition-all hover:bg-[#0277D4] active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full bg-slate-900/[0.05] px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-900/[0.09] dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.1]"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      )}

      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1C212A]" />
            ))}
          </div>
        ) : loadError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400">{loadError}</p>
            <button
              type="button"
              onClick={fetchItems}
              className="mt-3 rounded-full bg-slate-900/[0.05] px-4 py-2 text-sm text-[#0F172A] hover:bg-slate-900/[0.09] dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/[0.1]"
            >
              Coba Lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {emptyMessage}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-900/[0.05] text-sm dark:divide-white/[0.05]">
              <thead className="bg-slate-900/[0.02] dark:bg-white/[0.02]">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      {col.label}
                    </th>
                  ))}
                  {isAdmin && (
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Aksi
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.05] dark:divide-white/[0.05]">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.03]"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-5 py-4 text-[#0F172A] dark:text-slate-100 ${
                          col.key === 'id' ? 'font-mono text-xs text-slate-500 dark:text-slate-400' : ''
                        }`}
                      >
                        {col.render ? col.render(item) : item[col.key]}
                      </td>
                    ))}
                    {isAdmin && (
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="mr-3 font-medium text-[#0165B9] hover:underline dark:text-sky-400"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="font-medium text-rose-600 hover:underline dark:text-rose-400"
                        >
                          Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
