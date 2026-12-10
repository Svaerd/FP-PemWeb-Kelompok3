# DESIGN.md — Campus Facility Care (myITS Portal Theme)

Spesifikasi desain UI untuk **Tahap 2 (Refactor & Polish Tampilan)** setelah seluruh PR fitur Tahap 1 (`Anggota 1–4`) tergabung di `main`. Referensi visual utama: **myITS Portal** (`https://portal.its.ac.id/`).

---

## 1. Filosofi Visual & Prinsip

- **Identitas:** Modern akademik ITS — tegas, bersih, kontras tinggi, bebas gradien ungu/SaaS generik, dan bebas bayangan berlebih (kedalaman dibentuk lewat lapisan permukaan dan border `1px` halus).
- **Mode Warna:** **Dark Mode sebagai default** (mengikuti tampilan utama myITS Portal) dengan **toggle Dark / Light Mode** di Navbar kanan atas yang tersimpan di `localStorage` (`cfc_theme`).
- **Teknologi:** Tailwind CSS v4 murni (`@custom-variant dark (&:where(.dark, .dark *));` di `frontend/src/index.css`) + ikon SVG inline ringan (`1.5px` stroke, tanpa menambah library UI/ikon eksternal).

---

## 2. Token Warna (Dark & Light)

### Permukaan & Teks

| Peran | Dark Mode (Default) | Light Mode | Catatan |
| :--- | :--- | :--- | :--- |
| Canvas / Background | `#090B0E` | `#F4F7FA` | Hindari `#000000` / `#FFFFFF` murni |
| Card / Surface | `#13171D` | `#FFFFFF` | Radius `12px` (`rounded-xl`) |
| Surface Elevated / Hover | `#1C212A` | `#F8FAFC` | Hover baris tabel & kartu interaktif |
| Border Halus | `#232933` | `#E2E8F0` | `border` `1px` pengganti drop shadow |
| Teks Utama | `#F1F5F9` | `#0F172A` | Kontras ≥ 12:1 |
| Teks Sekunder / Label | `#94A3B8` | `#475569` | Kontras ≥ 4.5:1 (WCAG AA) |
| Teks Muted / Placeholder | `#64748B` | `#64748B` | |

### Aksen Brand ITS

| Peran | Dark Mode | Light Mode | Penggunaan |
| :--- | :--- | :--- | :--- |
| ITS Primary Blue | `#0165B9` (hover `#0277D4`) | `#0165B9` (hover `#015298`) | Tombol aksi utama, focus ring |
| Active Nav Pill | `bg-[#0B3B60]/80 text-sky-300 border-sky-500/25` | `bg-sky-50 text-[#0165B9] border-sky-200` | Item navigasi aktif di Navbar |
| ITS Teal Accent | `#16A394` / `text-teal-400` | `#0F766E` | Indikator `Live • 8s`, bar kategori |

### Badge Status & Prioritas (Konsisten di Semua Halaman)

Gunakan pill kecil (`rounded-full px-2.5 py-0.5 text-xs font-medium border`) dengan titik indikator (`w-1.5 h-1.5 rounded-full`) agar makna tidak bergantung pada warna saja:

- **Status Laporan:**
  - `Dilaporkan`: Sky/Slate (`bg-sky-500/10 text-sky-400 border-sky-500/25` | light: `bg-sky-50 text-sky-700 border-sky-200`)
  - `Ditugaskan`: Indigo (`bg-indigo-500/10 text-indigo-400 border-indigo-500/25` | light: `bg-indigo-50 text-indigo-700 border-indigo-200`)
  - `Dikerjakan`: Amber (`bg-amber-500/10 text-amber-400 border-amber-500/25` | light: `bg-amber-50 text-amber-700 border-amber-200`)
  - `Selesai`: Emerald (`bg-emerald-500/10 text-emerald-400 border-emerald-500/25` | light: `bg-emerald-50 text-emerald-700 border-emerald-200`)
  - `Ditolak`: Rose (`bg-rose-500/10 text-rose-400 border-rose-500/25` | light: `bg-rose-50 text-rose-700 border-rose-200`)
  - `Duplikat`: Purple (`bg-purple-500/10 text-purple-400 border-purple-500/25` | light: `bg-purple-50 text-purple-700 border-purple-200`)
- **Peringatan:**
  - `Terlambat` / `Stok Menipis`: Rose solid-tint (`bg-rose-500/15 text-rose-400 border-rose-500/30`)
  - `Potensi Duplikat`: Amber/Orange (`bg-orange-500/15 text-orange-400 border-orange-500/30`)

---

## 3. Tipografi

Tambahkan Google Fonts di `frontend/index.html`:
- **UI & Heading:** `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`).
- **Angka Monospace / ID / SLA / Stok:** `JetBrains Mono` (weights `400`, `500`) dengan `tabular-nums`.

Skala dasar:
- Judul Halaman (`h1`): `text-2xl font-bold tracking-tight`
- Judul Kartu (`h2`): `text-base font-semibold`
- Label Tabel / Form: `text-xs font-medium uppercase tracking-wider` (tabel) / `text-sm font-medium` (form)
- Body: `text-sm leading-relaxed`

---

## 4. App Shell (`App.jsx`)

