import { IconAlertCircle, IconDuplicate, IconStatus } from '../Icons.jsx';

const STATUS_TEXT = {
  Dilaporkan: 'text-ink',
  Ditugaskan: 'text-ink',
  Dikerjakan: 'text-ink',
  Selesai: 'text-success',
  Ditolak: 'text-ink-muted',
  Duplikat: 'text-ink-muted',
};

const PRIORITAS_STYLES = {
  Tinggi: 'text-danger font-semibold',
  Sedang: 'text-ink-secondary font-medium',
  Rendah: 'text-ink-muted font-normal',
};

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
        STATUS_TEXT[status] || 'text-ink-secondary'
      }`}
    >
      <IconStatus status={status} />
      <span>{status}</span>
    </span>
  );
}

export function PrioritasBadge({ prioritas }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs whitespace-nowrap ${
        PRIORITAS_STYLES[prioritas] || 'text-ink-muted'
      }`}
    >
      {prioritas === 'Tinggi' && (
        <span className="h-3 w-0.5 rounded-full bg-danger" aria-hidden="true" />
      )}
      {prioritas}
    </span>
  );
}

export function TerlambatBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium text-danger whitespace-nowrap"
      title="Tenggat SLA sudah lewat"
    >
      <IconAlertCircle />
      <span>Terlambat</span>
    </span>
  );
}

export function DuplikatBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium text-warning whitespace-nowrap"
      title="Ada laporan aktif lain di lokasi dan kategori yang sama"
    >
      <IconDuplicate />
      <span>Potensi duplikat</span>
    </span>
  );
}
