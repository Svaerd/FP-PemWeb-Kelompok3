import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireRole, requireUser } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';

const router = Router();

/**
 * Peta transisi status yang sah (Aturan 1 — state machine).
 * Perpindahan di luar peta ditolak dengan HTTP 409 Conflict.
 * `Ditugaskan -> Ditugaskan` khusus untuk aksi penugasan ulang.
 */
export const STATUS_TRANSITIONS = {
  Dilaporkan: ['Ditugaskan', 'Ditolak', 'Duplikat'],
  Ditugaskan: ['Ditugaskan', 'Dikerjakan'],
  Dikerjakan: ['Selesai'],
  Selesai: [],
  Ditolak: [],
  Duplikat: [],
};

/**
 * Validasi transisi status. Melempar AppError(409) jika di luar peta.
 */
export function assertTransition(statusLama, statusBaru) {
  const diizinkan = STATUS_TRANSITIONS[statusLama] ?? [];
  if (!diizinkan.includes(statusBaru)) {
    throw new AppError(
      409,
      `Transisi status tidak valid: ${statusLama} → ${statusBaru}`,
      { status_lama: statusLama, status_baru: statusBaru }
    );
  }
}

const LAPORAN_DETAIL_INCLUDE = {
  pelapor: { select: { id: true, nama: true, role: true } },
  kategori: { select: { id: true, nama: true } },
  lokasi: true,
  penugasan: {
    include: {
      teknisi: {
        select: {
          id: true,
          user_id: true,
          nama: true,
          keahlian: true,
          batas_tugas_aktif: true,
        },
      },
    },
  },
  pemakaian_suku_cadang: { include: { suku_cadang: true } },
  log_status: {
    include: { aktor: { select: { id: true, nama: true, role: true } } },
    orderBy: { waktu: 'asc' },
  },
};

function parseLaporanId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'ID laporan tidak valid');
  }
  return id;
}

function parseCatatan(value) {
  if (value === undefined || value === null) return null;
  const teks = String(value).trim();
  return teks.length ? teks.slice(0, 500) : null;
}

async function ambilLaporanDetail(tx, id) {
  return tx.laporan.findUnique({
    where: { id },
    include: LAPORAN_DETAIL_INCLUDE,
  });
}

/**
 * POST /api/laporan/:id/tugaskan  (ADMIN)
 * Menugaskan teknisi baru atau menugaskan ulang (ganti teknisi).
 * - Validasi transisi status Dilaporkan/Ditugaskan -> Ditugaskan.
 * - Cek kuota tugas aktif teknisi tujuan (>= batas_tugas_aktif -> 409).
 * - Nonaktifkan penugasan lama saat ganti teknisi.
 * - upsert pada (laporan_id, teknisi_id) agar teknisi yang pernah diganti bisa ditugaskan lagi.
 * - Catat LogStatus.
 */
