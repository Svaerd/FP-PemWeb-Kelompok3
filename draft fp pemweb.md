# Campus Facility Care

## 1\. Ringkasan Proyek

Campus Facility Care adalah aplikasi web untuk melaporkan, menugaskan, mengerjakan, dan memantau perbaikan fasilitas kampus (AC, lampu, keran, proyektor, furnitur, dan sebagainya) dalam satu sistem terintegrasi. Aplikasi ini menyelesaikan masalah pelaporan kerusakan yang sering tercecer di grup percakapan, ketidakjelasan penanggung jawab teknisi, serta tidak tercatatnya penggunaan suku cadang yang menyebabkan kehabisan stok mendadak.

Tech stack: React \+ React Router \+ Tailwind CSS (frontend), Express (backend), PostgreSQL \+ Prisma (database).

```txt
campus-facility-care/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   └── index.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.jsx
│   └── package.json
├── .gitignore
└── README.md
```

## 2\. Pengguna Aplikasi

|          Peran           |                     Kebutuhan                     |                                               Hak utama                                               |
| :----------------------: | :-----------------------------------------------: | :---------------------------------------------------------------------------------------------------: |
| Pelapor (mahasiswa/staf) |     Melaporkan kerusakan dan memantau status      |   Membuat laporan, mengubah/menghapus laporan (saat status Dilaporkan), melihat status dan linimasa   |
|       Admin sarana       |        Mengendalikan alur dan beban kerja         | Memverifikasi, menugaskan/menugaskan ulang teknisi, menolak, menandai duplikat, mengelola data master |
|         Teknisi          | Mengerjakan tugas dan mencatat bahan yang dipakai |                  Memulai pekerjaan, menyelesaikan laporan dengan rincian suku cadang                  |

Untuk menyederhanakan autentikasi agar fokus pada proses bisnis utama, pemilihan pengguna aktif dilakukan lewat dropdown switcher di navbar frontend (dikirim melalui header `X-User-Id` dan `X-Role`) yang merujuk pada data di tabel `User`. Backend tetap memvalidasi peran dan hak akses sebelum mengizinkan setiap aksi.

## 3\. Proses Bisnis

### 3.1 Alur Status

- Dilaporkan ──┬──\> Ditugaskan (dapat ditugaskan ulang) ──\> Dikerjakan ──\> Selesai
-              ├──\> Ditolak
-              └──\> Duplikat

Percabangan keputusan: pada status **Dilaporkan**, admin memilih satu dari tiga hasil: menugaskan teknisi (**Ditugaskan**), menolak laporan (**Ditolak**), atau menandainya sebagai duplikat (**Duplikat**). Pada status **Ditugaskan**, admin juga dapat melakukan penugasan ulang (**Ditugaskan \-\> Ditugaskan**).

### 3.2 Tindakan yang Diizinkan pada Setiap Status

|       Status       |                        Tindakan yang boleh                        |                 Pelaku                  |
| :----------------: | :---------------------------------------------------------------: | :-------------------------------------: |
|     Dilaporkan     | Tugaskan teknisi, Tolak, Tandai duplikat, Ubah atau hapus laporan |    Admin (ubah/hapus: juga Pelapor)     |
|     Ditugaskan     |       Mulai kerjakan, Tugaskan ulang (ganti/tambah teknisi)       | Teknisi (mulai), Admin (tugaskan ulang) |
|     Dikerjakan     |              Selesaikan laporan (dengan suku cadang)              |                 Teknisi                 |
|      Selesai       |                            Hanya lihat                            |                  Semua                  |
| Ditolak / Duplikat |                            Hanya lihat                            |                  Semua                  |

### 3.3 Prioritas dan Tenggat SLA

Setiap laporan memiliki prioritas yang menentukan batas waktu penanganan (SLA). Tenggat dihitung otomatis saat laporan dibuat: `tenggat = waktu_dibuat + jam_SLA`.

| Prioritas |                Contoh                |   Batas waktu    |
| :-------: | :----------------------------------: | :--------------: |
|  Tinggi   | Korsleting listrik, pipa bocor besar | 1 hari (24 jam)  |
|  Sedang   |       AC mati, proyektor rusak       | 3 hari (72 jam)  |
|  Rendah   |     Kursi goyang, cat mengelupas     | 5 hari (120 jam) |

Laporan dianggap **Terlambat** bila `tenggat < waktu_sekarang` dan statusnya belum `Selesai`, `Ditolak`, atau `Duplikat`. Penandaan ini dihitung secara dinamis saat query API sehingga tidak memerlukan cron job.

