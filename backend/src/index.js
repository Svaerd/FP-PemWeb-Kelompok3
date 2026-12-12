import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import prisma from './lib/prisma.js';
import { errorHandler } from './middlewares/errorHandler.js';

import dashboardRouter from './routes/dashboard.js';
import selesaikanRouter from './routes/selesaikan.js';
import masterDataRouter from './routes/masterData.js';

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

app.use('/api', masterDataRouter);

// TODO Tahap 1:
// Anggota 2: /api/laporan (GET, POST, GET/:id, PUT/:id, DELETE/:id)
// Anggota 3: /api/laporan/:id/tugaskan, kerjakan, tolak, duplikat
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
