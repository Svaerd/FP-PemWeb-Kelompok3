import MasterCrudPage from '../components/MasterCrudPage.jsx';

export default function KategoriPage() {
  return (
    <MasterCrudPage
      title="Master Kategori Fasilitas"
      description="Kelola kategori kerusakan fasilitas kampus."
      endpoint="/api/kategori"
      emptyMessage="Belum ada kategori fasilitas."
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'nama', label: 'Nama Kategori' },
      ]}
      fields={[
        { name: 'nama', label: 'Nama Kategori', placeholder: 'Contoh: Listrik, AC, Air' },
      ]}
    />
  );
}