## 4\. Rancangan Database

Database relasional PostgreSQL dengan Prisma ORM:

|        Tabel        |                                                    Isi penting                                                    |                 Peran dalam model                 |
| :-----------------: | :---------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------: |
|        User         |                                  id, nama, email, role (PELAPOR, ADMIN, TEKNISI)                                  |   Master aktor pengguna & autentikasi simulasi    |
|      Kategori       |                                     id, nama (Listrik, AC, Air, IT, Furnitur)                                     |              Master, sumber dropdown              |
|       Lokasi        |                                             id, gedung, lantai, ruang                                             |              Master, sumber dropdown              |
|       Laporan       | id, judul, deskripsi, prioritas, status, tenggat, waktu_dibuat, waktu_selesai, pelapor_id, kategori_id, lokasi_id |                 Tabel Induk utama                 |
|       Teknisi       |                                  id, user_id, nama, keahlian, batas_tugas_aktif                                   |           Master profil & kuota teknisi           |
|      Penugasan      |                                 id, laporan_id, teknisi_id, tanggal_tugas, aktif                                  | Tabel penghubung many-to-many Laporan dan Teknisi |
|     SukuCadang      |                                           id, nama, stok, stok_minimum                                            |           Master inventaris suku cadang           |
| PemakaianSukuCadang |                                      id, laporan_id, suku_cadang_id, jumlah                                       |     Detail pemakaian suku cadang per Laporan      |
|      LogStatus      |                        id, laporan_id, status_lama, status_baru, aktor_id, waktu, catatan                         |   Tabel Detail audit log riwayat status Laporan   |

Relasi utama

- **Relasi Induk–Detail murni:** `Laporan` (1) ke `LogStatus` (banyak) untuk riwayat perubahan status, serta `Laporan` (1) ke `PemakaianSukuCadang` (banyak) untuk rincian penggunaan material.
- **Relasi Many-to-Many:** `Laporan` (banyak) ke `Teknisi` (banyak) melalui tabel penghubung `Penugasan`, dilengkapi batasan unik pasangan `(laporan_id, teknisi_id)` agar satu teknisi tidak ditugaskan ganda pada laporan yang sama.
- **Relasi Master:** `User` (1) ke `Laporan` (banyak); `Kategori` (1) ke `Laporan` (banyak); `Lokasi` (1) ke `Laporan` (banyak); serta `SukuCadang` (1) ke `PemakaianSukuCadang` (banyak).

Deliverable database: ERD, file migrasi Prisma, dan seed data (user tiap peran, campuran laporan di berbagai status termasuk yang melewati SLA, beberapa teknisi dengan beban berbeda, dan suku cadang dengan stok bervariasi termasuk yang di bawah stok minimum).

## 5\. Aturan Bisnis di Backend

**Aturan 1: Pembatasan perpindahan status.** Backend menegakkan peta transisi status yang valid. Perpindahan di luar peta (misalnya dari `Dilaporkan` langsung ke `Selesai`) ditolak dengan status HTTP `409 Conflict`:

- `Dilaporkan`: `['Ditugaskan', 'Ditolak', 'Duplikat']`
- `Ditugaskan`: `['Ditugaskan', 'Dikerjakan']` (transisi ke `Ditugaskan` khusus untuk aksi penugasan ulang)
- `Dikerjakan`: `['Selesai']`

**Aturan 2: Pemeriksaan batas berdasarkan data tersimpan.**

- Teknisi tidak boleh memiliki lebih dari `batas_tugas_aktif` tugas yang berstatus aktif (`aktif = true` pada laporan berstatus `Ditugaskan` atau `Dikerjakan`).
- Jumlah pemakaian setiap suku cadang tidak boleh melebihi `stok` yang tersimpan di database.

**Aturan 3: Pencegahan tindakan ganda atau bertentangan.**

