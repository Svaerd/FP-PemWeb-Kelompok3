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
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>

      {!isAdmin && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Mode lihat saja. Ubah peran ke <strong>ADMIN</strong> di Navbar untuk menambah, mengubah, atau menghapus data.
        </div>
      )}

      {actionMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {actionMessage}
        </div>
      )}

      {submitError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {submitError}
        </div>
      )}

      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Ubah Data' : 'Tambah Data Baru'}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields
              .filter((f) => !(editingId && f.createOnly))
              .map((f) => (
                <div key={f.name}>
                  <label className="block text-sm font-medium text-slate-700" htmlFor={`field-${f.name}`}>
                    {f.label}
                  </label>
                  {f.type === 'select' ? (
                    <select
                      id={`field-${f.name}`}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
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
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                      value={formValues[f.name] ?? ''}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [f.name]: e.target.value }))
                      }
                    />
                  )}
                  {fieldErrors[f.name] && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors[f.name]}</p>
                  )}
                </div>
              ))}
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat data...</div>
        ) : loadError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600">{loadError}</p>
            <button
              type="button"
              onClick={fetchItems}
              className="mt-3 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Coba Lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">{emptyMessage}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className="px-4 py-3 text-left font-semibold text-slate-700"
                    >
                      {col.label}
                    </th>
                  ))}
                  {isAdmin && (
                    <th className="px-4 py-3 text-right font-semibold text-slate-700">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3 text-slate-800">
                        {col.render ? col.render(item) : item[col.key]}
                      </td>
                    ))}
                    {isAdmin && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="mr-3 font-medium text-blue-600 hover:text-blue-800"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="font-medium text-rose-600 hover:text-rose-800"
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
