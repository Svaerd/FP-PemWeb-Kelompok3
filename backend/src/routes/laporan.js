import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireUser } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import {
  PRIORITAS,
  STATUS_AKTIF,
  STATUS_LAPORAN,
  hitungTenggat,
  withTerlambat,
} from '../lib/sla.js';

const router = Router();

/** Pilihan urutan untuk ?sort= (id dipakai sebagai urutan kedua agar halaman stabil). */
const SORT_OPTIONS = {
  terbaru: [{ waktu_dibuat: 'desc' }, { id: 'desc' }],
  // Enum Prioritas di database berurutan Tinggi, Sedang, Rendah,
  // jadi 'asc' menaruh prioritas Tinggi paling atas.
  prioritas: [{ prioritas: 'asc' }, { tenggat: 'asc' }, { id: 'desc' }],
  tenggat: [{ tenggat: 'asc' }, { id: 'desc' }],
};

/** Relasi ringkas untuk baris daftar laporan (sesuai kontrak AGENTS.md). */
const LIST_INCLUDE = {
  pelapor: { select: { id: true, nama: true, role: true } },
  kategori: true,
  lokasi: true,
};

/** Relasi lengkap untuk halaman Detail Laporan (sesuai kontrak AGENTS.md). */
const DETAIL_INCLUDE = {
  ...LIST_INCLUDE,
  penugasan: {
    include: { teknisi: true },
    orderBy: { tanggal_tugas: 'asc' },
  },
  pemakaian_suku_cadang: {
    include: { suku_cadang: true },
    orderBy: { id: 'asc' },
  },
  log_status: {
    include: { aktor: { select: { id: true, nama: true, role: true } } },
    orderBy: [{ waktu: 'asc' }, { id: 'asc' }],
  },
};

function parseIdParam(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'ID laporan tidak valid');
  }
  return id;
}

const JUDUL_MAX = 150;
const DESKRIPSI_MAX = 2000;

/** Nama field yang ditampilkan ke pengguna pada pesan validasi. */
const LABEL = {
  judul: 'Judul',
  deskripsi: 'Deskripsi',
  prioritas: 'Prioritas',
  kategori_id: 'Kategori',
  lokasi_id: 'Lokasi',
};

function readText(body, field, max, errors) {
  const value = typeof body?.[field] === 'string' ? body[field].trim() : '';
  if (!value) {
    errors[field] = `${LABEL[field]} wajib diisi`;
  } else if (value.length > max) {
    errors[field] = `${LABEL[field]} maksimal ${max} karakter`;
  }
  return value;
}

