import MasterCrudPage from '../components/MasterCrudPage.jsx';

export default function SukuCadangPage() {
  return (
    <MasterCrudPage
      title="Master Suku Cadang"
      description="Kelola stok inventaris dan ambang batas stok minimum."
      endpoint="/api/suku-cadang"
      emptyMessage="Belum ada data suku cadang."
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'nama', label: 'Nama Suku Cadang' },
        {
          key: 'stok',
          label: 'Stok Tersedia',
          render: (item) => <span className="font-mono">{item.stok}</span>,
        },
        {
          key: 'stok_minimum',
          label: 'Stok Minimum',
          render: (item) => <span className="font-mono">{item.stok_minimum}</span>,
        },
        {
          key: 'status',
          label: 'Status Stok',
          render: (item) =>
            item.stok <= item.stok_minimum ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                Menipis
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-400">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Aman
              </span>
            ),
        },
      ]}
      fields={[
        { name: 'nama', label: 'Nama Suku Cadang', placeholder: 'Contoh: Freon R32' },
        { name: 'stok', label: 'Stok Awal', type: 'number', min: 0, defaultValue: 0 },
        { name: 'stok_minimum', label: 'Stok Minimum', type: 'number', min: 0, defaultValue: 5 },
      ]}
    />
  );
}
