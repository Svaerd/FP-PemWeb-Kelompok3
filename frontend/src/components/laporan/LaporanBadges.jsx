/**
 * Badge laporan terpusat sesuai DESIGN.md bagian 2 (Light & Dark Mode).
 * Titik indikator dipakai agar makna tidak bergantung pada warna saja.
 */
const BASE =
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap';

export const STATUS_DOT = {
  Dilaporkan: 'bg-sky-500',
  Ditugaskan: 'bg-indigo-500',
  Dikerjakan: 'bg-amber-500',
  Selesai: 'bg-emerald-500',
  Ditolak: 'bg-rose-500',
  Duplikat: 'bg-purple-500',
};

const STATUS_CLASS = {
  Dilaporkan: {
    pill: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/25',
    dot: STATUS_DOT.Dilaporkan,
  },
  Ditugaskan: {
    pill: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/25',
    dot: STATUS_DOT.Ditugaskan,
  },
  Dikerjakan: {
    pill: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/25',
    dot: STATUS_DOT.Dikerjakan,
  },
  Selesai: {
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/25',
    dot: STATUS_DOT.Selesai,
  },
  Ditolak: {
    pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/25',
    dot: STATUS_DOT.Ditolak,
  },
  Duplikat: {
    pill: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/25',
    dot: STATUS_DOT.Duplikat,
  },
};

const PRIORITAS_CLASS = {
  Tinggi: {
    pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/25',
    dot: 'bg-rose-500',
  },
  Sedang: {
    pill: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/25',
    dot: 'bg-orange-500',
  },
  Rendah: {
    pill: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-500/10 dark:text-slate-300 dark:border-slate-500/25',
    dot: 'bg-slate-400',
  },
};

function Pill({ variant, title, children }) {
  return (
    <span className={`${BASE} ${variant.pill}`} title={title}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${variant.dot}`} />
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <Pill variant={STATUS_CLASS[status] || STATUS_CLASS.Dilaporkan}>{status}</Pill>;
}

export function PrioritasBadge({ prioritas }) {
  return <Pill variant={PRIORITAS_CLASS[prioritas] || PRIORITAS_CLASS.Rendah}>{prioritas}</Pill>;
}

export function TerlambatBadge() {
  return (
    <Pill
      variant={{
        pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30',
        dot: 'bg-rose-500',
      }}
      title="Tenggat SLA sudah lewat"
    >
      Terlambat
    </Pill>
  );
}

export function DuplikatBadge() {
  return (
    <Pill
      variant={{
        pill: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30',
        dot: 'bg-orange-500',
      }}
      title="Ada laporan aktif lain di lokasi dan kategori yang sama"
    >
      Potensi Duplikat
    </Pill>
  );
}
