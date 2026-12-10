import { AppError } from '../middlewares/errorHandler.js';
import { PRIORITAS, STATUS_LAPORAN } from './sla.js';

export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

export const SORT_OPTIONS = {
  terbaru: [{ waktu_dibuat: 'desc' }, { id: 'desc' }],
  // Enum Prioritas di database berurutan Tinggi, Sedang, Rendah,
  // sehingga 'asc' menaruh prioritas Tinggi paling atas.
  prioritas: [{ prioritas: 'asc' }, { tenggat: 'asc' }, { id: 'desc' }],
  tenggat: [{ tenggat: 'asc' }, { id: 'desc' }],
};

function readString(value) {
  if (Array.isArray(value)) value = value[0];
  return typeof value === 'string' ? value.trim() : '';
}

function readPositiveInt(value, field, errors) {
  const raw = readString(value);
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    errors[field] = `${field} harus berupa bilangan bulat positif`;
    return null;
  }
  return num;
}

/**
 * Membangun klausa `where` Prisma dari query string daftar laporan.
 * Dipisah agar bisa dipakai ulang (mis. untuk membandingkan total di Dashboard).
 */
export function buildLaporanWhere(query = {}, errors = {}) {
  const where = {};

  const search = readString(query.search);
  if (search) {
    where.OR = [
      { judul: { contains: search, mode: 'insensitive' } },
      { deskripsi: { contains: search, mode: 'insensitive' } },
    ];
  }

  const status = readString(query.status);
  if (status) {
    if (STATUS_LAPORAN.includes(status)) where.status = status;
    else errors.status = `status harus salah satu dari: ${STATUS_LAPORAN.join(', ')}`;
  }

  const prioritas = readString(query.prioritas);
  if (prioritas) {
    if (PRIORITAS.includes(prioritas)) where.prioritas = prioritas;
    else errors.prioritas = `prioritas harus salah satu dari: ${PRIORITAS.join(', ')}`;
  }

  const kategoriId = readPositiveInt(query.kategori, 'kategori', errors);
  if (kategoriId) where.kategori_id = kategoriId;

  const gedung = readString(query.gedung);
  if (gedung) where.lokasi = { gedung };

  return where;
}

/** Validasi dan normalisasi seluruh parameter GET /api/laporan. */
export function parseListQuery(query = {}) {
  const errors = {};
  const where = buildLaporanWhere(query, errors);

  const sortKey = readString(query.sort) || 'terbaru';
  if (!SORT_OPTIONS[sortKey]) {
    errors.sort = `sort harus salah satu dari: ${Object.keys(SORT_OPTIONS).join(', ')}`;
  }

  const page = readPositiveInt(query.page, 'page', errors) ?? 1;
  let limit = readPositiveInt(query.limit, 'limit', errors) ?? DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) {
    errors.limit = `limit maksimal ${MAX_LIMIT}`;
    limit = MAX_LIMIT;
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Parameter pencarian tidak valid', errors);
  }

  return { where, orderBy: SORT_OPTIONS[sortKey], page, limit, sort: sortKey };
}
