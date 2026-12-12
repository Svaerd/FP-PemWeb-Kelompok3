import MasterCrudPage from '../components/MasterCrudPage.jsx';

export default function LokasiPage() {
  return (
    <MasterCrudPage
      title="Master Lokasi Kampus"
      description="Kelola daftar gedung, lantai, dan ruang fasilitas."
      endpoint="/api/lokasi"
      emptyMessage="Belum ada data lokasi."
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'gedung', label: 'Gedung' },
        {
          key: 'lantai',
          label: 'Lantai',
          render: (item) => <span className="font-mono tabular-nums">{item.lantai}</span>,
        },
        {
          key: 'ruang',
          label: 'Ruang',
          render: (item) => <span className="font-mono">{item.ruang}</span>,
        },
      ]}
      fields={[
        { name: 'gedung', label: 'Gedung', placeholder: 'Contoh: Gedung A' },
        { name: 'lantai', label: 'Lantai', placeholder: 'Contoh: 1' },
        { name: 'ruang', label: 'Ruang', placeholder: 'Contoh: A-101' },
      ]}
    />
  );
}
