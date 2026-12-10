import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireUser } from '../middlewares/auth.js';
import { parseListQuery } from '../lib/laporanQuery.js';
import { withTerlambat } from '../lib/sla.js';

const router = Router();

/** Relasi ringkas untuk baris daftar laporan (sesuai kontrak AGENTS.md). */
const LIST_INCLUDE = {
  pelapor: { select: { id: true, nama: true, role: true } },
  kategori: true,
  lokasi: true,
};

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

export default router;
