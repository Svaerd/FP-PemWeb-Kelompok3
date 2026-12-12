import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireUser } from '../middlewares/auth.js';

const router = Router();

const ALL_STATUSES = [
  'Dilaporkan',
  'Ditugaskan',
  'Dikerjakan',
  'Selesai',
  'Ditolak',
  'Duplikat',
];

// GET /api/dashboard/ringkasan
router.get('/ringkasan', requireUser, async (_req, res, next) => {
  try {
    const now = new Date();

    const [
      totalLaporan,
      statusGroups,
      kategoriGroups,
      allKategori,
      terlambatList,
      selesaiList,
      allSukuCadang,
    ] = await Promise.all([
      prisma.laporan.count(),
      prisma.laporan.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      prisma.laporan.groupBy({
        by: ['kategori_id'],
        _count: { id: true },
      }),
      prisma.kategori.findMany({ orderBy: { id: 'asc' } }),
      prisma.laporan.findMany({
        where: {
          tenggat: { lt: now },
          status: { notIn: ['Selesai', 'Ditolak', 'Duplikat'] },
        },
        orderBy: { tenggat: 'asc' },
        select: {
          id: true,
          judul: true,
          prioritas: true,
          status: true,
          tenggat: true,
          waktu_dibuat: true,
          kategori: { select: { id: true, nama: true } },
          lokasi: { select: { id: true, gedung: true, lantai: true, ruang: true } },
        },
      }),
      prisma.laporan.findMany({
        where: {
          status: 'Selesai',
          waktu_selesai: { not: null },
        },
        select: {
          waktu_dibuat: true,
          waktu_selesai: true,
          tenggat: true,
        },
      }),
      prisma.sukuCadang.findMany({
        orderBy: { stok: 'asc' },
        select: {
          id: true,
          nama: true,
          stok: true,
          stok_minimum: true,
        },
      }),
    ]);

    // Map jumlah per status (pastikan semua status tetap muncul meski 0)
    const statusMap = Object.fromEntries(
      statusGroups.map((g) => [g.status, g._count.id])
    );
    const perStatus = ALL_STATUSES.map((status) => ({
      status,
      jumlah: statusMap[status] || 0,
    }));

    // Map jumlah per kategori dengan nama kategori
    const kategoriCountMap = Object.fromEntries(
      kategoriGroups.map((g) => [g.kategori_id, g._count.id])
    );
    const perKategori = allKategori.map((kat) => ({
      kategori_id: kat.id,
      nama: kat.nama,
      jumlah: kategoriCountMap[kat.id] || 0,
    }));

    // Hitung rata-rata waktu selesai (jam) & persentase tepat waktu
    let rataRataJam = 0;
    let persentaseTepatWaktu = 0;

    if (selesaiList.length > 0) {
      let totalJam = 0;
      let tepatWaktuCount = 0;

      for (const item of selesaiList) {
        const selisihMs = item.waktu_selesai.getTime() - item.waktu_dibuat.getTime();
        totalJam += Math.max(0, selisihMs / (1000 * 60 * 60));
        if (item.waktu_selesai <= item.tenggat) {
          tepatWaktuCount += 1;
        }
      }

      rataRataJam = Math.round((totalJam / selesaiList.length) * 10) / 10;
      persentaseTepatWaktu =
        Math.round((tepatWaktuCount / selesaiList.length) * 1000) / 10;
    }

    // Filter suku cadang yang stok <= stok_minimum
    const stokMenipis = allSukuCadang.filter((sc) => sc.stok <= sc.stok_minimum);

    res.json({
      total_laporan: totalLaporan,
      per_status: perStatus,
      per_kategori: perKategori,
      terlambat: {
        jumlah: terlambatList.length,
        daftar: terlambatList,
      },
      rata_rata_waktu_selesai_jam: rataRataJam,
      persentase_tepat_waktu: persentaseTepatWaktu,
      stok_menipis: stokMenipis,
    });
  } catch (err) {
    next(err);
  }
});

export default router;