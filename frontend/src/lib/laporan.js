export const STATUS_OPTIONS = [
  'Dilaporkan',
  'Ditugaskan',
  'Dikerjakan',
  'Selesai',
  'Ditolak',
  'Duplikat',
];

export const PRIORITAS_OPTIONS = ['Tinggi', 'Sedang', 'Rendah'];

export const SLA_LABEL = {
  Tinggi: '1 hari (24 jam)',
  Sedang: '3 hari (72 jam)',
  Rendah: '5 hari (120 jam)',
};

export const SORT_OPTIONS = [
  { value: 'terbaru', label: 'Terbaru' },
  { value: 'prioritas', label: 'Prioritas tertinggi' },
  { value: 'tenggat', label: 'Tenggat terdekat' },
];

const dateTimeFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatTanggal(value) {
  if (!value) return '-';
  return dateTimeFormat.format(new Date(value));
}

export function formatLokasi(lokasi) {
  if (!lokasi) return '-';
  return `${lokasi.gedung}, Lt. ${lokasi.lantai}, ${lokasi.ruang}`;
}

/** Laporan hanya bisa diubah/dihapus oleh admin atau pelapor pemilik selama masih Dilaporkan. */
export function bisaUbahLaporan(laporan, user) {
  if (!laporan || !user || laporan.status !== 'Dilaporkan') return false;
  return user.role === 'ADMIN' || (user.role === 'PELAPOR' && laporan.pelapor_id === user.id);
}
