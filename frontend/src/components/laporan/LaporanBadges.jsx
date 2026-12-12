/**
 * Badge laporan. Warna mengikuti palet light mode di DESIGN.md bagian 2
 * ("Badge Status & Prioritas") agar polesan tema Tahap 2 cukup menambah varian dark.
 * Titik indikator dipakai supaya makna tidak bergantung pada warna saja.
 */
const BASE = 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap';

const STATUS_CLASS = {
  Dilaporkan: { pill: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  Ditugaskan: { pill: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  Dikerjakan: { pill: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  Selesai: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  Ditolak: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  Duplikat: { pill: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500' },
};

// DESIGN.md tidak menetapkan warna prioritas; dipakai skala intensitas rose > orange > slate.
const PRIORITAS_CLASS = {
  Tinggi: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  Sedang: { pill: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  Rendah: { pill: 'bg-slate-50 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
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
    <Pill variant={{ pill: 'bg-rose-100 text-rose-700 border-rose-300', dot: 'bg-rose-600' }} title="Tenggat SLA sudah lewat">
      Terlambat
    </Pill>
  );
}

export function DuplikatBadge() {
  return (
    <Pill
      variant={{ pill: 'bg-orange-100 text-orange-700 border-orange-300', dot: 'bg-orange-500' }}
      title="Ada laporan aktif lain di lokasi dan kategori yang sama"
    >
      Potensi Duplikat
    </Pill>
  );
}
