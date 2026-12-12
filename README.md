# Campus Facility Care (myITS Facility) - FP PemWeb Kelompok 3

Aplikasi web untuk melaporkan, menugaskan, mengerjakan, dan memantau perbaikan fasilitas kampus (AC, listrik, air, IT, dan furnitur) dalam satu alur kerja terintegrasi. Sistem ini menegakkan state machine status laporan, perhitungan tenggat SLA otomatis, pemeriksaan kuota beban aktif teknisi, transaksi atomik pengurangan stok suku cadang (anti-race condition), serta dashboard monitoring dengan agregasi database.

## 1. Tech Stack

- **Backend:** Node.js, Express.js, Prisma ORM, PostgreSQL (Neon)
- **Frontend:** React 19, Vite, React Router DOM v7, Tailwind CSS v4, Fetch API
- **Autentikasi Simulasi:** Dropdown Role Switcher di header mengirim header `X-User-Id` dan `X-Role` (`PELAPOR`, `ADMIN`, `TEKNISI`), lalu diverifikasi ulang oleh middleware backend terhadap tabel `User`.

## 2. Struktur Direktori

```text
FP-PemWeb-Kelompok3/
├── AGENTS.md
├── DESIGN.md
├── README.md
├── draft fp pemweb.md
├── docs/
│   └── screenshots/
│       ├── 01-dashboard.png
│       ├── 02-laporan-list.png
│       ├── 03-laporan-detail.png
│       ├── 04-laporan-form.png
│       ├── 05-suku-cadang.png
│       ├── 06-teknisi.png
│       ├── s1-selesai-timeline.png
│       ├── s2-reassign-modal.png
│       ├── s3-stok-kurang-409.png
│       └── s6-kuota-penuh-409.png
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── scripts/
│   │   └── verify-scenarios.js
│   ├── src/
│   │   ├── lib/
│   │   │   ├── prisma.js
│   │   │   └── sla.js
│   │   ├── middlewares/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── dashboard.js
│   │   │   ├── laporan.js
│   │   │   ├── masterData.js
│   │   │   ├── penugasan.js
│   │   │   └── selesaikan.js
│   │   └── index.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── laporan/LaporanBadges.jsx
    │   │   ├── ActionPanel.jsx
    │   │   ├── CompleteReportModal.jsx
    │   │   ├── ConfirmDialog.jsx
    │   │   ├── Icons.jsx
    │   │   ├── MasterCrudPage.jsx
    │   │   └── StatusTimeline.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx
    │   │   └── ThemeContext.jsx
    │   ├── hooks/
    │   │   └── useMasterOptions.js
    │   ├── lib/
    │   │   ├── api.js
    │   │   └── laporan.js
    │   ├── pages/
    │   │   ├── DashboardPage.jsx
    │   │   ├── KategoriPage.jsx
    │   │   ├── LaporanDetailPage.jsx
    │   │   ├── LaporanFormPage.jsx
    │   │   ├── LaporanListPage.jsx
    │   │   ├── LokasiPage.jsx
    │   │   ├── SukuCadangPage.jsx
    │   │   └── TeknisiPage.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## 3. Rancangan Database (ERD)

Skema Prisma lengkap berada di `backend/prisma/schema.prisma` beserta file migrasi di `backend/prisma/migrations/` dan seed data di `backend/prisma/seed.js`.

```mermaid
erDiagram
    User ||--o{ Laporan : "melaporkan"
    User ||--o| Teknisi : "profil_teknisi"
    User ||--o{ LogStatus : "aktor"
    Kategori ||--o{ Laporan : "kategori"
    Lokasi ||--o{ Laporan : "lokasi"
    Laporan ||--o{ Penugasan : "memiliki"
    Teknisi ||--o{ Penugasan : "ditugaskan"
    Laporan ||--o{ PemakaianSukuCadang : "memakai"
    SukuCadang ||--o{ PemakaianSukuCadang : "digunakan"
    Laporan ||--o{ LogStatus : "riwayat"

    User {
        int id PK
        string nama
        string email UK
        Role role
    }
    Kategori {
        int id PK
        string nama UK
    }
    Lokasi {
        int id PK
        string gedung
        string lantai
        string ruang
    }
    Teknisi {
        int id PK
        int user_id FK
        string nama
        string keahlian
        int batas_tugas_aktif
    }
    Laporan {
        int id PK
        string judul
        string deskripsi
        Prioritas prioritas
        StatusLaporan status
        boolean potensi_duplikat
        datetime tenggat
        datetime waktu_dibuat
        datetime waktu_selesai
        int pelapor_id FK
        int kategori_id FK
        int lokasi_id FK
    }
    Penugasan {
        int id PK
        int laporan_id FK
        int teknisi_id FK
        datetime tanggal_tugas
        boolean aktif
    }
    SukuCadang {
        int id PK
        string nama UK
        int stok
        int stok_minimum
    }
    PemakaianSukuCadang {
        int id PK
        int laporan_id FK
        int suku_cadang_id FK
        int jumlah
    }
    LogStatus {
        int id PK
        int laporan_id FK
        StatusLaporan status_lama
        StatusLaporan status_baru
        int aktor_id FK
        datetime waktu
        string catatan
    }
```

## 4. Aturan Bisnis & Daftar API

### State Machine Status & SLA

- **Transisi sah (di luar peta ditolak `409 Conflict`):**
  - `Dilaporkan` -> `Ditugaskan`, `Ditolak`, `Duplikat`
  - `Ditugaskan` -> `Ditugaskan` (penugasan ulang), `Dikerjakan`
  - `Dikerjakan` -> `Selesai`
  - `Selesai`, `Ditolak`, `Duplikat` -> status final (hanya lihat)
- **SLA otomatis saat laporan dibuat (`tenggat = waktu_dibuat + jam_SLA`):**
  - `Tinggi`: 24 jam
  - `Sedang`: 72 jam
  - `Rendah`: 120 jam
  - Flag `terlambat` dihitung dinamis saat query API (`tenggat < now` dan status belum final).

### Ringkasan Endpoint API

| Method & Path | Peran | Fungsi |
| :--- | :--- | :--- |
| `GET /api/health` | Publik | Cek kesehatan server dan koneksi database |
| `GET /api/users` | Publik | Daftar akun pengguna untuk dropdown Role Switcher |
| `GET /api/kategori`, `/lokasi`, `/teknisi`, `/suku-cadang` | Semua (`requireUser`) | Baca data master dan beban tugas aktif teknisi |
| `POST/PUT/DELETE /api/kategori`, `/lokasi`, `/teknisi`, `/suku-cadang` | `ADMIN` | Kelola data master |
| `GET /api/laporan` | Semua (`requireUser`) | Pencarian, filter (`status`, `kategori`, `prioritas`, `gedung`), sort, dan pagination |
| `POST /api/laporan` | Semua (`requireUser`) | Buat laporan baru, hitung tenggat SLA, dan deteksi `potensi_duplikat` |
| `GET /api/laporan/:id` | Semua (`requireUser`) | Detail laporan lengkap beserta penugasan, suku cadang, dan `log_status` |
| `PUT/DELETE /api/laporan/:id` | `ADMIN` / `PELAPOR` pemilik | Ubah atau hapus laporan (hanya saat status `Dilaporkan`) |
| `POST /api/laporan/:id/tugaskan` | `ADMIN` | Tugaskan / tugaskan ulang teknisi (cek kuota aktif, `upsert` penugasan) |
| `POST /api/laporan/:id/tolak` | `ADMIN` | Tolak laporan (`Dilaporkan` -> `Ditolak`) |
| `POST /api/laporan/:id/duplikat` | `ADMIN` | Tandai laporan duplikat (`Dilaporkan` -> `Duplikat`) |
| `POST /api/laporan/:id/kerjakan` | `TEKNISI` bertugas | Mulai kerjakan laporan (`Ditugaskan` -> `Dikerjakan`) |
| `POST /api/laporan/:id/selesaikan` | `TEKNISI` bertugas | Transaksi atomik kurangi stok (`updateMany` bersyarat) + catat pemakaian + `Selesai` |
| `GET /api/dashboard/ringkasan` | Semua (`requireUser`) | Agregasi DB jumlah per status, per kategori, terlambat SLA, rata-rata selesai, stok menipis |

## 5. Cara Menjalankan Lokal

### Prasyarat

- Node.js 20+ dan npm
- Database PostgreSQL (misalnya Neon) dengan connection string pooled (`DATABASE_URL`) dan direct (`DIRECT_URL`)

### Langkah Setup Backend

```bash
cd backend
cp .env.example .env
# Isi DATABASE_URL dan DIRECT_URL di backend/.env
npm install
npx prisma generate
npx prisma migrate dev
npm run seed
npm run dev
```

Backend berjalan di `http://localhost:5000`.

### Langkah Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`. Untuk build produksi:

```bash
cd frontend && npm run build
```

## 6. Tangkapan Layar Antarmuka

| Halaman | Tampilan |
| :--- | :--- |
| **Dashboard Monitoring (`/dashboard`)** | ![Dashboard Monitoring](docs/screenshots/01-dashboard.png) |
| **Daftar Laporan (`/laporan`)** | ![Daftar Laporan](docs/screenshots/02-laporan-list.png) |
| **Detail Laporan (`/laporan/:id`) - Peran Admin** | ![Detail Laporan](docs/screenshots/03-laporan-detail.png) |
| **Formulir Buat Laporan (`/laporan/baru`)** | ![Formulir Buat Laporan](docs/screenshots/04-laporan-form.png) |
| **Master Suku Cadang (`/suku-cadang`)** | ![Master Suku Cadang](docs/screenshots/05-suku-cadang.png) |
| **Master Teknisi (`/teknisi`)** | ![Master Teknisi](docs/screenshots/06-teknisi.png) |

## 7. Bukti Pengujian 8 Skenario End-to-End

Pengujian otomatis dijalankan menggunakan `backend/scripts/verify-scenarios.js` yang membuat fixture terisolasi dan membersihkannya kembali di blok `finally`:

```bash
cd backend
npm run verify
```

Hasil eksekusi (`8/8` skenario lulus, exit code `0`):

```text
Memverifikasi API di http://localhost:5099...
✓ Health check & koneksi DB OK
✓ Users tersedia (6 akun)
✓ Skenario 1: Alur lengkap + pengurangan stok + LogStatus OK
✓ Skenario 2: Penugasan ulang + upsert kembali ke teknisi lama OK
✓ Skenario 6: Penolakan beban teknisi penuh (409) OK
✓ Skenario 5: Transisi status tidak valid (409) OK
✓ Skenario 3: Stok tidak cukup (409 + rollback penuh) OK
✓ Skenario 4: Idempotensi berurutan & paralel Promise.all OK
✓ Skenario 7: Deteksi potensi_duplikat & tandai Duplikat OK
✓ Skenario 8: Konsistensi Dashboard vs /api/laporan OK

SEMUA 8 SKENARIO VERIFIKASI LULUS!
```

### Cuplikan Respons JSON API per Skenario

#### Skenario 1 - Alur Lengkap (`Dilaporkan -> Ditugaskan -> Dikerjakan -> Selesai`)

`POST /api/laporan/:id/selesaikan` (HTTP `200`):

```json
{
  "id": 17,
  "status": "Selesai",
  "waktu_selesai": "2026-12-12T17:26:16.560Z",
  "pemakaian_suku_cadang": [
    {
      "suku_cadang_id": 13,
      "nama": "PartA doccap_1797096346574",
      "jumlah": 2,
      "stok_tersisa": 8
    }
  ],
  "log_status": [
    { "status_lama": null, "status_baru": "Dilaporkan", "catatan": "Laporan dibuat" },
    { "status_lama": "Dilaporkan", "status_baru": "Ditugaskan", "catatan": "Ditugaskan ke Teknisi1 doccap_1797096346574" },
    { "status_lama": "Ditugaskan", "status_baru": "Dikerjakan", "catatan": "Teknisi mulai mengerjakan laporan" },
    { "status_lama": "Dikerjakan", "status_baru": "Selesai", "catatan": "Selesai S1" }
  ]
}
```

![Skenario 1 - Laporan Selesai dan Linimasa](docs/screenshots/s1-selesai-timeline.png)

#### Skenario 2 - Penugasan Ulang Teknisi (`Ditugaskan -> Ditugaskan`)

`POST /api/laporan/:id/tugaskan` kembali ke teknisi awal (HTTP `200`, penugasan lama `aktif: false`, tanpa error `P2002`):

```json
{
  "message": "Teknisi berhasil ditugaskan",
  "data": {
    "id": 18,
    "status": "Ditugaskan",
    "penugasan": [
      { "teknisi_id": 11, "aktif": true },
      { "teknisi_id": 10, "aktif": false }
    ],
    "log_status_terakhir": {
      "status_lama": "Ditugaskan",
      "status_baru": "Ditugaskan",
      "catatan": "Penugasan ulang ke Teknisi1 doccap_1797096346574"
    }
  }
}
```

![Skenario 2 - Modal Tugaskan Ulang Teknisi](docs/screenshots/s2-reassign-modal.png)

#### Skenario 3 - Stok Tidak Cukup (Rollback Atomik)

`POST /api/laporan/:id/selesaikan` dengan `PartA` (1 unit) + `PartB` (5 unit, stok tersedia 1) ditolak HTTP `409`, stok kedua suku cadang kembali utuh (`partA: 8`, `partB: 1`):

```json
{
  "status": 409,
  "body": {
    "message": "Stok 'PartB doccap_1797096346574' tidak mencukupi (tersedia: 1, diminta: 5)",
    "errors": {}
  },
  "stok_setelah_rollback": {
    "partA": 8,
    "partB": 1
  }
}
```

![Skenario 3 - Error 409 Stok Tidak Cukup](docs/screenshots/s3-stok-kurang-409.png)

#### Skenario 4 - Idempotensi Berurutan & Paralel (`Promise.all`)

Permintaan berulang pada laporan `Selesai` ditolak `409`; dua permintaan paralel pada laporan `Dikerjakan` menghasilkan tepat `[200, 409]` dan stok berkurang satu kali (`8 -> 6`):

```json
{
  "sequential_repeat": {
    "status": 409,
    "body": {
      "message": "Laporan berstatus 'Selesai', hanya laporan berstatus 'Dikerjakan' yang dapat diselesaikan",
      "errors": {}
    }
  },
  "parallel_race_statuses": [200, 409],
  "stok_akhir_partA": 6
}
```

#### Skenario 5 - Transisi Status Tidak Valid

`POST /api/laporan/:id/selesaikan` saat status masih `Dilaporkan` (HTTP `409`):

```json
{
  "message": "Laporan berstatus 'Dilaporkan', hanya laporan berstatus 'Dikerjakan' yang dapat diselesaikan",
  "errors": {}
}
```

#### Skenario 6 - Beban Tugas Teknisi Penuh

`POST /api/laporan/:id/tugaskan` saat beban aktif mencapai `batas_tugas_aktif` (HTTP `409`):

```json
{
  "message": "Teknisi Teknisi1 doccap_1797096346574 sudah mencapai batas tugas aktif (1).",
  "errors": {
    "batas_tugas_aktif": 1,
    "beban_aktif": 1
  }
}
```

![Skenario 6 - Error 409 Beban Teknisi Penuh](docs/screenshots/s6-kuota-penuh-409.png)

#### Skenario 7 - Deteksi & Penandaan Duplikat

`POST /api/laporan` di lokasi & kategori aktif yang sama memberi `potensi_duplikat: true`, lalu `POST /api/laporan/:id/duplikat` mengubah status menjadi `Duplikat`:

```json
{
  "create_status": 201,
  "potensi_duplikat": true,
  "mark_duplicate_status": 200,
  "updated_status": "Duplikat",
  "catatan": "Duplikat dari #19"
}
```

![Skenario 7 - Peringatan Potensi Duplikat dan Aksi Tandai Duplikat](docs/screenshots/03-laporan-detail.png)

#### Skenario 8 - Konsistensi Dashboard vs Daftar Laporan

`GET /api/dashboard/ringkasan` identik dengan total query `GET /api/laporan` (terlihat pada tangkapan layar [Dashboard](docs/screenshots/01-dashboard.png) dan [Daftar Laporan](docs/screenshots/02-laporan-list.png)):

```json
{
  "dashboard_total_laporan": 11,
  "laporan_meta_total": 11,
  "per_status": [
    { "status": "Dilaporkan", "jumlah": 3 },
    { "status": "Ditugaskan", "jumlah": 2 },
    { "status": "Dikerjakan", "jumlah": 1 },
    { "status": "Selesai", "jumlah": 3 },
    { "status": "Ditolak", "jumlah": 1 },
    { "status": "Duplikat", "jumlah": 1 }
  ],
  "rata_rata_waktu_selesai_jam": 12,
  "persentase_tepat_waktu": 100
}
```

## 8. Pembagian Tugas Tim (Kelompok 3)

| Anggota | Modul Tanggung Jawab | Cakupan Backend & Frontend |
| :--- | :--- | :--- |
| **Anggota 1** | Setup Proyek, Database & Master Data | `schema.prisma`, migrasi, `seed.js`, CRUD `/api/kategori`, `/api/lokasi`, `/api/teknisi`, `/api/suku-cadang`, halaman Master Data, serta komponen Role Switcher (`User`). |
| **Anggota 2** | Pelaporan, Pencarian & Detail Laporan | Endpoint `POST/GET/PUT/DELETE /api/laporan` (search, filter, sort, pagination, deteksi duplikat), halaman `/laporan`, `/laporan/baru`, `/laporan/:id/edit`, dan `/laporan/:id`. |
| **Anggota 3** | Alur Penugasan, State Machine & Audit Log | State machine (`409`), transaksi `tugaskan` & `tugaskan ulang`, endpoint `kerjakan`, `tolak`, `duplikat`, serta komponen `ActionPanel.jsx` dan `StatusTimeline.jsx`. |
| **Anggota 4** | Penyelesaian Tugas, Stok & Dashboard | Transaksi atomik `selesaikan` (`updateMany` bersyarat + rollback), kalkulasi SLA, endpoint `GET /api/dashboard/ringkasan`, modal `CompleteReportModal.jsx`, dan halaman `/dashboard` dengan polling 8 detik. |