- **Deteksi dan penanganan duplikat konsisten:** Saat laporan baru dibuat (`POST /api/laporan`), jika sudah terdapat laporan aktif (`Dilaporkan`, `Ditugaskan`, atau `Dikerjakan`) pada `lokasi_id` dan `kategori_id` yang sama, laporan baru tetap disimpan dengan status `Dilaporkan` namun ditandai flag `potensi_duplikat = true` agar muncul peringatan di antarmuka Admin. Admin kemudian memverifikasi dan mengeksekusi aksi **Tandai Duplikat** (`POST /api/laporan/:id/duplikat`) untuk mengubah status menjadi `Duplikat`.
- **Idempotensi penyelesaian:** Menyelesaikan laporan yang sudah berstatus `Selesai` ditolak oleh validasi peta transisi (HTTP `409 Conflict`) sehingga stok tidak pernah berkurang dua kali.
- **Penugasan unik & penugasan ulang:** Satu teknisi tidak dapat ditugaskan dua kali pada laporan yang sama (`@@unique([laporan_id, teknisi_id])`). Jika dilakukan penugasan ulang untuk mengganti teknisi, record `Penugasan` teknisi lama diubah menjadi `aktif = false` agar kuota tugas aktifnya kembali tersedia.

  ## 6\. Transaksi Basis Data

Seluruh aksi yang mengubah lebih dari satu record dijalankan secara atomik di dalam `prisma.$transaction`.

**Transaksi utama: Selesaikan Laporan (`POST /api/laporan/:id/selesaikan`)**

1. Kunci dan periksa bahwa status laporan saat ini adalah `Dikerjakan` (jika tidak, lempar error untuk membatalkan transaksi).
2. Untuk setiap suku cadang yang dipakai, jalankan `updateMany` dengan filter `where: { id: suku_cadang_id, stok: { gte: jumlah } }` untuk mengurangi stok secara aman. Jika `result.count === 0` (stok tidak cukup atau terambil transaksi lain), lempar error kustom agar Prisma melakukan rollback otomatis dan mengembalikan HTTP `409 Conflict`.
3. Simpan rincian ke tabel `PemakaianSukuCadang`.
4. Ubah status laporan menjadi `Selesai` dan isi kolom `waktu_selesai = new Date()`.
5. Catat riwayat perubahan ke `LogStatus` beserta `aktor_id`.

Mekanisme `updateMany` dengan pengecekan `count === 0` menjamin konsistensi data (mencegah stok minus akibat race condition bila dua permintaan masuk bersamaan).

**Transaksi pendukung: Tugaskan / Tugaskan Ulang Teknisi (`POST /api/laporan/:id/tugaskan`)**

6. Periksa validitas transisi status (`Dilaporkan` atau `Ditugaskan`).
7. Jika mode ganti teknisi, nonaktifkan (`aktif = false`) record `Penugasan` sebelumnya.
8. Hitung jumlah tugas aktif teknisi tujuan; jika sudah mencapai `batas_tugas_aktif`, lempar error (HTTP `409 Conflict`).
9. Buat record baru di `Penugasan` (`aktif = true`), perbarui status laporan menjadi `Ditugaskan`, dan tulis `LogStatus`.

   ## 7\. Rancangan API (Express)

- `GET    /api/laporan?search=&status=&kategori=&prioritas=&gedung=&sort=&page=&limit=`
- `POST   /api/laporan`
- `GET    /api/laporan/:id`
- `PUT    /api/laporan/:id` (hanya status `Dilaporkan`)
- `DELETE /api/laporan/:id` (hanya status `Dilaporkan`)
- `POST   /api/laporan/:id/tugaskan`
- `POST   /api/laporan/:id/kerjakan`
- `POST   /api/laporan/:id/selesaikan`
- `POST   /api/laporan/:id/tolak`
- `POST   /api/laporan/:id/duplikat`
- `CRUD   /api/kategori, /api/lokasi, /api/teknisi, /api/suku-cadang`
- `GET    /api/users` (untuk dropdown switcher peran pengguna)
- `GET    /api/dashboard/ringkasan`

Endpoint daftar laporan mendukung:

- Pencarian kata kunci pada kolom `judul` dan `deskripsi`.
- Filter berdasarkan `status`, `kategori`, `prioritas`, dan `gedung`.
- Pengurutan (`sort`) berdasarkan terbaru, prioritas, atau tenggat SLA.
- Pagination menggunakan parameter `page` dan `limit` beserta metadata total halaman.

Seluruh pilihan dropdown di frontend (kategori, lokasi, teknisi, suku cadang, user) diambil langsung dari endpoint backend. Respons error validasi maupun pelanggaran aturan bisnis dikembalikan dalam format JSON standar (`{ message, errors }`) dengan kode status HTTP yang sesuai (`400`, `403`, `404`, `409`).

## 8\. Rancangan Frontend (React)

Dibangun menggunakan komponen modular, props, `useState`, `useEffect`, dan Fetch API, dengan React Router untuk navigasi serta Tailwind CSS untuk antarmuka responsif.

