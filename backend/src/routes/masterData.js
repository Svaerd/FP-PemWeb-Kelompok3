import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { clearUserCache, requireRole, requireUser } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';

const router = Router();
const adminOnly = requireRole('ADMIN');

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'ID tidak valid');
  }
  return id;
}

function validateStrings(body, fields) {
  const errors = {};
  const data = {};
  for (const field of fields) {
    const val = typeof body?.[field] === 'string' ? body[field].trim() : '';
    if (!val) {
      errors[field] = `${field} wajib diisi`;
    } else {
      data[field] = val;
    }
  }
  return { data, errors };
}

function parseIntField(val, field, min, errors) {
  const num = Number(val);
  if (val === undefined || val === null || val === '' || !Number.isInteger(num) || num < min) {
    errors[field] = `${field} harus berupa bilangan bulat minimal ${min}`;
    return null;
  }
  return num;
}

function throwIfErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Data input tidak valid', errors);
  }
}

router.use(requireUser);

// ================= KATEGORI =================
router.get('/kategori', async (_req, res, next) => {
  try {
    const items = await prisma.kategori.findMany({ orderBy: { nama: 'asc' } });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/kategori', adminOnly, async (req, res, next) => {
  try {
    const { data, errors } = validateStrings(req.body, ['nama']);
    throwIfErrors(errors);
    const created = await prisma.kategori.create({ data });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/kategori/:id', adminOnly, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const { data, errors } = validateStrings(req.body, ['nama']);
    throwIfErrors(errors);
    const updated = await prisma.kategori.update({ where: { id }, data });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/kategori/:id', adminOnly, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    await prisma.kategori.delete({ where: { id } });
    res.json({ message: 'Kategori berhasil dihapus' });
  } catch (err) {
    next(err);
  }
});

// ================= LOKASI =================
router.get('/lokasi', async (_req, res, next) => {
  try {
    const items = await prisma.lokasi.findMany({
      orderBy: [{ gedung: 'asc' }, { lantai: 'asc' }, { ruang: 'asc' }],
    });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/lokasi', adminOnly, async (req, res, next) => {
  try {
    const { data, errors } = validateStrings(req.body, ['gedung', 'lantai', 'ruang']);
    throwIfErrors(errors);
    const created = await prisma.lokasi.create({ data });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/lokasi/:id', adminOnly, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const { data, errors } = validateStrings(req.body, ['gedung', 'lantai', 'ruang']);
    throwIfErrors(errors);
    const updated = await prisma.lokasi.update({ where: { id }, data });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/lokasi/:id', adminOnly, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    await prisma.lokasi.delete({ where: { id } });
    res.json({ message: 'Lokasi berhasil dihapus' });
  } catch (err) {
    next(err);
  }
});

// ================= TEKNISI =================
router.get('/teknisi', async (_req, res, next) => {
  try {
    const rows = await prisma.teknisi.findMany({
      orderBy: { nama: 'asc' },
      include: {
        user: { select: { id: true, nama: true, email: true, role: true } },
        _count: {
          select: {
            penugasan: {
              where: {
                aktif: true,
                laporan: { status: { in: ['Ditugaskan', 'Dikerjakan'] } },
              },
            },
          },
        },
      },
    });
    const items = rows.map(({ _count, ...rest }) => ({
      ...rest,
      tugas_aktif: _count.penugasan,
    }));
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/teknisi', adminOnly, async (req, res, next) => {
  try {
    const { data, errors } = validateStrings(req.body, ['nama', 'keahlian']);
    const user_id = parseIntField(req.body?.user_id, 'user_id', 1, errors);
    const batas_tugas_aktif =
      req.body?.batas_tugas_aktif === undefined || req.body?.batas_tugas_aktif === ''
        ? 3
        : parseIntField(req.body.batas_tugas_aktif, 'batas_tugas_aktif', 1, errors);
    throwIfErrors(errors);

    const user = await prisma.user.findUnique({ where: { id: user_id } });
    if (!user) {
      throw new AppError(400, 'Akun pengguna tidak ditemukan', {
        user_id: 'User tidak ditemukan',
      });
    }
    if (user.role !== 'TEKNISI') {
      throw new AppError(400, 'Akun pengguna harus memiliki peran TEKNISI', {
        user_id: 'User harus berperan TEKNISI',
      });
    }

    const created = await prisma.teknisi.create({
      data: { ...data, user_id, batas_tugas_aktif },
      include: { user: { select: { id: true, nama: true, email: true, role: true } } },
    });
    clearUserCache(user_id);
    res.status(201).json({ ...created, tugas_aktif: 0 });
  } catch (err) {
    next(err);
  }
});

router.put('/teknisi/:id', adminOnly, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const { data, errors } = validateStrings(req.body, ['nama', 'keahlian']);
    const batas_tugas_aktif = parseIntField(
      req.body?.batas_tugas_aktif,
      'batas_tugas_aktif',
      1,
      errors
    );
    throwIfErrors(errors);

    const updated = await prisma.teknisi.update({
      where: { id },
      data: { ...data, batas_tugas_aktif },
      include: { user: { select: { id: true, nama: true, email: true, role: true } } },
    });
    clearUserCache(updated.user_id);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/teknisi/:id', adminOnly, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const deleted = await prisma.teknisi.delete({ where: { id } });
    clearUserCache(deleted.user_id);
    res.json({ message: 'Teknisi berhasil dihapus' });
  } catch (err) {
    next(err);
  }
});

// ================= SUKU CADANG =================
router.get('/suku-cadang', async (_req, res, next) => {
  try {
    const items = await prisma.sukuCadang.findMany({ orderBy: { nama: 'asc' } });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/suku-cadang', adminOnly, async (req, res, next) => {
  try {
    const { data, errors } = validateStrings(req.body, ['nama']);
    const stok = parseIntField(req.body?.stok, 'stok', 0, errors);
    const stok_minimum = parseIntField(req.body?.stok_minimum, 'stok_minimum', 0, errors);
    throwIfErrors(errors);

    const created = await prisma.sukuCadang.create({
      data: { ...data, stok, stok_minimum },
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/suku-cadang/:id', adminOnly, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const { data, errors } = validateStrings(req.body, ['nama']);
    const stok = parseIntField(req.body?.stok, 'stok', 0, errors);
    const stok_minimum = parseIntField(req.body?.stok_minimum, 'stok_minimum', 0, errors);
    throwIfErrors(errors);

    const updated = await prisma.sukuCadang.update({
      where: { id },
      data: { ...data, stok, stok_minimum },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/suku-cadang/:id', adminOnly, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    await prisma.sukuCadang.delete({ where: { id } });
    res.json({ message: 'Suku cadang berhasil dihapus' });
  } catch (err) {
    next(err);
  }
});

export default router;
