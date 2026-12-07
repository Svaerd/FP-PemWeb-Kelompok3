# AGENTS.md — Campus Facility Care (FP PemWeb Kelompok 3)

Panduan resmi untuk AI coding agent dan anggota tim dalam mengerjakan **Campus Facility Care**. Spesifikasi lengkap produk ada di [`draft fp pemweb.md`](./draft%20fp%20pemweb.md).

## 1. Tech Stack & Bahasa

- **Bahasa:** JavaScript murni (`.js` di backend, `.jsx` di frontend) — **tanpa TypeScript**.
- **Package Manager:** `npm` (terpisah di `backend/` dan `frontend/`).
- **Backend:** Express.js + Prisma ORM + PostgreSQL (Neon cloud bersama).
- **Frontend:** React + Vite + React Router + Tailwind CSS v4 + Fetch API.
- **Autentikasi Simulasi:** Dropdown Role Switcher di Navbar mengirim header `X-User-Id` dan `X-Role` (`PELAPOR`, `ADMIN`, `TEKNISI`) pada setiap request.

## 2. Struktur Direktori & Helper Tahap 0

```text
.
├── AGENTS.md
├── README.md
├── draft fp pemweb.md
├── .gitignore
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── scripts/
│   │   └── verify-scenarios.js
│   ├── src/
│   │   ├── lib/prisma.js
│   │   ├── middlewares/
│   │   │   ├── auth.js          # requireUser, requireRole(...roles)
│   │   │   └── errorHandler.js  # AppError, errorHandler
│   │   ├── routes/
│   │   │   ├── masterData.js    # Anggota 1
│   │   │   ├── laporan.js       # Anggota 2
│   │   │   ├── penugasan.js     # Anggota 3 (+ selesaikan Anggota 4 atau routes/selesaikan.js)
│   │   │   └── dashboard.js     # Anggota 4
│   │   └── index.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── ActionPanel.jsx          # Anggota 3
    │   │   ├── StatusTimeline.jsx       # Anggota 3
    │   │   └── CompleteReportModal.jsx  # Anggota 4
    │   ├── context/AuthContext.jsx      # useAuth()
    │   ├── lib/api.js                   # apiFetch(), ApiError
    │   ├── pages/
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

**Wajib pakai ulang helper Tahap 0** (jangan buat wrapper auth/fetch/error baru):

- Backend: `requireUser`, `requireRole` (`src/middlewares/auth.js`), `AppError` (`src/middlewares/errorHandler.js`), `prisma` (`src/lib/prisma.js`).
- Frontend: `apiFetch` (`src/lib/api.js`), `useAuth` (`src/context/AuthContext.jsx`).

## 3. Konvensi Penamaan & Kontrak API

https://docs.google.com/document/d/1acTvY0-2iXdXeI961MdLYhJ0d5OcffLlNUmwzIoso_Y/edit?tab=t.sxkiiafkdygu#heading=h.26cy3pc9c8am

- **Konsisten `snake_case`** di seluruh field model Prisma dan payload JSON API (`waktu_dibuat`, `waktu_selesai`, `pelapor_id`, `kategori_id`, `lokasi_id`, `user_id`, `batas_tugas_aktif`, `potensi_duplikat`, `stok_minimum`, `suku_cadang_id`, `status_lama`, `status_baru`, `aktor_id`).
- **Format Error JSON Standar:**
  ```json
  {
    "message": "Ringkasan error yang jelas untuk pengguna",
    "errors": {}
  }
  ```
- **Kode Status HTTP:** `200`/`201` sukses, `400` validasi input, `401` header `X-User-Id` kosong/tidak valid, `403` peran/kepemilikan tidak berhak, `404` data tidak ditemukan, `409` pelanggaran state machine / kuota teknisi / stok tidak cukup.
- **Semua dropdown di frontend** (`User`, `Kategori`, `Lokasi`, `Teknisi`, `SukuCadang`) wajib mengambil data dari endpoint backend, bukan hardcode.
- **Styling Frontend (Tahap 1 vs Tahap 2):** Selama Tahap 1 gunakan **Tailwind CSS v4 standar saja** (jangan pasang library UI eksternal seperti MUI/Bootstrap/AntD dan hindari inline `style={{}}` atau CSS custom berlebih) agar refactor & polish tampilan terpusat di Tahap 2 tetap bersih.

### Kontrak Response JSON Utama

- **`GET /api/laporan`**
  ```json
  {
    "data": [
      {
        "id": 1,
        "judul": "...",
        "prioritas": "Tinggi",
        "status": "Dilaporkan",
        "potensi_duplikat": false,
        "tenggat": "2026-12-07T00:00:00.000Z",
        "waktu_dibuat": "2026-12-06T00:00:00.000Z",
        "waktu_selesai": null,
        "terlambat": true,
        "pelapor": { "id": 1, "nama": "...", "role": "PELAPOR" },
        "kategori": { "id": 1, "nama": "Listrik" },
        "lokasi": {
          "id": 1,
          "gedung": "Gedung A",
          "lantai": "1",
          "ruang": "A-101"
        }
      }
    ],
    "meta": { "page": 1, "limit": 10, "total": 25, "total_pages": 3 }
  }
  ```
- **`GET /api/laporan/:id`** mengembalikan objek laporan lengkap beserta `terlambat` dan relasi: `pelapor`, `kategori`, `lokasi`, `penugasan` (include `teknisi`), `pemakaian_suku_cadang` (include `suku_cadang`), serta `log_status` (include `aktor`, urut `waktu` ascending).
- **`GET /api/dashboard/ringkasan`**
  ```json
  {
    "total_laporan": 6,
    "per_status": [{ "status": "Dilaporkan", "jumlah": 2 }],
    "per_kategori": [{ "kategori_id": 1, "nama": "Listrik", "jumlah": 2 }],
    "terlambat": { "jumlah": 2, "daftar": [] },
    "rata_rata_waktu_selesai_jam": 36.0,
    "persentase_tepat_waktu": 100.0,
    "stok_menipis": [
      { "id": 2, "nama": "Lampu LED 18W", "stok": 2, "stok_minimum": 5 }
    ]
  }
  ```

### Kontrak Props Komponen (`/laporan/:id`)

- `ActionPanel.jsx` (Anggota 3): `{ laporan, onSuccess, onOpenCompleteModal }`
- `StatusTimeline.jsx` (Anggota 3): `{ logs }` (menerima `laporan.log_status`)
- `CompleteReportModal.jsx` (Anggota 4): `{ isOpen, laporanId, onClose, onSuccess }`

## 4. Aturan Bisnis, RBAC & Integritas Database

1. **Hak Akses (RBAC) per Endpoint:**
   - `GET` master data (`/api/kategori`, `/api/lokasi`, `/api/teknisi`, `/api/suku-cadang`) & `/api/laporan*` & `/api/dashboard/ringkasan`: `requireUser`.
   - `POST/PUT/DELETE` master data: `requireRole('ADMIN')`.
   - `POST /api/laporan`: `requireUser`.
   - `PUT/DELETE /api/laporan/:id`: `ADMIN` atau `PELAPOR` pemilik (`laporan.pelapor_id === req.user.id`), dan **hanya** saat `status === 'Dilaporkan'`.
   - `POST /api/laporan/:id/tugaskan`, `tolak`, `duplikat`: `requireRole('ADMIN')`.
   - `POST /api/laporan/:id/kerjakan` & `selesaikan`: `requireRole('TEKNISI')` dan wajib memiliki record `Penugasan` dengan `aktif: true` pada `laporan_id` tersebut (jika bukan teknisi bertugas → `403`).
2. **State Machine Status (`409 Conflict` jika di luar peta):**
   - `Dilaporkan` → `['Ditugaskan', 'Ditolak', 'Duplikat']`
   - `Ditugaskan` → `['Ditugaskan', 'Dikerjakan']` (`Ditugaskan → Ditugaskan` khusus penugasan ulang)
   - `Dikerjakan` → `['Selesai']`
   - `Selesai`, `Ditolak`, `Duplikat` → final (hanya lihat).
3. **Prioritas & SLA:**
   - `Tinggi` = 24 jam, `Sedang` = 72 jam, `Rendah` = 120 jam (`tenggat = waktu_dibuat + jam_SLA`).
   - Flag `terlambat` dihitung dinamis saat query (`tenggat < now` dan status bukan `Selesai`/`Ditolak`/`Duplikat`).
4. **Deteksi Duplikat:**
   - Saat `POST /api/laporan`, jika ada laporan aktif (`Dilaporkan`, `Ditugaskan`, `Dikerjakan`) pada `lokasi_id` dan `kategori_id` sama, tetap simpan dengan `potensi_duplikat = true`.
5. **Transaksi Atomik (`prisma.$transaction`):**
   - **`POST /api/laporan/:id/tugaskan`:** validasi transisi; jika ganti teknisi nonaktifkan `Penugasan` lama (`aktif = false`); hitung beban aktif teknisi tujuan (`aktif: true` **dan** `laporan.status` di `['Ditugaskan', 'Dikerjakan']`), jika `>= batas_tugas_aktif` → `409`; gunakan **`prisma.penugasan.upsert`** pada `laporan_id_teknisi_id` (agar teknisi yang pernah diganti bisa ditugaskan kembali tanpa error `P2002`); ubah status `Ditugaskan`, catat `LogStatus`.
   - **`POST /api/laporan/:id/selesaikan`:** wajib status `Dikerjakan` (selain itu → `409`); input `suku_cadang` boleh array kosong `[]` (tanpa material), setiap item wajib `jumlah` integer `> 0`; kurangi stok dengan `updateMany({ where: { id, stok: { gte: jumlah } }, data: { stok: { decrement: jumlah } } })`, jika `count === 0` lempar error untuk rollback dan kembalikan `409`; simpan `PemakaianSukuCadang`, set `Selesai` + `waktu_selesai`, catat `LogStatus`.
6. **Dashboard Monitoring:**
   - Agregasi di database (`prisma.groupBy`, `prisma.count`, agregasi query).
   - Frontend polling `setInterval` setiap 8 detik di `useEffect` dengan cleanup `clearInterval`.
7. **4 State UI Wajib di Setiap Halaman Frontend:**
   - Loading state, empty state, error state (jaringan/server), dan umpan balik validasi API.

## 5. Aturan Keamanan Database Cloud Bersama

Tim menggunakan **Neon PostgreSQL bersama**:

- **DILARANG** menjalankan `npx prisma migrate reset` atau `npx prisma db push --force-reset` secara sepihak.
- `backend/.env` wajib memiliki `DATABASE_URL` (pooled) **dan** `DIRECT_URL` (direct/unpooled untuk `prisma migrate`). Jangan pernah commit `.env`.
- Perubahan skema di `prisma/schema.prisma` hanya dilakukan setelah kesepakatan tim via PR.
- Skrip uji (`verify-scenarios.js`) harus membuat/membersihkan data uji sendiri dan tidak mengasumsikan database kosong.

## 6. Pembagian Modul & Git Workflow (Fork + PR)

- **Tahap 0 (Sinkronisasi Awal di `main` upstream):** kerangka `backend/` & `frontend/`, `schema.prisma`, migrasi awal, `seed.js`, kontrak error JSON, dan middleware peran.
- **Tahap 1 (Paralel via Fork masing-masing anggota, branch `feat/<modul>`):**
  - **Anggota 1 (`feat/master-data`):** CRUD `/api/kategori`, `/api/lokasi`, `/api/teknisi`, `/api/suku-cadang` (`routes/masterData.js`), halaman CRUD Master Data, penyempurnaan Role Switcher.
  - **Anggota 2 (`feat/laporan`):** `POST/GET/PUT/DELETE /api/laporan` (`routes/laporan.js`), halaman `/laporan`, `/laporan/baru`, `/laporan/:id/edit`, kerangka `/laporan/:id`.
  - **Anggota 3 (`feat/penugasan`):** helper state machine (`409`), `tugaskan`, `kerjakan`, `tolak`, `duplikat`, `LogStatus` (`routes/penugasan.js`), `ActionPanel.jsx` & `StatusTimeline.jsx`.
  - **Anggota 4 (`feat/stok-dashboard`):** `selesaikan` (anti-race condition + rollback), `GET /api/dashboard/ringkasan` (`routes/dashboard.js`), `CompleteReportModal.jsx`, halaman `/dashboard`.
- **Tahap 2 (Integrasi & Uji):** Buka **Pull Request (PR)** dari fork ke `main` upstream, pasang komponen ke `/laporan/:id`, jalankan 8 skenario uji, dan lampirkan bukti screenshot + JSON ke `README.md`.
- **Konvensi Commit:** `type(scope): subject` (imperative, huruf kecil, maks 72 karakter, mis. `feat(laporan): add duplicate detection on create`).

## 7. Perintah Umum & Pengujian

- **Backend:** `cd backend && npm install`, `npx prisma generate`, `npx prisma migrate dev`, `npm run seed`, `npm run dev`, `npm run verify`.
- **Frontend:** `cd frontend && npm install`, `npm run dev`, `npm run build`.

> Catatan Ruang Lingkup: **Tidak mengerjakan** upload foto, notifikasi email/WA, peta kampus interaktif, OAuth/JWT kompleks, atau sistem pembayaran.
