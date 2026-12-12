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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">{description}</p>
        )}
      </div>

      {!isAdmin && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          Mode lihat saja. Ubah peran ke <strong>ADMIN</strong> di Navbar untuk menambah, mengubah, atau menghapus data.
        </div>
      )}

      {actionMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {actionMessage}
        </div>
      )}

      {submitError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {submitError}
        </div>
      )}

      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#232933] dark:bg-[#13171D]"
        >
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {editingId ? 'Ubah Data' : 'Tambah Data Baru'}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields
              .filter((f) => !(editingId && f.createOnly))
              .map((f) => (
                <div key={f.name}>
                  <label
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                    htmlFor={`field-${f.name}`}
                  >
                    {f.label}
                  </label>
                  {f.type === 'select' ? (
                    <select
                      id={`field-${f.name}`}
                      className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0165B9] focus:outline-none focus:ring-2 focus:ring-[#0165B9]/30 dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]"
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
                      className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0165B9] focus:outline-none focus:ring-2 focus:ring-[#0165B9]/30 dark:border-[#232933] dark:bg-[#090B0E] dark:text-[#F1F5F9]"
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
          <div className="mt-4 flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0165B9] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0277D4] disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-100 dark:border-[#232933] dark:bg-[#1C212A] dark:text-[#F1F5F9] dark:hover:bg-[#232933]"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#232933] dark:bg-[#13171D]">
        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-11 animate-pulse rounded-lg bg-slate-200 dark:bg-[#1C212A]" />
            ))}
          </div>
        ) : loadError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400">{loadError}</p>
            <button
              type="button"
              onClick={fetchItems}
              className="mt-3 rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-sm text-[#0F172A] hover:bg-slate-50 dark:border-[#232933] dark:text-[#F1F5F9] dark:hover:bg-[#1C212A]"
            >
              Coba Lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
            {emptyMessage}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-sm dark:divide-[#232933]">
              <thead className="bg-[#F8FAFC] dark:bg-[#1C212A]/60">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]"
                    >
                      {col.label}
                    </th>
                  ))}
                  {isAdmin && (
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                      Aksi
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#232933]">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#1C212A]"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3.5 text-[#0F172A] dark:text-[#F1F5F9] ${
                          col.key === 'id' ? 'font-mono text-xs text-[#64748B] dark:text-[#94A3B8]' : ''
                        }`}
                      >
                        {col.render ? col.render(item) : item[col.key]}
                      </td>
                    ))}
                    {isAdmin && (
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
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
