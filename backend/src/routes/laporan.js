import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireUser } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { parseListQuery } from '../lib/laporanQuery.js';
import { PRIORITAS, STATUS_AKTIF, hitungTenggat, withTerlambat } from '../lib/sla.js';

const router = Router();

/** Relasi ringkas untuk baris daftar laporan (sesuai kontrak AGENTS.md). */
const LIST_INCLUDE = {
  pelapor: { select: { id: true, nama: true, role: true } },
  kategori: true,
  lokasi: true,
};

const JUDUL_MAX = 150;
const DESKRIPSI_MAX = 2000;

function readText(body, field, max, errors) {
  const value = typeof body?.[field] === 'string' ? body[field].trim() : '';
  if (!value) {
    errors[field] = `${field} wajib diisi`;
  } else if (value.length > max) {
    errors[field] = `${field} maksimal ${max} karakter`;
  }
  return value;
}

function readId(body, field, errors) {
  const num = Number(body?.[field]);
  if (body?.[field] === undefined || body[field] === null || body[field] === '' ||
      !Number.isInteger(num) || num <= 0) {
    errors[field] = `${field} wajib dipilih`;
    return null;
  }
  return num;
}

/**
 * Validasi isi formulir laporan (dipakai POST dan PUT).
 * Kategori dan lokasi dicek keberadaannya di database agar pesan error
 * jatuh ke field yang tepat (400), bukan error foreign key (500).
 */
async function validateLaporanInput(body) {
  const errors = {};
  const data = {
    judul: readText(body, 'judul', JUDUL_MAX, errors),
    deskripsi: readText(body, 'deskripsi', DESKRIPSI_MAX, errors),
    prioritas: body?.prioritas,
    kategori_id: readId(body, 'kategori_id', errors),
    lokasi_id: readId(body, 'lokasi_id', errors),
  };

  if (!PRIORITAS.includes(data.prioritas)) {
    errors.prioritas = `prioritas harus salah satu dari: ${PRIORITAS.join(', ')}`;
  }

  const [kategori, lokasi] = await Promise.all([
    data.kategori_id ? prisma.kategori.findUnique({ where: { id: data.kategori_id } }) : null,
    data.lokasi_id ? prisma.lokasi.findUnique({ where: { id: data.lokasi_id } }) : null,
  ]);
  if (data.kategori_id && !kategori) errors.kategori_id = 'Kategori tidak ditemukan';
  if (data.lokasi_id && !lokasi) errors.lokasi_id = 'Lokasi tidak ditemukan';

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Data laporan tidak valid', errors);
  }
  return data;
}

/**
 * Laporan dianggap berpotensi duplikat bila sudah ada laporan aktif
 * (Dilaporkan/Ditugaskan/Dikerjakan) di lokasi dan kategori yang sama.
 */
async function adaLaporanAktifSerupa(tx, { lokasi_id, kategori_id }, excludeId = null) {
  const found = await tx.laporan.findFirst({
    where: {
      lokasi_id,
      kategori_id,
      status: { in: STATUS_AKTIF },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  return found;
}

router.use(requireUser);

// GET /api/laporan?search=&status=&kategori=&prioritas=&gedung=&sort=&page=&limit=
router.get('/', async (req, res, next) => {
  try {
    const { where, orderBy, page, limit } = parseListQuery(req.query);

    const [rows, total] = await prisma.$transaction([
      prisma.laporan.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: LIST_INCLUDE,
      }),
      prisma.laporan.count({ where }),
    ]);

    const now = new Date();
    res.json({
      data: rows.map((row) => withTerlambat(row, now)),
      meta: {
        page,
        limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/laporan
router.post('/', async (req, res, next) => {
  try {
    const input = await validateLaporanInput(req.body);
    const waktuDibuat = new Date();

    const created = await prisma.$transaction(async (tx) => {
      const serupa = await adaLaporanAktifSerupa(tx, input);

      const laporan = await tx.laporan.create({
        data: {
          ...input,
          status: 'Dilaporkan',
          potensi_duplikat: Boolean(serupa),
          waktu_dibuat: waktuDibuat,
          tenggat: hitungTenggat(input.prioritas, waktuDibuat),
          pelapor_id: req.user.id,
        },
        include: LIST_INCLUDE,
      });

      await tx.logStatus.create({
        data: {
          laporan_id: laporan.id,
          status_lama: null,
          status_baru: 'Dilaporkan',
          aktor_id: req.user.id,
          catatan: serupa
            ? `Laporan dibuat. Terdeteksi potensi duplikat dengan laporan #${serupa.id}`
            : 'Laporan dibuat',
        },
      });

      return laporan;
    });

    res.status(201).json(withTerlambat(created));
  } catch (err) {
    next(err);
  }
});

export default router;
