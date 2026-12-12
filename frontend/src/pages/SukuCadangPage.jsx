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
              <span className="inline-flex items-center rounded-md bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
                Menipis
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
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
