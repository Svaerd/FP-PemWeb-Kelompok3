-- CreateEnum
CREATE TYPE "Role" AS ENUM ('PELAPOR', 'ADMIN', 'TEKNISI');

-- CreateEnum
CREATE TYPE "Prioritas" AS ENUM ('Tinggi', 'Sedang', 'Rendah');

-- CreateEnum
CREATE TYPE "StatusLaporan" AS ENUM ('Dilaporkan', 'Ditugaskan', 'Dikerjakan', 'Selesai', 'Ditolak', 'Duplikat');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kategori" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,

    CONSTRAINT "Kategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lokasi" (
    "id" SERIAL NOT NULL,
    "gedung" TEXT NOT NULL,
    "lantai" TEXT NOT NULL,
    "ruang" TEXT NOT NULL,

    CONSTRAINT "Lokasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Laporan" (
    "id" SERIAL NOT NULL,
    "judul" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "prioritas" "Prioritas" NOT NULL,
    "status" "StatusLaporan" NOT NULL DEFAULT 'Dilaporkan',
    "potensi_duplikat" BOOLEAN NOT NULL DEFAULT false,
    "tenggat" TIMESTAMP(3) NOT NULL,
    "waktu_dibuat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "waktu_selesai" TIMESTAMP(3),
    "pelapor_id" INTEGER NOT NULL,
    "kategori_id" INTEGER NOT NULL,
    "lokasi_id" INTEGER NOT NULL,

    CONSTRAINT "Laporan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Teknisi" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "keahlian" TEXT NOT NULL,
    "batas_tugas_aktif" INTEGER NOT NULL DEFAULT 3,

    CONSTRAINT "Teknisi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Penugasan" (
    "id" SERIAL NOT NULL,
    "laporan_id" INTEGER NOT NULL,
    "teknisi_id" INTEGER NOT NULL,
    "tanggal_tugas" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Penugasan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SukuCadang" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "stok" INTEGER NOT NULL,
    "stok_minimum" INTEGER NOT NULL,

    CONSTRAINT "SukuCadang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PemakaianSukuCadang" (
    "id" SERIAL NOT NULL,
    "laporan_id" INTEGER NOT NULL,
    "suku_cadang_id" INTEGER NOT NULL,
    "jumlah" INTEGER NOT NULL,

    CONSTRAINT "PemakaianSukuCadang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogStatus" (
    "id" SERIAL NOT NULL,
    "laporan_id" INTEGER NOT NULL,
    "status_lama" "StatusLaporan",
    "status_baru" "StatusLaporan" NOT NULL,
    "aktor_id" INTEGER NOT NULL,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "catatan" TEXT,

    CONSTRAINT "LogStatus_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Kategori_nama_key" ON "Kategori"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "Lokasi_gedung_lantai_ruang_key" ON "Lokasi"("gedung", "lantai", "ruang");

-- CreateIndex
CREATE INDEX "Laporan_status_idx" ON "Laporan"("status");

-- CreateIndex
CREATE INDEX "Laporan_kategori_id_idx" ON "Laporan"("kategori_id");

-- CreateIndex
CREATE INDEX "Laporan_lokasi_id_idx" ON "Laporan"("lokasi_id");

-- CreateIndex
CREATE UNIQUE INDEX "Teknisi_user_id_key" ON "Teknisi"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "Penugasan_laporan_id_teknisi_id_key" ON "Penugasan"("laporan_id", "teknisi_id");

-- CreateIndex
CREATE UNIQUE INDEX "SukuCadang_nama_key" ON "SukuCadang"("nama");

-- AddForeignKey
ALTER TABLE "Laporan" ADD CONSTRAINT "Laporan_pelapor_id_fkey" FOREIGN KEY ("pelapor_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laporan" ADD CONSTRAINT "Laporan_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "Kategori"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laporan" ADD CONSTRAINT "Laporan_lokasi_id_fkey" FOREIGN KEY ("lokasi_id") REFERENCES "Lokasi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teknisi" ADD CONSTRAINT "Teknisi_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_laporan_id_fkey" FOREIGN KEY ("laporan_id") REFERENCES "Laporan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penugasan" ADD CONSTRAINT "Penugasan_teknisi_id_fkey" FOREIGN KEY ("teknisi_id") REFERENCES "Teknisi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PemakaianSukuCadang" ADD CONSTRAINT "PemakaianSukuCadang_laporan_id_fkey" FOREIGN KEY ("laporan_id") REFERENCES "Laporan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PemakaianSukuCadang" ADD CONSTRAINT "PemakaianSukuCadang_suku_cadang_id_fkey" FOREIGN KEY ("suku_cadang_id") REFERENCES "SukuCadang"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogStatus" ADD CONSTRAINT "LogStatus_laporan_id_fkey" FOREIGN KEY ("laporan_id") REFERENCES "Laporan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogStatus" ADD CONSTRAINT "LogStatus_aktor_id_fkey" FOREIGN KEY ("aktor_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
