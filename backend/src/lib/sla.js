/**
 * Aturan prioritas, SLA, dan status Laporan.
 */

export const PRIORITAS = ['Tinggi', 'Sedang', 'Rendah'];

export const STATUS_LAPORAN = [
  'Dilaporkan',
  'Ditugaskan',
  'Dikerjakan',
  'Selesai',
  'Ditolak',
  'Duplikat',
];

/** Status yang masih berjalan (dipakai deteksi duplikat). */
export const STATUS_AKTIF = ['Dilaporkan', 'Ditugaskan', 'Dikerjakan'];

/** Status akhir: laporan tidak bisa lagi dianggap terlambat. */
const STATUS_FINAL = ['Selesai', 'Ditolak', 'Duplikat'];

/** Batas waktu penanganan per prioritas, dalam jam. */
const SLA_JAM = {
  Tinggi: 24,
  Sedang: 72,
  Rendah: 120,
};

/** tenggat = waktu_dibuat + jam_SLA */
export function hitungTenggat(prioritas, waktuDibuat) {
  const jam = SLA_JAM[prioritas];
  return new Date(waktuDibuat.getTime() + jam * 60 * 60 * 1000);
}

/**
 * Menambahkan field `terlambat` ke laporan: true bila tenggat sudah lewat
 * dan status belum final. Dihitung saat query, tidak disimpan di database.
 */
export function withTerlambat(laporan) {
  const sudahLewat = new Date(laporan.tenggat) < new Date();
  const terlambat = sudahLewat && !STATUS_FINAL.includes(laporan.status);
  return { ...laporan, terlambat };
}
