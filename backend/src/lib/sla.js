/**
 * Aturan prioritas, SLA, dan status Laporan yang dipakai bersama
 * (Daftar/Detail Laporan oleh Anggota 2, Dashboard oleh Anggota 4).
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
export const STATUS_FINAL = ['Selesai', 'Ditolak', 'Duplikat'];

/** Batas waktu penanganan per prioritas, dalam jam. */
export const SLA_JAM = {
  Tinggi: 24,
  Sedang: 72,
  Rendah: 120,
};

/** tenggat = waktu_dibuat + jam_SLA */
export function hitungTenggat(prioritas, waktuDibuat = new Date()) {
  const jam = SLA_JAM[prioritas];
  if (!jam) {
    throw new Error(`Prioritas tidak dikenal: ${prioritas}`);
  }
  return new Date(new Date(waktuDibuat).getTime() + jam * 60 * 60 * 1000);
}

/** Terlambat bila tenggat sudah lewat dan status belum final. */
export function isTerlambat(laporan, now = new Date()) {
  return (
    !STATUS_FINAL.includes(laporan.status) &&
    new Date(laporan.tenggat).getTime() < now.getTime()
  );
}

/** Filter Prisma yang setara dengan isTerlambat(), untuk count/query di database. */
export function whereTerlambat(now = new Date()) {
  return {
    tenggat: { lt: now },
    status: { notIn: STATUS_FINAL },
  };
}

/** Menambahkan field turunan `terlambat` ke objek laporan. */
export function withTerlambat(laporan, now = new Date()) {
  return { ...laporan, terlambat: isTerlambat(laporan, now) };
}
