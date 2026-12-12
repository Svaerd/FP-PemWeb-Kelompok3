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
          render: (item) => {
            const aktif = item.tugas_aktif ?? 0;
            const batas = Math.max(item.batas_tugas_aktif ?? 1, 1);
            const penuh = aktif >= batas;
            const slots = Math.min(batas, 8);
            const filledSlots = Math.min(slots, Math.round((aktif / batas) * slots));
            return (
              <div className="inline-flex items-center gap-2.5">
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: slots }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-2 w-2 rounded-[2px] ${
                        i < filledSlots ? (penuh ? 'bg-danger-solid' : 'bg-accent') : 'bg-subtle'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono text-xs tabular-nums text-ink-secondary">
                  {aktif}/{item.batas_tugas_aktif}
                </span>
                {penuh && (
                  <span className="text-xs font-medium text-danger">Penuh</span>
                )}
              </div>
            );
          },
        },
        {
          key: 'user',
          label: 'Email Akun',
          render: (item) => (
            <span className="font-mono text-xs text-ink-muted">{item.user?.email || '-'}</span>
          ),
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
