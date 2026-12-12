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
          render: (item) => <span className="font-mono tabular-nums">{item.stok}</span>,
        },
        {
          key: 'stok_minimum',
          label: 'Stok Minimum',
          render: (item) => <span className="font-mono tabular-nums">{item.stok_minimum}</span>,
        },
        {
          key: 'status',
          label: 'Status Stok',
          render: (item) => {
            const isLow = item.stok <= item.stok_minimum;
            const target = Math.max(item.stok_minimum * 2, 1);
            const pct = Math.min(100, Math.round((item.stok / target) * 100));
            return (
              <div className="inline-flex items-center gap-2.5">
                <div
                  className={`h-1.5 w-10 overflow-hidden rounded-full ${isLow ? 'bg-danger-soft' : 'bg-subtle'}`}
                  aria-hidden="true"
                >
                  <div
                    className={`h-full rounded-full ${isLow ? 'bg-danger-solid' : 'bg-success-solid'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className={`text-xs font-medium ${isLow ? 'text-danger' : 'text-ink-secondary'}`}>
                  {isLow ? 'Menipis' : 'Aman'}
                </span>
              </div>
            );
          },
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
