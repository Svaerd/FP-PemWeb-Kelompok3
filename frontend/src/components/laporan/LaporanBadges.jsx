const STATUS_OUTLINE =
  'inline-flex items-center rounded-md border border-hairline px-2 py-0.5 text-xs font-medium whitespace-nowrap';

const STATUS_TEXT = {
  Dilaporkan: 'text-ink-secondary',
  Ditugaskan: 'text-ink-secondary',
  Dikerjakan: 'text-ink-secondary',
  Selesai: 'text-teal-accent',
  Ditolak: 'text-ink-muted',
  Duplikat: 'text-ink-muted',
};

const PRIORITAS_TEXT = {
  Tinggi: 'text-danger',
  Sedang: 'text-ink-secondary',
  Rendah: 'text-ink-muted',
};

export function StatusBadge({ status }) {
  return (
    <span className={`${STATUS_OUTLINE} ${STATUS_TEXT[status] || 'text-ink-secondary'}`}>
      {status}
    </span>
  );
}

export function PrioritasBadge({ prioritas }) {
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${PRIORITAS_TEXT[prioritas] || 'text-ink-muted'}`}>
      {prioritas}
    </span>
  );
}

export function TerlambatBadge() {
  return (
    <span
      className="inline-flex items-center rounded-md bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger whitespace-nowrap"
      title="Tenggat SLA sudah lewat"
    >
      Terlambat
    </span>
  );
}

export function DuplikatBadge() {
  return (
    <span
      className="inline-flex items-center rounded-md border border-hairline px-2 py-0.5 text-xs font-medium text-warning whitespace-nowrap"
      title="Ada laporan aktif lain di lokasi dan kategori yang sama"
    >
      Potensi duplikat
    </span>
  );
}
