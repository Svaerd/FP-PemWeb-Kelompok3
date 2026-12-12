import MasterCrudPage from '../components/MasterCrudPage.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function TeknisiPage() {
  const { users } = useAuth();
  const teknisiUsers = users.filter((u) => u.role === 'TEKNISI');

  return (
    <MasterCrudPage
      title="Master Teknisi"
      description="Kelola profil teknisi dan batas maksimal tugas aktif."
      endpoint="/api/teknisi"
      emptyMessage="Belum ada data teknisi."
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'nama', label: 'Nama' },
        { key: 'keahlian', label: 'Keahlian' },
        {
          key: 'beban',
          label: 'Beban Aktif / Kuota',
          render: (item) => `${item.tugas_aktif ?? 0} / ${item.batas_tugas_aktif}`,
        },
        {
          key: 'user',
          label: 'Email Akun',
          render: (item) => item.user?.email || '-',
        },
      ]}
      fields={[
        {
          name: 'user_id',
          label: 'Akun Teknisi',
          type: 'select',
          createOnly: true,
          options: teknisiUsers.map((u) => ({
            value: String(u.id),
            label: `${u.nama} (${u.email})`,
          })),
          onSelectChange: (val) => {
            const found = teknisiUsers.find((u) => String(u.id) === val);
            return found ? { nama: found.nama } : {};
          },
        },
        { name: 'nama', label: 'Nama Teknisi', placeholder: 'Nama lengkap' },
        { name: 'keahlian', label: 'Keahlian', placeholder: 'Contoh: AC & Listrik' },
        {
          name: 'batas_tugas_aktif',
          label: 'Batas Tugas Aktif',
          type: 'number',
          min: 1,
          defaultValue: 3,
        },
      ]}
      transformPayload={(payload, isEdit) => {
        if (isEdit) {
          const { user_id: _ignored, ...rest } = payload;
          return rest;
        }
        return {
          ...payload,
          user_id: payload.user_id === '' ? '' : Number(payload.user_id),
        };
      }}
    />
  );
}
