const BASE = 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset';

const STATUS_CLASS = {
  Dilaporkan: 'bg-sky-50 text-sky-700 ring-sky-200',
  Ditugaskan: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Dikerjakan: 'bg-amber-50 text-amber-800 ring-amber-200',
  Selesai: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Ditolak: 'bg-slate-100 text-slate-600 ring-slate-300',
  Duplikat: 'bg-slate-100 text-slate-600 ring-slate-300',
};

const PRIORITAS_CLASS = {
  Tinggi: 'bg-rose-50 text-rose-700 ring-rose-200',
  Sedang: 'bg-orange-50 text-orange-700 ring-orange-200',
  Rendah: 'bg-slate-50 text-slate-600 ring-slate-200',
};

export function StatusBadge({ status }) {
  return <span className={`${BASE} ${STATUS_CLASS[status] || STATUS_CLASS.Ditolak}`}>{status}</span>;
}

export function PrioritasBadge({ prioritas }) {
  return <span className={`${BASE} ${PRIORITAS_CLASS[prioritas] || PRIORITAS_CLASS.Rendah}`}>{prioritas}</span>;
}

export function TerlambatBadge() {
  return <span className={`${BASE} bg-rose-600 text-white ring-rose-600`}>Terlambat</span>;
}

export function DuplikatBadge() {
  return (
    <span className={`${BASE} bg-yellow-50 text-yellow-800 ring-yellow-300`} title="Ada laporan aktif lain di lokasi dan kategori yang sama">
      Potensi Duplikat
    </span>
  );
}
