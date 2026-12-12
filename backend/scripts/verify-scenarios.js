/**
 * Skrip verifikasi otomatis untuk 8 skenario pengujian Campus Facility Care.
 * Membuat data uji terisolasi dan membersihkannya kembali di blok finally.
 * Jalankan: BASE_URL=http://localhost:5000 npm run verify
 */
import 'dotenv/config';
import assert from 'node:assert/strict';
import prisma from '../src/lib/prisma.js';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

async function request(path, { method = 'GET', user, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (user) {
    headers['X-User-Id'] = String(user.id);
    headers['X-Role'] = user.role;
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function main() {
  console.log(`Memverifikasi API di ${BASE_URL}...`);

  const health = await request('/api/health');
  assert.equal(health.status, 200, 'Health check harus 200');
  assert.equal(health.data.status, 'ok');
  console.log('✓ Health check & koneksi DB OK');

  const usersRes = await request('/api/users');
  assert.equal(usersRes.status, 200, 'GET /api/users harus 200');
  assert.ok(Array.isArray(usersRes.data) && usersRes.data.length > 0, 'Seed users harus ada');
  console.log(`✓ Users tersedia (${usersRes.data.length} akun)`);

  const tag = `verify_${Date.now()}`;
  const createdIds = {
    laporan: [],
    sukuCadang: [],
    teknisi: [],
    users: [],
    kategori: [],
    lokasi: [],
  };

  try {
    // Siapkan fixture terisolasi
    const [pelapor, admin, techUser1, techUser2, kategori, lokasi, partA, partB] =
      await Promise.all([
        prisma.user.create({
          data: { nama: `Pelapor ${tag}`, email: `pelapor.${tag}@test.local`, role: 'PELAPOR' },
        }),
        prisma.user.create({
          data: { nama: `Admin ${tag}`, email: `admin.${tag}@test.local`, role: 'ADMIN' },
        }),
        prisma.user.create({
          data: { nama: `Teknisi1 ${tag}`, email: `tech1.${tag}@test.local`, role: 'TEKNISI' },
        }),
        prisma.user.create({
          data: { nama: `Teknisi2 ${tag}`, email: `tech2.${tag}@test.local`, role: 'TEKNISI' },
        }),
        prisma.kategori.create({ data: { nama: `Kategori ${tag}` } }),
        prisma.lokasi.create({ data: { gedung: `Gedung ${tag}`, lantai: '1', ruang: 'R-101' } }),
        prisma.sukuCadang.create({
          data: { nama: `PartA ${tag}`, stok: 10, stok_minimum: 2 },
        }),
        prisma.sukuCadang.create({
          data: { nama: `PartB ${tag}`, stok: 1, stok_minimum: 2 },
        }),
      ]);

    createdIds.users.push(pelapor.id, admin.id, techUser1.id, techUser2.id);
    createdIds.kategori.push(kategori.id);
    createdIds.lokasi.push(lokasi.id);
    createdIds.sukuCadang.push(partA.id, partB.id);

    const [tech1, tech2] = await Promise.all([
      prisma.teknisi.create({
        data: { user_id: techUser1.id, nama: techUser1.nama, keahlian: 'AC', batas_tugas_aktif: 1 },
      }),
      prisma.teknisi.create({
        data: { user_id: techUser2.id, nama: techUser2.nama, keahlian: 'Listrik', batas_tugas_aktif: 2 },
      }),
    ]);
    createdIds.teknisi.push(tech1.id, tech2.id);

    const buatLaporan = async (judul, prioritas = 'Sedang') => {
      const res = await request('/api/laporan', {
        method: 'POST',
        user: pelapor,
        body: {
          judul,
          deskripsi: `Deskripsi uji ${judul}`,
          prioritas,
          kategori_id: kategori.id,
          lokasi_id: lokasi.id,
        },
      });
      assert.equal(res.status, 201, `Buat laporan gagal: ${JSON.stringify(res.data)}`);
      createdIds.laporan.push(res.data.id);
      return res.data;
    };

    // -----------------------------------------------------------------------
    // Skenario 1: Positif — alur lengkap (Dilaporkan -> Ditugaskan -> Dikerjakan -> Selesai)
    // -----------------------------------------------------------------------
    const l1 = await buatLaporan(`S1 AC rusak ${tag}`, 'Tinggi');
    assert.equal(l1.status, 'Dilaporkan');

    const t1 = await request(`/api/laporan/${l1.id}/tugaskan`, {
      method: 'POST',
      user: admin,
      body: { teknisi_id: tech1.id },
    });
    assert.equal(t1.status, 200);

    const k1 = await request(`/api/laporan/${l1.id}/kerjakan`, {
      method: 'POST',
      user: techUser1,
    });
    assert.equal(k1.status, 200);

    const s1 = await request(`/api/laporan/${l1.id}/selesaikan`, {
      method: 'POST',
      user: techUser1,
      body: { suku_cadang: [{ suku_cadang_id: partA.id, jumlah: 2 }], catatan: 'Selesai S1' },
    });
    assert.equal(s1.status, 200);
    assert.equal(s1.data.status, 'Selesai');
    assert.ok(s1.data.waktu_selesai, 'waktu_selesai harus terisi');
    assert.equal(s1.data.log_status.length, 4, 'Harus ada 4 entri LogStatus');
    assert.equal(s1.data.log_status.at(-1).status_baru, 'Selesai');

    const partAAfterS1 = await prisma.sukuCadang.findUnique({ where: { id: partA.id } });
    assert.equal(partAAfterS1.stok, 8, 'Stok PartA harus berkurang 2 (10 -> 8)');
    console.log('✓ Skenario 1: Alur lengkap + pengurangan stok + LogStatus OK');

    // -----------------------------------------------------------------------
    // Skenario 2: Positif — penugasan ulang teknisi (termasuk assign balik tanpa P2002)
    // -----------------------------------------------------------------------
    const l2 = await buatLaporan(`S2 Reassign ${tag}`);
    assert.equal(
      (await request(`/api/laporan/${l2.id}/tugaskan`, {
        method: 'POST',
        user: admin,
        body: { teknisi_id: tech1.id },
      })).status,
      200
    );
    assert.equal(
      (await request(`/api/laporan/${l2.id}/tugaskan`, {
        method: 'POST',
        user: admin,
        body: { teknisi_id: tech2.id },
      })).status,
      200
    );

    const detailS2Mid = (await request(`/api/laporan/${l2.id}`, { user: admin })).data;
    const pTech1Mid = detailS2Mid.penugasan.find((p) => p.teknisi_id === tech1.id);
    const pTech2Mid = detailS2Mid.penugasan.find((p) => p.teknisi_id === tech2.id);
    assert.equal(pTech1Mid.aktif, false, 'Penugasan lama tech1 harus nonaktif');
    assert.equal(pTech2Mid.aktif, true, 'Penugasan baru tech2 harus aktif');

    // Tugaskan ulang kembali ke tech1 (memastikan upsert tidak kena P2002)
    const reassignBack = await request(`/api/laporan/${l2.id}/tugaskan`, {
      method: 'POST',
      user: admin,
      body: { teknisi_id: tech1.id },
    });
    assert.equal(reassignBack.status, 200);
    const detailS2End = (await request(`/api/laporan/${l2.id}`, { user: admin })).data;
    assert.equal(detailS2End.penugasan.find((p) => p.teknisi_id === tech1.id).aktif, true);
    assert.equal(detailS2End.penugasan.find((p) => p.teknisi_id === tech2.id).aktif, false);
    console.log('✓ Skenario 2: Penugasan ulang + upsert kembali ke teknisi lama OK');

    // -----------------------------------------------------------------------
    // Skenario 6: Negatif — beban teknisi penuh (tech1 batas_tugas_aktif=1, sedang pegang l2)
    // -----------------------------------------------------------------------
    const l6 = await buatLaporan(`S6 Kuota Penuh ${tag}`);
    const s6 = await request(`/api/laporan/${l6.id}/tugaskan`, {
      method: 'POST',
      user: admin,
      body: { teknisi_id: tech1.id },
    });
    assert.equal(s6.status, 409, 'Teknisi penuh harus ditolak 409');
    const penugasanL6 = await prisma.penugasan.count({ where: { laporan_id: l6.id } });
    assert.equal(penugasanL6, 0, 'Tidak boleh ada Penugasan baru saat kuota penuh');
    console.log('✓ Skenario 6: Penolakan beban teknisi penuh (409) OK');

    // -----------------------------------------------------------------------
    // Skenario 5: Negatif — transisi status tidak valid (Dilaporkan -> Selesai)
    // -----------------------------------------------------------------------
    // l6 masih Dilaporkan; perlu techUser2 coba selesaikan (atau setelah ditugaskan/tolak)
    // Di sini techUser1 coba selesaikan l6 yang statusnya Dilaporkan -> harus 409
    const s5 = await request(`/api/laporan/${l6.id}/selesaikan`, {
      method: 'POST',
      user: techUser1,
      body: { suku_cadang: [] },
    });
    assert.equal(s5.status, 409, 'Selesaikan laporan Dilaporkan harus ditolak 409');
    console.log('✓ Skenario 5: Transisi status tidak valid (409) OK');

    // -----------------------------------------------------------------------
    // Skenario 3: Negatif — stok tidak cukup -> 409 + rollback penuh
    // -----------------------------------------------------------------------
    // Mulai kerjakan l2 oleh tech1
    assert.equal(
      (await request(`/api/laporan/${l2.id}/kerjakan`, { method: 'POST', user: techUser1 })).status,
      200
    );
    const logsBeforeS3 = await prisma.logStatus.count({ where: { laporan_id: l2.id } });

    const s3 = await request(`/api/laporan/${l2.id}/selesaikan`, {
      method: 'POST',
      user: techUser1,
      body: {
        suku_cadang: [
          { suku_cadang_id: partA.id, jumlah: 1 },
          { suku_cadang_id: partB.id, jumlah: 5 }, // PartB hanya stok 1
        ],
      },
    });
    assert.equal(s3.status, 409, 'Stok tidak cukup harus 409');

    const [l2AfterS3, partAAfterS3, partBAfterS3, logsAfterS3] = await Promise.all([
      prisma.laporan.findUnique({ where: { id: l2.id } }),
      prisma.sukuCadang.findUnique({ where: { id: partA.id } }),
      prisma.sukuCadang.findUnique({ where: { id: partB.id } }),
      prisma.logStatus.count({ where: { laporan_id: l2.id } }),
    ]);
    assert.equal(l2AfterS3.status, 'Dikerjakan', 'Status harus tetap Dikerjakan');
    assert.equal(partAAfterS3.stok, 8, 'Stok PartA tidak boleh berubah (rollback)');
    assert.equal(partBAfterS3.stok, 1, 'Stok PartB tidak boleh berubah');
    assert.equal(logsAfterS3, logsBeforeS3, 'Tidak boleh ada LogStatus baru');
    console.log('✓ Skenario 3: Stok tidak cukup (409 + rollback penuh) OK');

    // -----------------------------------------------------------------------
    // Skenario 4: Negatif — idempotensi (berulang & paralel Promise.all)
    // -----------------------------------------------------------------------
    // 4a. Berurutan pada l1 (yang sudah Selesai)
    const s4Seq = await request(`/api/laporan/${l1.id}/selesaikan`, {
      method: 'POST',
      user: techUser1,
      body: { suku_cadang: [{ suku_cadang_id: partA.id, jumlah: 1 }] },
    });
    assert.equal(s4Seq.status, 409, 'Selesaikan ulang berurutan harus 409');
    assert.equal((await prisma.sukuCadang.findUnique({ where: { id: partA.id } })).stok, 8);

    // 4b. Paralel pada l2 (status Dikerjakan) dengan 2 request bersamaan
    const [pRes1, pRes2] = await Promise.all([
      request(`/api/laporan/${l2.id}/selesaikan`, {
        method: 'POST',
        user: techUser1,
        body: { suku_cadang: [{ suku_cadang_id: partA.id, jumlah: 2 }] },
      }),
      request(`/api/laporan/${l2.id}/selesaikan`, {
        method: 'POST',
        user: techUser1,
        body: { suku_cadang: [{ suku_cadang_id: partA.id, jumlah: 2 }] },
      }),
    ]);
    const statuses = [pRes1.status, pRes2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 409], `Paralel selesaikan harus [200, 409], dapat ${statuses}`);
    assert.equal(
      (await prisma.sukuCadang.findUnique({ where: { id: partA.id } })).stok,
      6,
      'Stok PartA hanya boleh berkurang 1 kali (8 -> 6)'
    );
    console.log('✓ Skenario 4: Idempotensi berurutan & paralel Promise.all OK');

    // -----------------------------------------------------------------------
    // Skenario 7: Deteksi & penandaan duplikat
    // -----------------------------------------------------------------------
    // l6 masih aktif (Dilaporkan) di lokasi & kategori yang sama -> l7 harus terdeteksi duplikat
    const l7 = await buatLaporan(`S7 Duplikat ${tag}`);
    assert.equal(l7.potensi_duplikat, true, 'potensi_duplikat harus true');

    const dupRes = await request(`/api/laporan/${l7.id}/duplikat`, {
      method: 'POST',
      user: admin,
      body: { catatan: `Duplikat dari #${l6.id}` },
    });
    assert.equal(dupRes.status, 200);
    assert.equal(dupRes.data.data.status, 'Duplikat');
    console.log('✓ Skenario 7: Deteksi potensi_duplikat & tandai Duplikat OK');

    // -----------------------------------------------------------------------
    // Skenario 8: Konsistensi Dashboard dengan total query /api/laporan
    // -----------------------------------------------------------------------
    const [dashRes, allListRes] = await Promise.all([
      request('/api/dashboard/ringkasan', { user: admin }),
      request('/api/laporan?limit=1', { user: admin }),
    ]);
    assert.equal(dashRes.status, 200);
    assert.equal(allListRes.status, 200);
    assert.equal(
      dashRes.data.total_laporan,
      allListRes.data.meta.total,
      'total_laporan Dashboard harus identik dengan meta.total /api/laporan'
    );

    for (const row of dashRes.data.per_status) {
      const listByStatus = await request(`/api/laporan?status=${row.status}&limit=1`, { user: admin });
      assert.equal(listByStatus.status, 200);
      assert.equal(
        row.jumlah,
        listByStatus.data.meta.total,
        `Jumlah status ${row.status} di Dashboard harus cocok dengan /api/laporan`
      );
    }
    console.log('✓ Skenario 8: Konsistensi Dashboard vs /api/laporan OK');

    console.log('\nSEMUA 8 SKENARIO VERIFIKASI LULUS!');
  } finally {
    // Hapus data uji berurutan sesuai FK constraint
    if (createdIds.laporan.length > 0) {
      await prisma.laporan.deleteMany({ where: { id: { in: createdIds.laporan } } });
    }
    if (createdIds.sukuCadang.length > 0) {
      await prisma.sukuCadang.deleteMany({ where: { id: { in: createdIds.sukuCadang } } });
    }
    if (createdIds.teknisi.length > 0) {
      await prisma.teknisi.deleteMany({ where: { id: { in: createdIds.teknisi } } });
    }
    if (createdIds.kategori.length > 0) {
      await prisma.kategori.deleteMany({ where: { id: { in: createdIds.kategori } } });
    }
    if (createdIds.lokasi.length > 0) {
      await prisma.lokasi.deleteMany({ where: { id: { in: createdIds.lokasi } } });
    }
    if (createdIds.users.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdIds.users } } });
    }
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Verifikasi gagal:', err);
  process.exit(1);
});
