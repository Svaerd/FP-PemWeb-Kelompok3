import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import prisma from './lib/prisma.js';
import { errorHandler } from './middlewares/errorHandler.js';
import dashboardRouter from './routes/dashboard.js';
import selesaikanRouter from './routes/selesaikan.js';
import laporanRouter from './routes/laporan.js';
import masterDataRouter from './routes/masterData.js';
import penugasanRouter from './routes/penugasan.js';
import masterDataRouter from './routes/masterData.js';
import penugasanRouter from './routes/penugasan.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    next(err);
  }
});

// Endpoint minimal users untuk Role Switcher (Tahap 0; dapat diperluas Anggota 1)
app.get('/api/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: [{ role: 'asc' }, { id: 'asc' }],
      include: { teknisi: true },
    });
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// Anggota 1: CRUD master data (kategori, lokasi, teknisi, suku-cadang)
app.use('/api', masterDataRouter);

// Anggota 2: CRUD & filter laporan
app.use('/api/laporan', laporanRouter);

// Anggota 3: alur penugasan, state machine & audit log
// (POST /api/laporan/:id/tugaskan, kerjakan, tolak, duplikat)
app.use('/api/laporan', penugasanRouter);

// TODO Tahap 1:
// Anggota 4: /api/laporan/:id/selesaikan, /api/dashboard/ringkasan
app.use('/api/dashboard', dashboardRouter);
app.use('/api/laporan', selesaikanRouter);

app.use((_req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan', errors: {} });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
