const BASE =
  'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap';

const STATUS_CLASS = {
  Dilaporkan: 'bg-accent-soft text-accent-ink',
  Ditugaskan: 'bg-info-soft text-info',
  Dikerjakan: 'bg-warning-soft text-warning',
  Selesai: 'bg-success-soft text-success',
  Ditolak: 'bg-danger-soft text-danger',
  Duplikat: 'bg-dup-soft text-dup',
};

const PRIORITAS_CLASS = {
  Tinggi: 'bg-danger-soft text-danger',
  Sedang: 'bg-warning-soft text-warning',
  Rendah: 'bg-subtle text-ink-secondary',
};

export function StatusBadge({ status }) {
  return (
    <span className={`${BASE} ${STATUS_CLASS[status] || STATUS_CLASS.Dilaporkan}`}>
      {status}
    </span>
  );
}

export function PrioritasBadge({ prioritas }) {
  return (
    <span className={`${BASE} ${PRIORITAS_CLASS[prioritas] || PRIORITAS_CLASS.Rendah}`}>
      {prioritas}
    </span>
  );
}

export function TerlambatBadge() {
  return (
    <span className={`${BASE} bg-danger-soft text-danger`} title="Tenggat SLA sudah lewat">
      Terlambat
    </span>
  );
}

export function DuplikatBadge() {
  return (
    <span
      className={`${BASE} bg-dup-soft text-dup`}
      title="Ada laporan aktif lain di lokasi dan kategori yang sama"
    >
      Potensi duplikat
    </span>
  );
}
