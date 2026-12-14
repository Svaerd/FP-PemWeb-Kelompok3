import prisma from '../lib/prisma.js';
import { AppError } from './errorHandler.js';

const USER_CACHE_TTL_MS = 15_000;
const userCache = new Map();

export function clearUserCache(userId) {
  if (userId) {
    userCache.delete(userId);
  } else {
    userCache.clear();
  }
}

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

    const now = Date.now();
    const cached = userCache.get(userId);
    let user;
    if (cached && cached.expiresAt > now) {
      user = cached.user;
    } else {
      user = await prisma.user.findUnique({
        where: { id: userId },
        include: { teknisi: true },
      });
      if (!user) {
        return next(new AppError(401, 'Pengguna tidak ditemukan'));
      }
      userCache.set(userId, { user, expiresAt: now + USER_CACHE_TTL_MS });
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
