export class AppError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      message: err.message,
      errors: err.errors || {},
    });
  }

  // Prisma unique constraint violation
  if (err?.code === 'P2002') {
    return res.status(409).json({
      message: 'Data sudah ada (konflik keunikan)',
      errors: { target: err.meta?.target || [] },
    });
  }

  // Prisma foreign key constraint violation (P2003 or Postgres 23001 RESTRICT)
  if (err?.code === 'P2003' || err?.message?.includes('23001')) {
    return res.status(409).json({
      message: 'Data tidak dapat dihapus karena masih digunakan oleh data lain',
      errors: {},
    });
  }

  // Prisma record not found
  if (err?.code === 'P2025') {
    return res.status(404).json({
      message: 'Data tidak ditemukan',
      errors: {},
    });
  }

  console.error('[Unhandled Error]', err);
  return res.status(500).json({
    message: 'Terjadi kesalahan pada server',
    errors: {},
  });
}