| Halaman            | Rute                                               | Isi                                                                                                                                                       |
| ------------------ | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daftar Laporan     | `/laporan`                                         | Tabel/kartu laporan dengan pencarian, filter, sorting, pagination, badge `Terlambat`, serta indikator `Potensi Duplikat`                                  |
| Detail Laporan     | `/laporan/:id`                                     | Informasi lengkap laporan, daftar teknisi bertugas, rincian suku cadang terpakai, linimasa `LogStatus`, serta tombol aksi dinamis sesuai peran dan status |
| Formulir Laporan   | `/laporan/baru`, `/laporan/:id/edit`               | Formulir input dengan dropdown dinamis dari API dan tampilan pesan validasi dari backend                                                                  |
| Form Selesaikan    | Modal/panel di `/laporan/:id`                      | Input dinamis pemilihan satu atau lebih suku cadang beserta jumlah pemakaian                                                                              |
| Kelola Master Data | `/kategori`, `/lokasi`, `/teknisi`, `/suku-cadang` | Antarmuka CRUD data master untuk Admin sarana                                                                                                             |
| Dashboard          | `/dashboard`                                       | Kartu ringkasan statistik, grafik/rekap per kategori & status, serta daftar peringatan stok minimum dan laporan terlambat                                 |

Setiap halaman menangani empat kondisi antarmuka secara eksplisit: status memuat (_loading state_), kondisi data kosong (_empty state_), pesan error jaringan/server, serta umpan balik validasi dari API.

## 9\. Dashboard Monitoring

Dashboard menampilkan metrik utama:

- Jumlah laporan per status (`Dilaporkan`, `Ditugaskan`, `Dikerjakan`, `Selesai`, `Ditolak`, `Duplikat`).
- Jumlah laporan per kategori fasilitas.
- Jumlah dan daftar laporan yang melewati tenggat SLA (`Terlambat`).
- Persentase laporan selesai tepat waktu dan rata-rata waktu penyelesaian (dihitung dari selisih `waktu_selesai - waktu_dibuat`).
- Daftar suku cadang dengan stok di bawah atau sama dengan `stok_minimum`.

Seluruh agregasi dihitung langsung di sisi database menggunakan `prisma.groupBy`, `prisma.count`, dan agregasi query terhadap keseluruhan dataset (bukan menghitung array halaman yang sedang aktif di frontend). Dashboard melakukan pembaruan otomatis menggunakan polling `setInterval` setiap 8 detik di dalam `useEffect`, lengkap dengan fungsi `clearInterval` pada _cleanup_ saat komponen dilepas (_unmount_).

## 10\. Skenario Pengujian

| No  |                   Skenario                    |                                                         Langkah                                                          |                                                      Hasil yang diharapkan                                                       |
| :-: | :-------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------: |
|  1  |        Positif: alur lengkap berhasil         |              Buat laporan AC rusak \-\> tugaskan teknisi \-\> mulai kerjakan \-\> selesaikan dengan 2 freon              |        Status menjadi `Selesai`, `waktu_selesai` terisi, stok freon berkurang 2, seluruh riwayat tercatat di `LogStatus`         |
|  2  |       Positif: penugasan ulang teknisi        |                       Pada laporan berstatus `Ditugaskan`, lakukan penugasan ulang ke teknisi lain                       | Status tetap `Ditugaskan`, penugasan lama nonaktif (beban teknisi lama berkurang), penugasan baru aktif, tercatat di `LogStatus` |
|  3  |     Negatif: stok tidak cukup (rollback)      |                   Selesaikan laporan dengan 2 jenis suku cadang, salah satunya melebihi stok tersimpan                   |     Ditolak dengan HTTP `409 Conflict`, status tetap `Dikerjakan`, stok kedua suku cadang tidak berubah, tidak ada log baru      |
|  4  |  Negatif: permintaan berulang (idempotensi)   |                          Kirim aksi `selesaikan` dua kali berturut-turut pada laporan yang sama                          |           Permintaan pertama sukses (`200`), permintaan kedua ditolak (`409 Conflict`), stok hanya berkurang satu kali           |
|  5  |     Negatif: transisi status tidak valid      |                       Panggil endpoint `selesaikan` pada laporan yang masih berstatus `Dilaporkan`                       |                                                Ditolak dengan HTTP `409 Conflict`                                                |
|  6  |         Negatif: beban teknisi penuh          |                      Tugaskan teknisi yang jumlah tugas aktifnya sudah mencapai `batas_tugas_aktif`                      |                          Ditolak dengan HTTP `409 Conflict` dan pesan jelas, tidak ada `Penugasan` baru                          |
|  7  | Positif/Negatif: deteksi & penandaan duplikat |         Buat laporan baru dengan lokasi dan kategori sama seperti laporan aktif \-\> Admin klik Tandai Duplikat          |      Laporan baru muncul dengan peringatan potensi duplikat \-\> setelah ditandai Admin, status berubah menjadi `Duplikat`       |
|  8  |             Dashboard sesuai data             | Filter status tertentu di halaman Daftar Laporan, lalu bandingkan total data seluruh halaman dengan angka pada Dashboard |                     Angka pada Dashboard identik dengan total hasil query seluruh data yang memenuhi filter                      |

