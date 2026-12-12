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
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      </div>

      {!isAdmin && (
        <div className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning">
          Mode lihat saja. Ubah peran ke <strong>ADMIN</strong> di Navbar untuk menambah, mengubah, atau menghapus data.
        </div>
      )}

      {actionMessage && (
        <div className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          {actionMessage}
        </div>
      )}

      {submitError && (
        <div className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {submitError}
        </div>
      )}

      {isAdmin && (
        <form onSubmit={handleSubmit} className="surface-card p-6">
          <h2 className="text-[15px] font-semibold text-ink">
            {editingId ? 'Ubah data' : 'Tambah data baru'}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields
              .filter((f) => !(editingId && f.createOnly))
              .map((f) => (
                <div key={f.name}>
                  <label className="block text-sm font-medium text-ink" htmlFor={`field-${f.name}`}>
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
                    <p className="mt-1 text-xs text-danger">{fieldErrors[f.name]}</p>
                  )}
                </div>
              ))}
          </div>
          <div className="mt-5 flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full bg-subtle px-4 py-2 text-sm font-medium text-ink transition-colors hover:opacity-85"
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
              <div key={n} className="h-12 animate-pulse rounded-xl bg-subtle" />
            ))}
          </div>
        ) : loadError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-danger">{loadError}</p>
            <button
              type="button"
              onClick={fetchItems}
              className="mt-3 rounded-full bg-subtle px-4 py-2 text-sm text-ink transition-colors hover:opacity-85"
            >
              Coba Lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">{emptyMessage}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-hairline text-sm">
              <thead className="bg-subtle/50">
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className="px-5 py-3.5 text-left text-xs font-medium text-ink-muted">
                      {col.label}
                    </th>
                  ))}
                  {isAdmin && (
                    <th className="px-5 py-3.5 text-right text-xs font-medium text-ink-muted">
                      Aksi
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {items.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-subtle/40">
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-5 py-4 text-ink ${
                          col.key === 'id' ? 'font-mono text-xs text-ink-muted' : ''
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
                          className="mr-3 font-medium text-accent-ink hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="font-medium text-danger hover:underline"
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