router.post('/:id/tugaskan', requireUser, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const laporanId = parseLaporanId(req.params.id);
    const teknisiId = Number(req.body?.teknisi_id);
    if (!Number.isInteger(teknisiId) || teknisiId <= 0) {
      throw new AppError(400, 'teknisi_id wajib diisi dengan angka yang valid', {
        teknisi_id: 'Wajib berupa ID teknisi yang valid',
      });
    }
    const catatan = parseCatatan(req.body?.catatan);
    // `tambah: true` menambahkan teknisi tanpa menonaktifkan yang lama.
    const tambah = req.body?.tambah === true;

    const hasil = await prisma.$transaction(async (tx) => {
      const laporan = await tx.laporan.findUnique({ where: { id: laporanId } });
      if (!laporan) {
        throw new AppError(404, 'Laporan tidak ditemukan');
      }

      assertTransition(laporan.status, 'Ditugaskan');

      const teknisi = await tx.teknisi.findUnique({ where: { id: teknisiId } });
      if (!teknisi) {
        throw new AppError(404, 'Teknisi tidak ditemukan');
      }

      // Hitung beban aktif teknisi tujuan, di luar laporan ini,
      // pada laporan yang berstatus Ditugaskan/Dikerjakan.
      const bebanAktif = await tx.penugasan.count({
        where: {
          teknisi_id: teknisiId,
          aktif: true,
          laporan_id: { not: laporanId },
          laporan: { status: { in: ['Ditugaskan', 'Dikerjakan'] } },
        },
      });

      if (bebanAktif >= teknisi.batas_tugas_aktif) {
        throw new AppError(
          409,
          `Teknisi ${teknisi.nama} sudah mencapai batas tugas aktif (${teknisi.batas_tugas_aktif}).`,
          {
            batas_tugas_aktif: teknisi.batas_tugas_aktif,
            beban_aktif: bebanAktif,
          }
        );
      }

      if (!tambah) {
        // Ganti teknisi: nonaktifkan penugasan aktif lain pada laporan ini.
        const penugasanLama = await tx.penugasan.findMany({
          where: { laporan_id: laporanId, aktif: true, teknisi_id: { not: teknisiId } },
        });
        if (penugasanLama.length > 0) {
          await tx.penugasan.updateMany({
            where: { id: { in: penugasanLama.map((p) => p.id) } },
            data: { aktif: false },
          });
        }
      }

      // upsert menghindari error P2002 saat teknisi yang pernah diganti ditugaskan kembali.
      await tx.penugasan.upsert({
        where: { laporan_id_teknisi_id: { laporan_id: laporanId, teknisi_id: teknisiId } },
        update: { aktif: true, tanggal_tugas: new Date() },
        create: { laporan_id: laporanId, teknisi_id: teknisiId, aktif: true },
      });

      await tx.laporan.update({
        where: { id: laporanId },
        data: { status: 'Ditugaskan' },
      });

      const penugasanUlang = laporan.status === 'Ditugaskan';
      await tx.logStatus.create({
        data: {
          laporan_id: laporanId,
          status_lama: laporan.status,
          status_baru: 'Ditugaskan',
          aktor_id: req.user.id,
          catatan:
            catatan ||
            (penugasanUlang
              ? `Penugasan ulang ke ${teknisi.nama}`
              : `Ditugaskan ke ${teknisi.nama}`),
        },
      });

      return ambilLaporanDetail(tx, laporanId);
    });

    res.status(200).json({
      message: 'Teknisi berhasil ditugaskan',
      data: hasil,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/laporan/:id/kerjakan  (TEKNISI bertugas)
 * Transisi Ditugaskan -> Dikerjakan, hanya oleh teknisi yang ditugaskan aktif.
 */
router.post('/:id/kerjakan', requireUser, requireRole('TEKNISI'), async (req, res, next) => {
  try {
    const laporanId = parseLaporanId(req.params.id);
    const catatan = parseCatatan(req.body?.catatan);

    const teknisi = req.user.teknisi;
    if (!teknisi) {
      throw new AppError(403, 'Akun ini tidak memiliki profil teknisi');
    }

    const hasil = await prisma.$transaction(async (tx) => {
      const laporan = await tx.laporan.findUnique({ where: { id: laporanId } });
      if (!laporan) {
        throw new AppError(404, 'Laporan tidak ditemukan');
      }

      const penugasan = await tx.penugasan.findFirst({
        where: { laporan_id: laporanId, teknisi_id: teknisi.id, aktif: true },
      });
      if (!penugasan) {
        throw new AppError(403, 'Anda bukan teknisi aktif yang ditugaskan pada laporan ini');
      }

      assertTransition(laporan.status, 'Dikerjakan');

      await tx.laporan.update({
        where: { id: laporanId },
        data: { status: 'Dikerjakan' },
      });

      await tx.logStatus.create({
        data: {
          laporan_id: laporanId,
          status_lama: laporan.status,
          status_baru: 'Dikerjakan',
          aktor_id: req.user.id,
          catatan: catatan || 'Teknisi mulai mengerjakan laporan',
        },
      });

      return ambilLaporanDetail(tx, laporanId);
    });

    res.status(200).json({
      message: 'Laporan mulai dikerjakan',
      data: hasil,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/laporan/:id/tolak  (ADMIN)
 * Transisi Dilaporkan -> Ditolak.
 */
router.post('/:id/tolak', requireUser, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const laporanId = parseLaporanId(req.params.id);
    const catatan = parseCatatan(req.body?.catatan);

    const hasil = await prisma.$transaction(async (tx) => {
      const laporan = await tx.laporan.findUnique({ where: { id: laporanId } });
      if (!laporan) {
        throw new AppError(404, 'Laporan tidak ditemukan');
      }

      assertTransition(laporan.status, 'Ditolak');

      await tx.laporan.update({
        where: { id: laporanId },
        data: { status: 'Ditolak' },
      });

      await tx.logStatus.create({
        data: {
          laporan_id: laporanId,
          status_lama: laporan.status,
          status_baru: 'Ditolak',
          aktor_id: req.user.id,
          catatan: catatan || 'Laporan ditolak oleh admin',
        },
      });

      return ambilLaporanDetail(tx, laporanId);
    });

    res.status(200).json({
      message: 'Laporan ditolak',
      data: hasil,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/laporan/:id/duplikat  (ADMIN)
 * Transisi Dilaporkan -> Duplikat.
 */
router.post('/:id/duplikat', requireUser, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const laporanId = parseLaporanId(req.params.id);
    const catatan = parseCatatan(req.body?.catatan);

    const hasil = await prisma.$transaction(async (tx) => {
      const laporan = await tx.laporan.findUnique({ where: { id: laporanId } });
      if (!laporan) {
        throw new AppError(404, 'Laporan tidak ditemukan');
      }

      assertTransition(laporan.status, 'Duplikat');

      await tx.laporan.update({
        where: { id: laporanId },
        data: { status: 'Duplikat' },
      });

      await tx.logStatus.create({
        data: {
          laporan_id: laporanId,
          status_lama: laporan.status,
          status_baru: 'Duplikat',
          aktor_id: req.user.id,
          catatan: catatan || 'Laporan ditandai duplikat oleh admin',
        },
      });

      return ambilLaporanDetail(tx, laporanId);
    });

    res.status(200).json({
      message: 'Laporan ditandai sebagai duplikat',
      data: hasil,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
