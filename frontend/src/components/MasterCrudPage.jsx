import { useEffect, useMemo, useState } from 'react';
import { apiFetch, getCached } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { IconClose, IconPlus, IconSearch } from './Icons.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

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

  const [items, setItems] = useState(() => getCached(endpoint) || []);
  const [loading, setLoading] = useState(() => !getCached(endpoint));
  const [loadError, setLoadError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formValues, setFormValues] = useState(() => buildInitialValues(fields));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [actionMessage, setActionMessage] = useState(null);
  const [pageError, setPageError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
    const cached = getCached(endpoint);
    if (cached) {
      setItems(Array.isArray(cached) ? cached : []);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      setLoadError(null);
      const data = await apiFetch(endpoint);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      if (!cached) setLoadError(err.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setSearchQuery('');
    setFormOpen(false);
    setDeleteTarget(null);
    setActionMessage(null);
    setPageError(null);
    if (activeUser) {
      fetchItems();
    }
  }, [endpoint, activeUser?.id]);

  useEffect(() => {
    if (!formOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        setFormOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [formOpen, submitting]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      Object.values(item).some((val) => {
        if (val === null || val === undefined) return false;
        if (typeof val === 'object') {
          return Object.values(val).some(
            (nested) => nested !== null && nested !== undefined && String(nested).toLowerCase().includes(q)
          );
        }
        return String(val).toLowerCase().includes(q);
      })
    );
  }, [items, searchQuery]);

  function openCreateModal() {
    setEditingId(null);
    setFormValues(buildInitialValues(fields));
    setSubmitError(null);
    setFieldErrors({});
    setPageError(null);
    setActionMessage(null);
    setFormOpen(true);
  }

  function startEdit(item) {
    setEditingId(item.id);
    setFormValues(buildInitialValues(fields, item));
    setSubmitError(null);
    setFieldErrors({});
    setPageError(null);
    setActionMessage(null);
    setFormOpen(true);
  }

  function closeFormModal() {
    if (submitting) return;
    setFormOpen(false);
    setSubmitError(null);
    setFieldErrors({});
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

      setFormOpen(false);
      setEditingId(null);
      setFormValues(buildInitialValues(fields));
      await fetchItems();
    } catch (err) {
      setSubmitError(err.message || 'Gagal menyimpan data');
      setFieldErrors(err.errors || {});
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setPageError(null);
    setActionMessage(null);
    try {
      await apiFetch(`${endpoint}/${deleteTarget.id}`, { method: 'DELETE' });
      setActionMessage('Data berhasil dihapus.');
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setFormOpen(false);
      }
      setDeleteTarget(null);
      await fetchItems();
    } catch (err) {
      setPageError(err.message || 'Gagal menghapus data');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-medium text-white transition-all hover:bg-accent-hover active:scale-[0.98]"
          >
            <IconPlus className="h-4 w-4" />
            <span>Tambah Data</span>
          </button>
        )}
      </div>

      {actionMessage && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border border-success/20 bg-success-soft px-4 py-3 text-sm text-success"
        >
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="font-medium hover:underline"
          >
            Tutup
          </button>
        </div>
      )}

      {pageError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <span>{pageError}</span>
          <button
            type="button"
            onClick={() => setPageError(null)}
            className="font-medium hover:underline"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="surface-card overflow-hidden">
        {!loading && !loadError && items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
            <div className="relative min-w-[200px] max-w-xs flex-1">
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari data..."
                aria-label={`Cari ${title}`}
                className="field-input h-9 w-full pl-9"
              />
            </div>
            <span className="text-xs text-ink-muted">
              {filteredItems.length !== items.length ? (
                <>
                  <span className="font-mono tabular-nums">
                    {filteredItems.length} / {items.length}
                  </span>{' '}
                  data
                </>
              ) : (
                <>
                  <span className="font-mono tabular-nums">{items.length}</span> data
                </>
              )}
            </span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 animate-pulse rounded-md bg-subtle" />
            ))}
          </div>
        ) : loadError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-danger">{loadError}</p>
            <button
              type="button"
              onClick={fetchItems}
              className="mt-3 inline-flex h-9 items-center rounded-md border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-all hover:bg-subtle active:scale-[0.98]"
            >
              Coba Lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">{emptyMessage}</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">
            Tidak ada data yang cocok dengan pencarian "{searchQuery}".
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-hairline text-sm">
              <thead className="bg-subtle/50">
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className="px-5 py-3 text-left text-xs font-medium text-ink-muted">
                      {col.label}
                    </th>
                  ))}
                  {isAdmin && (
                    <th className="px-5 py-3 text-right text-xs font-medium text-ink-muted">
                      Aksi
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-subtle/40">
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-5 py-3.5 text-ink ${
                          col.key === 'id' ? 'font-mono text-xs tabular-nums text-ink-muted' : ''
                        }`}
                      >
                        {col.render ? col.render(item) : item[col.key]}
                      </td>
                    ))}
                    {isAdmin && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="mr-3 text-xs font-medium text-accent-ink hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="text-xs font-medium text-danger hover:underline"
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

      {formOpen && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="master-form-modal-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeFormModal();
          }}
        >
          <div className="surface-card w-full max-w-lg overflow-hidden shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4">
              <h2 id="master-form-modal-title" className="text-base font-semibold text-ink">
                {editingId ? `Ubah Data #${editingId}` : 'Tambah Data Baru'}
              </h2>
              <button
                type="button"
                onClick={closeFormModal}
                disabled={submitting}
                aria-label="Tutup dialog"
                className="rounded-md p-1 text-ink-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-50"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-4 px-5 py-4">
                {submitError && (
                  <div role="alert" className="rounded-md bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
                    {submitError}
                  </div>
                )}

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
                            if (fieldErrors[f.name]) {
                              setFieldErrors((prev) => {
                                const next = { ...prev };
                                delete next[f.name];
                                return next;
                              });
                            }
                          }}
                        >
                          <option value="">Pilih {f.label}</option>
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
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormValues((prev) => ({ ...prev, [f.name]: val }));
                            if (fieldErrors[f.name]) {
                              setFieldErrors((prev) => {
                                const next = { ...prev };
                                delete next[f.name];
                                return next;
                              });
                            }
                          }}
                        />
                      )}
                      {fieldErrors[f.name] && (
                        <p className="mt-1 text-xs text-danger">{fieldErrors[f.name]}</p>
                      )}
                    </div>
                  ))}
              </div>

              <div className="flex justify-end gap-2 border-t border-hairline bg-subtle/40 px-5 py-3.5">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={submitting}
                  className="rounded-md border border-hairline bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-subtle disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-all hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Hapus Data"
        message={`Data${deleteTarget?.nama ? ` "${deleteTarget.nama}"` : ` #${deleteTarget?.id}`} akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        tone="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