function readId(body, field, errors) {
  const num = Number(body?.[field]);
  if (!Number.isInteger(num) || num <= 0) {
    errors[field] = `${LABEL[field]} wajib dipilih`;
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
    errors.prioritas = `${LABEL.prioritas} harus salah satu dari: ${PRIORITAS.join(', ')}`;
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
    // Pagination: halaman minimal 1, limit 1 sampai 100 (pola Modul 4 bagian 14.2)
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const gedung = typeof req.query.gedung === 'string' ? req.query.gedung : '';
    const { status, prioritas, kategori, sort = 'terbaru' } = req.query;

    // Nilai filter yang tidak dikenal ditolak (400) agar kesalahan terlihat jelas.
    if (status && !STATUS_LAPORAN.includes(status)) {
      throw new AppError(400, 'Filter status tidak valid', { status: `Pilih salah satu: ${STATUS_LAPORAN.join(', ')}` });
    }
    if (prioritas && !PRIORITAS.includes(prioritas)) {
      throw new AppError(400, 'Filter prioritas tidak valid', { prioritas: `Pilih salah satu: ${PRIORITAS.join(', ')}` });
    }
    if (kategori && !(Number.isInteger(Number(kategori)) && Number(kategori) > 0)) {
      throw new AppError(400, 'Filter kategori tidak valid', { kategori: 'Harus berupa ID kategori' });
    }
    if (!Object.keys(SORT_OPTIONS).includes(sort)) {
      throw new AppError(400, 'Urutan tidak valid', { sort: `Pilih salah satu: ${Object.keys(SORT_OPTIONS).join(', ')}` });
    }

    // Filter hanya ditambahkan ke `where` jika diisi (pola Modul 4 bagian 14.1).
    const where = {
      ...(search && {
        OR: [
          { judul: { contains: search, mode: 'insensitive' } },
          { deskripsi: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(status && { status }),
      ...(prioritas && { prioritas }),
      ...(kategori && { kategori_id: Number(kategori) }),
      ...(gedung && { lokasi: { gedung } }),
    };
    const orderBy = SORT_OPTIONS[sort];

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

    res.json({
      data: rows.map(withTerlambat),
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

// GET /api/laporan/:id
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseIdParam(req.params.id);
    const laporan = await prisma.laporan.findUnique({
      where: { id },
      include: DETAIL_INCLUDE,
    });
    if (!laporan) {
      throw new AppError(404, 'Laporan tidak ditemukan');
    }
    res.json(withTerlambat(laporan));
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

/**
 * Ubah/hapus hanya untuk ADMIN atau PELAPOR pemilik, dan hanya saat status
 * masih Dilaporkan. Urutan cek: 404 -> 403 -> 409.
 */
async function getLaporanEditable(id, user) {
  const laporan = await prisma.laporan.findUnique({
    where: { id },
    select: { id: true, pelapor_id: true, status: true, waktu_dibuat: true },
  });
  if (!laporan) {
    throw new AppError(404, 'Laporan tidak ditemukan');
  }

  const isAdmin = user.role === 'ADMIN';
  const isPemilik = user.role === 'PELAPOR' && laporan.pelapor_id === user.id;
  if (!isAdmin && !isPemilik) {
    throw new AppError(403, 'Hanya admin atau pelapor pemilik yang boleh mengubah laporan ini');
  }

  if (laporan.status !== 'Dilaporkan') {
    throw new AppError(
      409,
      `Laporan berstatus ${laporan.status} tidak dapat diubah atau dihapus`
    );
  }
  return laporan;
}

const BUKAN_DILAPORKAN_LAGI = 'Status laporan sudah berubah, laporan tidak dapat diubah atau dihapus';

// PUT /api/laporan/:id
router.put('/:id', async (req, res, next) => {
  try {
    const id = parseIdParam(req.params.id);
    const existing = await getLaporanEditable(id, req.user);
    const input = await validateLaporanInput(req.body);

    await prisma.$transaction(async (tx) => {
      const serupa = await adaLaporanAktifSerupa(tx, input, id);

      // Filter status di klausa where mencegah edit menimpa laporan yang
      // baru saja ditugaskan admin di antara pengecekan dan update.
      const { count } = await tx.laporan.updateMany({
        where: { id, status: 'Dilaporkan' },
        data: {
          ...input,
          potensi_duplikat: Boolean(serupa),
          tenggat: hitungTenggat(input.prioritas, existing.waktu_dibuat),
        },
      });
      if (count === 0) {
        throw new AppError(409, BUKAN_DILAPORKAN_LAGI);
      }
    });

    const updated = await prisma.laporan.findUnique({ where: { id }, include: DETAIL_INCLUDE });
    res.json(withTerlambat(updated));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/laporan/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseIdParam(req.params.id);
    await getLaporanEditable(id, req.user);

    // LogStatus, Penugasan, dan PemakaianSukuCadang ikut terhapus (onDelete: Cascade).
    const { count } = await prisma.laporan.deleteMany({
      where: { id, status: 'Dilaporkan' },
    });
    if (count === 0) {
      throw new AppError(409, BUKAN_DILAPORKAN_LAGI);
    }

    res.json({ message: 'Laporan berhasil dihapus', id });
  } catch (err) {
    next(err);
  }
});

export default router;
