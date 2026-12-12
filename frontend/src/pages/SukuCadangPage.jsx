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
        { key: 'stok', label: 'Stok Tersedia' },
        { key: 'stok_minimum', label: 'Stok Minimum' },
        {
          key: 'status',
          label: 'Status Stok',
          render: (item) =>
            item.stok <= item.stok_minimum ? (
              <span className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800">
                Menipis
              </span>
            ) : (
              <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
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
