import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Mengambil opsi dropdown Kategori dan Lokasi dari endpoint master data (Anggota 1).
 * Sesuai AGENTS.md, dropdown tidak boleh di-hardcode.
 */
export function useMasterOptions() {
  const { activeUser } = useAuth();
  const [kategori, setKategori] = useState([]);
  const [lokasi, setLokasi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!activeUser) return;

    async function loadOptions() {
      try {
        setLoading(true);
        setError(null);
        // Dua request dijalankan bersamaan, lalu ditunggu keduanya selesai.
        const [kategoriData, lokasiData] = await Promise.all([
          apiFetch('/api/kategori'),
          apiFetch('/api/lokasi'),
        ]);
        setKategori(kategoriData);
        setLokasi(lokasiData);
      } catch (err) {
        setError(err.message || 'Gagal memuat data master');
      } finally {
        setLoading(false);
      }
    }

    loadOptions();
  }, [activeUser?.id]);

  // Daftar nama gedung tanpa duplikat (Set hanya menyimpan nilai unik), diurutkan A-Z.
  const gedungList = [...new Set(lokasi.map((l) => l.gedung))].sort();

  return { kategori, lokasi, gedungList, loading, error };
}
