import prisma from '../lib/prisma.js';
import { AppError } from './errorHandler.js';

/**
 * Membaca header X-User-Id dan X-Role dari frontend Role Switcher,
 * lalu memverifikasi kecocokannya dengan data User di database.
 */
export async function requireUser(req, _res, next) {
  try {
    const rawUserId = req.header('X-User-Id');
    const headerRole = req.header('X-Role');

    if (!rawUserId) {
      return next(new AppError(401, 'Header X-User-Id wajib disertakan'));
    }

    const userId = Number(rawUserId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return next(new AppError(400, 'Header X-User-Id tidak valid'));
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { teknisi: true },
    });

    if (!user) {
      return next(new AppError(401, 'Pengguna tidak ditemukan'));
    }

    if (headerRole && headerRole !== user.role) {
      return next(new AppError(403, 'Peran pada header tidak sesuai dengan akun pengguna'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Autentikasi diperlukan'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, `Akses ditolak. Peran yang diizinkan: ${allowedRoles.join(', ')}`)
      );
    }
    return next();
  };
}