- **Top Horizontal Navbar** (`sticky top-0 z-30 border-b backdrop-blur-md`):
  - **Kiri:** Emblem geometris biru-teal ITS + teks `Campus Facility Care` + tautan horizontal (`Dashboard`, `Laporan`, `Kategori`, `Lokasi`, `Teknisi`, `Suku Cadang`) dengan gaya *active pill* ITS Blue.
  - **Kanan:** Tombol toggle **Dark / Light Mode** (ikon bulan/matahari) + **Role Switcher** bergaya *profile chip* myITS (`Nama` + badge peran `PELAPOR` / `ADMIN` / `TEKNISI`).
- **Kontainer Utama:** `mx-auto max-w-7xl px-4 sm:px-6 py-6`.
- **Footer:** `© 2026 Campus Facility Care — Kelompok 3 PemWeb ITS` di bagian bawah halaman.

---

## 5. Blueprint Halaman Utama

### A. `/dashboard` — Bento 2:1 ala myITS Portal

- **Kolom Kiri (`lg:col-span-2`, 2/3 lebar):**
  1. **Header Strip:** Salam singkat sesuai peran aktif + badge `Live • 8s` (teal pulse) + tombol CTA utama (`+ Buat Laporan` atau `Lihat Laporan`).
  2. **4 Kartu KPI:** `Total Laporan`, `Terlambat SLA`, `Rata-rata Selesai (Jam)`, `Tepat Waktu (%)` menggunakan angka `JetBrains Mono tabular-nums`.
  3. **Distribusi Status & Kategori:** Bar progres horizontal proporsional (ITS Blue & Teal) tanpa library grafik berat.
  4. **Daftar Laporan Terlambat:** Tabel/kartu ringkas berisi ID, judul, lokasi, prioritas, dan tautan langsung ke `/laporan/:id`.
- **Kolom Kanan (`lg:col-span-1`, 1/3 lebar):**
  1. **Kartu Profil Peran Aktif** (terinspirasi kartu akun di myITS Portal): Avatar inisial biru, nama pengguna, email, peran aktif, serta daftar hak akses ringkasnya.
  2. **Kartu Peringatan Stok Minimum** (terinspirasi panel *Announcement* myITS Portal): Daftar suku cadang dengan `stok <= stok_minimum`, sisa stok vs minimum, dan tautan ke `/suku-cadang`.

### B. `/laporan` & `/laporan/:id`

- **Daftar Laporan (`/laporan`):** Panel filter dalam kartu surface (`search`, `status`, `kategori`, `prioritas`, `gedung`, `sort`), tabel responsif, badge `Terlambat` & `Potensi Duplikat`, serta pagination jelas.
- **Detail Laporan (`/laporan/:id`):** Grid 2:1 — Kiri: informasi laporan, suku cadang terpakai, dan `StatusTimeline.jsx` (garis vertikal bersih); Kanan: `ActionPanel.jsx` (tombol aksi kontekstual sesuai peran & status) + `CompleteReportModal.jsx` (modal `bg-[#13171D]` dengan backdrop `bg-black/60`).

### C. Master Data (`/kategori`, `/lokasi`, `/teknisi`, `/suku-cadang`)

- Menggunakan `MasterCrudPage.jsx` yang dipoles ke token surface Dark/Light myITS Portal, input dengan `focus:ring-2 focus:ring-[#0165B9]`, dan tombol aksi minimal `44x44px` tap target di mobile.

---

## 6. Standar 4 State UI & Aksesibilitas

1. **Loading:** Skeleton pulse (`bg-slate-200 dark:bg-[#1C212A]`) menyerupai bentuk kartu/baris, bukan sekadar teks polos.
2. **Empty:** Ikon SVG netral + pesan jelas + tombol aksi jika relevan (mis. `"Buat Laporan Pertama"`).
3. **Error Server/Jaringan:** Banner rose subtle dengan pesan dari `{ message }` API + tombol `"Coba Lagi"`.
4. **Validasi Form:** Tampilkan `errors.<field>` tepat di bawah input terkait dengan teks rose yang kontras.
5. **Aksesibilitas:** Semua elemen interaktif memiliki `focus-visible:outline-2 focus-visible:outline-[#0165B9]`, atribut `aria-label` pada kontrol ikon, dan kontras teks memenuhi WCAG AA.

---

## 7. Checklist Eksekusi Tahap 2

1. Pastikan seluruh PR Tahap 1 (`Anggota 1–4`) sudah ter-merge ke `main`.
2. Buat branch `feat/ui-myits-theme` dari `main`.
3. Pasang font `Plus Jakarta Sans` & `JetBrains Mono` di `frontend/index.html` dan konfigurasi tema + `.dark` variant di `frontend/src/index.css`.
4. Tambahkan `ThemeContext` (default `dark`, toggle di Navbar) dan refactor shell `App.jsx`.
5. Buat helper badge terpusat (`frontend/src/lib/badges.js`) lalu poles `/dashboard`, `/laporan*`, `ActionPanel`, `StatusTimeline`, `CompleteReportModal`, dan `MasterCrudPage`.
6. Verifikasi `npm --prefix frontend run build`, cek tampilan Dark & Light Mode di browser (desktop & mobile), lalu ambil screenshot untuk `README.md`.
