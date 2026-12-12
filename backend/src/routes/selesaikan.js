import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireRole, requireUser } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';

const router = Router();

// POST /api/laporan/:id/selesaikan
router.post(
  '/:id/selesaikan',
  requireUser,
  requireRole('TEKNISI'),
  async (req, res, next) => {
    try {
      const laporanId = Number(req.params.id);
      if (!Number.isInteger(laporanId) || laporanId <= 0) {
        throw new AppError(400, 'ID laporan tidak valid');
      }

      const rawItems = req.body?.suku_cadang ?? [];
      if (!Array.isArray(rawItems)) {
        throw new AppError(400, 'Field suku_cadang harus berupa array', {
          suku_cadang: 'Harus berupa array',
        });
      }

      // Validasi & gabungkan jika ada suku_cadang_id yang sama dalam satu request
      const itemMap = new Map();
      for (const item of rawItems) {
        const scId = Number(item?.suku_cadang_id);
        const jumlah = Number(item?.jumlah);

        if (!Number.isInteger(scId) || scId <= 0) {
          throw new AppError(400, 'suku_cadang_id tidak valid', {
            suku_cadang: 'Setiap item wajib memiliki suku_cadang_id valid',
          });
        }
        if (!Number.isInteger(jumlah) || jumlah <= 0) {
          throw new AppError(400, 'Jumlah suku cadang harus integer lebih dari 0', {
            suku_cadang: 'Jumlah wajib bilangan bulat > 0',
          });
        }

        itemMap.set(scId, (itemMap.get(scId) || 0) + jumlah);
      }

      const items = Array.from(itemMap.entries()).map(([suku_cadang_id, jumlah]) => ({
        suku_cadang_id,
        jumlah,
      }));

      const catatan =
        typeof req.body?.catatan === 'string' && req.body.catatan.trim()
          ? req.body.catatan.trim()
          : 'Laporan diselesaikan';

      const hasil = await prisma.$transaction(async (tx) => {
        const laporan = await tx.laporan.findUnique({
          where: { id: laporanId },
          include: {
            penugasan: { where: { aktif: true } },
          },
        });

        if (!laporan) {
          throw new AppError(404, 'Laporan tidak ditemukan');
        }

        // 1. Cek state machine (hanya boleh dari Dikerjakan -> 409 jika di luar peta)
        if (laporan.status !== 'Dikerjakan') {
          throw new AppError(
            409,
            `Laporan berstatus '${laporan.status}', hanya laporan berstatus 'Dikerjakan' yang dapat diselesaikan`
          );
        }

        // 2. Cek kepemilikan penugasan aktif teknisi
        const teknisiId = req.user.teknisi?.id;
        const isAssigned =
          teknisiId && laporan.penugasan.some((p) => p.teknisi_id === teknisiId);
        if (!isAssigned) {
          throw new AppError(
            403,
            'Anda bukan teknisi yang bertugas aktif pada laporan ini'
          );
        }

        // 3. Kunci & ubah status secara atomik (mencegah race condition paralel)
        const locked = await tx.laporan.updateMany({
          where: { id: laporanId, status: 'Dikerjakan' },
          data: { status: 'Selesai', waktu_selesai: new Date() },
        });
        if (locked.count === 0) {
          throw new AppError(409, 'Laporan sudah diselesaikan atau status berubah');
        }

        // 4. Kurangi stok secara atomik + catat pemakaian
        for (const item of items) {
          const updated = await tx.sukuCadang.updateMany({
            where: {
              id: item.suku_cadang_id,
              stok: { gte: item.jumlah },
            },
            data: {
              stok: { decrement: item.jumlah },
            },
          });

          if (updated.count === 0) {
            const exists = await tx.sukuCadang.findUnique({
              where: { id: item.suku_cadang_id },
              select: { id: true, nama: true, stok: true },
            });
            if (!exists) {
              throw new AppError(
                404,
                `Suku cadang ID ${item.suku_cadang_id} tidak ditemukan`
              );
            }
            throw new AppError(
              409,
              `Stok '${exists.nama}' tidak mencukupi (tersedia: ${exists.stok}, diminta: ${item.jumlah})`
            );
          }

          await tx.pemakaianSukuCadang.create({
            data: {
              laporan_id: laporanId,
              suku_cadang_id: item.suku_cadang_id,
              jumlah: item.jumlah,
            },
          });
        }

        // 5. Nonaktifkan penugasan aktif agar kuota teknisi kembali tersedia
        await tx.penugasan.updateMany({
          where: { laporan_id: laporanId, aktif: true },
          data: { aktif: false },
        });

        // 6. Catat LogStatus sebelum membaca ulang laporan
        await tx.logStatus.create({
          data: {
            laporan_id: laporanId,
            status_lama: 'Dikerjakan',
            status_baru: 'Selesai',
            aktor_id: req.user.id,
            catatan,
          },
        });

        return tx.laporan.findUnique({
          where: { id: laporanId },
          include: {
            pemakaian_suku_cadang: { include: { suku_cadang: true } },
            log_status: { orderBy: { waktu: 'asc' } },
          },
        });
      });

      res.json(hasil);
    } catch (err) {
      next(err);
    }
  }
);

export default router;