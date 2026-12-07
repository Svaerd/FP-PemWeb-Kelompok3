/**
 * Skrip verifikasi otomatis untuk 8 skenario pengujian Campus Facility Care.
 * Jalankan: BASE_URL=http://localhost:5000 npm run verify
 */
import assert from 'node:assert/strict';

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

  // TODO Tahap 2: lengkapi assertion untuk 8 skenario E2E:
  // 1. Positif: alur lengkap (Dilaporkan -> Ditugaskan -> Dikerjakan -> Selesai + stok berkurang)
  // 2. Positif: penugasan ulang teknisi (penugasan lama aktif=false, baru aktif=true)
  // 3. Negatif: stok tidak cukup -> 409 Conflict + rollback total
  // 4. Negatif: idempotensi selesaikan 2x -> request kedua 409 Conflict
  // 5. Negatif: transisi status tidak valid (Dilaporkan -> Selesai) -> 409 Conflict
  // 6. Negatif: beban teknisi penuh (>= batas_tugas_aktif) -> 409 Conflict
  // 7. Positif/Negatif: deteksi potensi_duplikat & tandai Duplikat
  // 8. Konsistensi Dashboard (/api/dashboard/ringkasan vs total query /api/laporan)
  console.log('Catatan: 8 skenario E2E siap diaktifkan setelah endpoint Tahap 1 selesai.');
}

main().catch((err) => {
  console.error('Verifikasi gagal:', err);
  process.exit(1);
});