Bukti seluruh skenario pengujian (tangkapan layar antarmuka dan respons JSON API) dilampirkan di dalam `README.md`.

## 11\. Pembagian Tugas Tim (4 Mahasiswa)

Pembagian kerja dirancang secara **vertikal (end-to-end per modul)** sehingga setiap anggota tim mengerjakan sekaligus memahami alur Frontend (React), Backend (Express), hingga Database (Prisma) untuk menghadapi evaluasi pemahaman kode individu:

| Anggota       | Modul Tanggung Jawab                          | Rincian Tugas (Backend & Frontend)                                                                                                                                                                                            | Fokus Pemahaman Kode Individu                                                                                                                  |
| ------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Anggota 1** | **Setup Proyek, Database & Master Data**      | Merancang `schema.prisma`, migrasi, dan seed data; membangun CRUD API & halaman React untuk `Kategori`, `Lokasi`, `Teknisi`, `SukuCadang`, serta komponen navbar _Role Switcher_ (`User`).                                    | Pemodelan relasi database (ERD), struktur skema Prisma, seeding, dan pengambilan dropdown dinamis dari API di React.                           |
| **Anggota 2** | **Pelaporan, Pencarian & Detail Laporan**     | Membangun endpoint `POST/GET/PUT/DELETE /api/laporan` (termasuk search, filter, sort, pagination, dan deteksi potensi duplikat); membuat halaman Daftar Laporan, Formulir Laporan, dan Detail Laporan (`/laporan/:id`).       | Implementasi query dinamis Prisma (`where`, `orderBy`, `skip/take`), validasi form, serta penanganan state loading, empty, dan error di React. |
| **Anggota 3** | **Alur Penugasan, State Machine & Audit Log** | Mengimplementasikan peta transisi status (HTTP `409`), transaksi `tugaskan` & `tugaskan ulang` (pengecekan kuota aktif teknisi), aksi `kerjakan`, `tolak`, `duplikat`, serta komponen linimasa `LogStatus` di halaman detail. | Validasi state machine di backend, transaksi penugasan di Prisma, serta rendering kondisional tombol aksi berdasarkan peran & status.          |
| **Anggota 4** | **Penyelesaian Tugas, Stok & Dashboard**      | Membangun transaksi atomik `selesaikan` (`updateMany` stok anti-race condition \+ rollback), kalkulasi SLA/terlambat, endpoint `/api/dashboard/ringkasan`, serta halaman Dashboard dengan polling otomatis.                   | Mekanisme `prisma.$transaction` dan rollback, pencegahan race condition/idempotensi, agregasi query database, dan cleanup `useEffect`.         |

### 11.1 Alur Kerja Paralel Tim (Workflow)

Untuk memaksimalkan kecepatan pengerjaan tanpa saling menunggu antaranggota, alur kerja dibagi menjadi tiga tahap dengan satu titik sinkronisasi di awal dan satu titik penggabungan di akhir:

**Tahap 0: Sinkronisasi Awal (Dikerjakan Bersama)**

10. **Inisialisasi Repo & Kerangka Folder:** Setup repositori `backend` (Express \+ Prisma) dan `frontend` (React \+ Vite \+ Tailwind \+ React Router).
11. **Finalisasi `schema.prisma`, Migrasi & Seed Lengkap:** Buat seluruh tabel sekaligus dan isi `seed.js` dengan data lengkap (user tiap peran, kategori, lokasi, teknisi, suku cadang, serta contoh laporan di seluruh status: `Dilaporkan`, `Ditugaskan`, `Dikerjakan`, `Selesai`, `Ditolak`).
12. **Kontrak API & Middleware Peran:** Sepakati format error JSON standar (`{ message, errors }`) dan pasang middleware `X-User-Id` & `X-Role` di Express serta Context pengguna aktif di React.

