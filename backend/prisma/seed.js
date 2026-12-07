import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);

async function main() {
  console.log('Seeding Campus Facility Care...');

  // 1. Users
  const usersData = [
    { nama: 'Budi Santoso', email: 'budi.pelapor@campus.ac.id', role: 'PELAPOR' },
    { nama: 'Siti Aminah', email: 'siti.pelapor@campus.ac.id', role: 'PELAPOR' },
    { nama: 'Rina Wijaya', email: 'rina.admin@campus.ac.id', role: 'ADMIN' },
    { nama: 'Andi Pratama', email: 'andi.teknisi@campus.ac.id', role: 'TEKNISI' },
    { nama: 'Dedi Kurniawan', email: 'dedi.teknisi@campus.ac.id', role: 'TEKNISI' },
    { nama: 'Eko Saputra', email: 'eko.teknisi@campus.ac.id', role: 'TEKNISI' },
  ];

  const users = {};
  for (const u of usersData) {
    users[u.email] = await prisma.user.upsert({
      where: { email: u.email },
      update: { nama: u.nama, role: u.role },
      create: u,
    });
  }

  // 2. Kategori
  const kategoriNames = ['Listrik', 'AC', 'Air', 'IT', 'Furnitur'];
  const kategori = {};
  for (const nama of kategoriNames) {
    kategori[nama] = await prisma.kategori.upsert({
      where: { nama },
      update: {},
      create: { nama },
    });
  }

  // 3. Lokasi
  const lokasiData = [
    { gedung: 'Gedung A', lantai: '1', ruang: 'A-101' },
    { gedung: 'Gedung A', lantai: '2', ruang: 'A-203' },
    { gedung: 'Gedung B', lantai: '1', ruang: 'Lab Komputer 1' },
    { gedung: 'Gedung C', lantai: '3', ruang: 'C-302' },
  ];
  const lokasi = {};
  for (const loc of lokasiData) {
    lokasi[loc.ruang] = await prisma.lokasi.upsert({
      where: { gedung_lantai_ruang: loc },
      update: {},
      create: loc,
    });
  }

  // 4. Teknisi
  const teknisiData = [
    {
      user_id: users['andi.teknisi@campus.ac.id'].id,
      nama: 'Andi Pratama',
      keahlian: 'AC & Listrik',
      batas_tugas_aktif: 2,
    },
    {
      user_id: users['dedi.teknisi@campus.ac.id'].id,
      nama: 'Dedi Kurniawan',
      keahlian: 'Air & Furnitur',
      batas_tugas_aktif: 3,
    },
    {
      user_id: users['eko.teknisi@campus.ac.id'].id,
      nama: 'Eko Saputra',
      keahlian: 'IT & Jaringan',
      batas_tugas_aktif: 3,
    },
  ];
  const teknisi = {};
  for (const t of teknisiData) {
    teknisi[t.nama] = await prisma.teknisi.upsert({
      where: { user_id: t.user_id },
      update: { nama: t.nama, keahlian: t.keahlian, batas_tugas_aktif: t.batas_tugas_aktif },
      create: t,
    });
  }

  // 5. SukuCadang (termasuk yang di bawah stok_minimum)
  const sukuCadangData = [
    { nama: 'Freon R32', stok: 8, stok_minimum: 3 },
    { nama: 'Lampu LED 18W', stok: 2, stok_minimum: 5 },
    { nama: 'Kran Air PVC', stok: 10, stok_minimum: 4 },
    { nama: 'Kabel HDMI 5m', stok: 1, stok_minimum: 3 },
    { nama: 'Sekring 16A', stok: 12, stok_minimum: 5 },
  ];
  const sukuCadang = {};
  for (const sc of sukuCadangData) {
    sukuCadang[sc.nama] = await prisma.sukuCadang.upsert({
      where: { nama: sc.nama },
      update: {},
      create: sc,
    });
  }

  // 6. Laporan awal (hanya dibuat jika tabel Laporan masih kosong agar tidak duplikat)
  const existingLaporanCount = await prisma.laporan.count();
  if (existingLaporanCount === 0) {
    const adminId = users['rina.admin@campus.ac.id'].id;
    const pelapor1 = users['budi.pelapor@campus.ac.id'].id;
    const pelapor2 = users['siti.pelapor@campus.ac.id'].id;

    // Laporan 1: Dilaporkan (Tinggi, Terlambat)
    const l1 = await prisma.laporan.create({
      data: {
        judul: 'Korsleting stop kontak dekat papan tulis',
        deskripsi: 'Stop kontak mengeluarkan percikan api saat proyektor dicolokkan.',
        prioritas: 'Tinggi',
        status: 'Dilaporkan',
        tenggat: hoursFromNow(-4),
        waktu_dibuat: hoursFromNow(-28),
        pelapor_id: pelapor1,
        kategori_id: kategori['Listrik'].id,
        lokasi_id: lokasi['A-101'].id,
        log_status: {
          create: { status_lama: null, status_baru: 'Dilaporkan', aktor_id: pelapor1, catatan: 'Laporan dibuat' },
        },
      },
    });

    // Laporan 2: Ditugaskan ke Andi (Sedang)
    await prisma.laporan.create({
      data: {
        judul: 'AC ruang kelas tidak dingin',
        deskripsi: 'AC menyala tetapi hanya keluar angin hangat sejak pagi.',
        prioritas: 'Sedang',
        status: 'Ditugaskan',
        tenggat: hoursFromNow(48),
        waktu_dibuat: hoursFromNow(-24),
        pelapor_id: pelapor2,
        kategori_id: kategori['AC'].id,
        lokasi_id: lokasi['A-203'].id,
        penugasan: {
          create: { teknisi_id: teknisi['Andi Pratama'].id, aktif: true },
        },
        log_status: {
          create: [
            { status_lama: null, status_baru: 'Dilaporkan', aktor_id: pelapor2, catatan: 'Laporan dibuat' },
            { status_lama: 'Dilaporkan', status_baru: 'Ditugaskan', aktor_id: adminId, catatan: 'Ditugaskan ke Andi Pratama' },
          ],
        },
      },
    });

    // Laporan 3: Dikerjakan oleh Andi (Tinggi, Terlambat) -> Andi sekarang 2/2 tugas aktif (penuh)
    await prisma.laporan.create({
      data: {
        judul: 'Proyektor lab tidak menampilkan gambar',
        deskripsi: 'Kabel HDMI longgar dan lampu indikator proyektor berkedip merah.',
        prioritas: 'Tinggi',
        status: 'Dikerjakan',
        tenggat: hoursFromNow(-2),
        waktu_dibuat: hoursFromNow(-26),
        pelapor_id: pelapor1,
        kategori_id: kategori['IT'].id,
        lokasi_id: lokasi['Lab Komputer 1'].id,
        penugasan: {
          create: { teknisi_id: teknisi['Andi Pratama'].id, aktif: true },
        },
        log_status: {
          create: [
            { status_lama: null, status_baru: 'Dilaporkan', aktor_id: pelapor1, catatan: 'Laporan dibuat' },
            { status_lama: 'Dilaporkan', status_baru: 'Ditugaskan', aktor_id: adminId, catatan: 'Ditugaskan ke Andi Pratama' },
            {
              status_lama: 'Ditugaskan',
              status_baru: 'Dikerjakan',
              aktor_id: users['andi.teknisi@campus.ac.id'].id,
              catatan: 'Mulai pengecekan proyektor',
            },
          ],
        },
      },
    });

    // Laporan 4: Selesai (Rendah, tepat waktu)
    await prisma.laporan.create({
      data: {
        judul: 'Keran wastafel bocor menetes',
        deskripsi: 'Keran terus menetes meski sudah ditutup rapat.',
        prioritas: 'Rendah',
        status: 'Selesai',
        tenggat: hoursFromNow(72),
        waktu_dibuat: hoursFromNow(-48),
        waktu_selesai: hoursFromNow(-12),
        pelapor_id: pelapor2,
        kategori_id: kategori['Air'].id,
        lokasi_id: lokasi['C-302'].id,
        penugasan: {
          create: { teknisi_id: teknisi['Dedi Kurniawan'].id, aktif: false },
        },
        pemakaian_suku_cadang: {
          create: { suku_cadang_id: sukuCadang['Kran Air PVC'].id, jumlah: 1 },
        },
        log_status: {
          create: [
            { status_lama: null, status_baru: 'Dilaporkan', aktor_id: pelapor2, catatan: 'Laporan dibuat' },
            { status_lama: 'Dilaporkan', status_baru: 'Ditugaskan', aktor_id: adminId, catatan: 'Ditugaskan ke Dedi Kurniawan' },
            {
              status_lama: 'Ditugaskan',
              status_baru: 'Dikerjakan',
              aktor_id: users['dedi.teknisi@campus.ac.id'].id,
              catatan: 'Mengganti keran',
            },
            {
              status_lama: 'Dikerjakan',
              status_baru: 'Selesai',
              aktor_id: users['dedi.teknisi@campus.ac.id'].id,
              catatan: 'Keran baru terpasang dan tidak bocor',
            },
          ],
        },
      },
    });

    // Laporan 5: Ditolak
    await prisma.laporan.create({
      data: {
        judul: 'Minta tambah dispenser di ruang kelas',
        deskripsi: 'Bukan kerusakan fasilitas, pengajuan fasilitas baru.',
        prioritas: 'Rendah',
        status: 'Ditolak',
        tenggat: hoursFromNow(96),
        waktu_dibuat: hoursFromNow(-24),
        pelapor_id: pelapor1,
        kategori_id: kategori['Furnitur'].id,
        lokasi_id: lokasi['A-101'].id,
        log_status: {
          create: [
            { status_lama: null, status_baru: 'Dilaporkan', aktor_id: pelapor1, catatan: 'Laporan dibuat' },
            { status_lama: 'Dilaporkan', status_baru: 'Ditolak', aktor_id: adminId, catatan: 'Di luar cakupan perbaikan' },
          ],
        },
      },
    });

    // Laporan 6: Potensi Duplikat dari l1 (Listrik di A-101)
    await prisma.laporan.create({
      data: {
        judul: 'Stop kontak A-101 bau hangus',
        deskripsi: 'Sepertinya sama dengan laporan korsleting di ruang A-101.',
        prioritas: 'Tinggi',
        status: 'Dilaporkan',
        potensi_duplikat: true,
        tenggat: hoursFromNow(20),
        waktu_dibuat: hoursFromNow(-4),
        pelapor_id: pelapor2,
        kategori_id: kategori['Listrik'].id,
        lokasi_id: lokasi['A-101'].id,
        log_status: {
          create: {
            status_lama: null,
            status_baru: 'Dilaporkan',
            aktor_id: pelapor2,
            catatan: `Terdeteksi potensi duplikat dengan laporan #${l1.id}`,
          },
        },
      },
    });
  }

  console.log('Seed selesai.');
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