**Tahap 1: Pengerjaan Paralel Penuh (4 Jalur Independen)**

Setelah database ter-migrasi dan ter-seed, keempat anggota berjalan secara paralel pada cabang Git (_branch_) masing-masing dari backend ke frontend:

- **Jalur Anggota 1 (Master Data & Simulasi Peran):**
  1. _Backend:_ Endpoint `GET /api/users` serta CRUD `/api/kategori`, `/api/lokasi`, `/api/teknisi`, dan `/api/suku-cadang`.
  2. _Frontend:_ Komponen **Role Switcher** di Navbar (dropdown ganti Pelapor/Admin/Teknisi) dan halaman CRUD data master (`/kategori`, `/lokasi`, `/teknisi`, `/suku-cadang`).
- **Jalur Anggota 2 (Pelaporan, Pencarian & Kerangka Detail):**  
  3. _Backend:_ Endpoint `POST /api/laporan` (kalkulasi `tenggat` SLA & deteksi `potensi_duplikat`), `GET /api/laporan` (search, filter, sort, pagination), serta `GET/PUT/DELETE /api/laporan/:id`.  
  4. _Frontend:_ Halaman **Daftar Laporan** (`/laporan`), **Form Laporan** (`/laporan/baru` & `/edit`), serta kerangka halaman **Detail Laporan** (`/laporan/:id`) dengan slot untuk komponen aksi dan linimasa.
- **Jalur Anggota 3 (State Machine, Penugasan & Audit Log):**  
  5. _Backend:_ Helper validasi peta transisi status (`409 Conflict`), transaksi `POST /api/laporan/:id/tugaskan` (tugaskan baru & tugaskan ulang \+ cek kuota aktif teknisi), serta endpoint `kerjakan`, `tolak`, dan `duplikat` yang mencatat `LogStatus`.  
  6. _Frontend:_ Komponen mandiri `ActionPanel.jsx` (tombol aksi sesuai peran & status \+ modal pilih teknisi) dan `StatusTimeline.jsx` (linimasa `LogStatus`), diuji langsung menggunakan `laporanId` dari data seed.
- **Jalur Anggota 4 (Transaksi Stok & Dashboard Monitoring):**  
  7. _Backend:_ Transaksi atomik `POST /api/laporan/:id/selesaikan` (`updateMany` stok bersyarat \+ rollback otomatis) dan endpoint `GET /api/dashboard/ringkasan` (agregasi `groupBy` status/kategori, terlambat, rata-rata waktu selesai, peringatan stok minimum).  
  8. _Frontend:_ Komponen mandiri `CompleteReportModal.jsx` (form dinamis input suku cadang & jumlah) dan halaman **Dashboard** (`/dashboard`) dengan polling otomatis `setInterval` serta cleanup `useEffect`.

**Tahap 2: Integrasi Akhir & Pengujian (Dikerjakan Bersama)**

13. **Penggabungan Komponen:** Memasang `ActionPanel.jsx`, `StatusTimeline.jsx` (Anggota 3), dan `CompleteReportModal.jsx` (Anggota 4\) ke dalam halaman Detail Laporan `/laporan/:id` milik Anggota 2\.
14. **Eksekusi Skenario Uji & Dokumentasi:** Menjalankan 8 skenario pengujian end-to-end, mendokumentasikan tangkapan layar antarmuka dan respons JSON API ke `README.md`, serta melakukan _code walkthrough_ singkat antaranggota sebelum demo.

    ## 12\. Ruang Lingkup

**Dikerjakan:** Seluruh fitur inti dan aturan bisnis pada bagian 3 sampai 10\.

**Sengaja tidak dikerjakan** agar waktu pengerjaan terfokus pada ketepatan proses bisnis, integritas transaksi database, dan kualitas pengujian: upload foto (cukup menggunakan deskripsi teks detail), notifikasi email atau WhatsApp, peta kampus interaktif, autentikasi OAuth/JWT kompleks, serta sistem pembayaran.

**Pengembangan lanjutan (jika waktu tersisa):** Rekomendasi urutan teknisi di dropdown berdasarkan kecocokan keahlian dan beban tugas teringan, ekspor CSV untuk daftar laporan terfilter, serta fitur rating kepuasan dari pelapor setelah laporan berstatus `Selesai`.

-

