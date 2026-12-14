import { useEffect, useState } from 'react';
import { apiFetch, getCached } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Mengambil opsi dropdown Kategori dan Lokasi dari endpoint master data (Anggota 1).
 * Sesuai AGENTS.md, dropdown tidak boleh di-hardcode.
 */
export function useMasterOptions() {
  const { activeUser } = useAuth();
  const [kategori, setKategori] = useState(() => getCached('/api/kategori') || []);
  const [lokasi, setLokasi] = useState(() => getCached('/api/lokasi') || []);
  const [loading, setLoading] = useState(
    () => !(getCached('/api/kategori') && getCached('/api/lokasi'))
  );
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!activeUser) return;

    async function loadOptions() {
      const cachedKat = getCached('/api/kategori');
      const cachedLok = getCached('/api/lokasi');
      if (cachedKat && cachedLok) {
        setKategori(cachedKat);
        setLokasi(cachedLok);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        setError(null);
        const [kategoriData, lokasiData] = await Promise.all([
          apiFetch('/api/kategori'),
          apiFetch('/api/lokasi'),
        ]);
        setKategori(kategoriData);
        setLokasi(lokasiData);
      } catch (err) {
        if (!(cachedKat && cachedLok)) {
          setError(err.message || 'Gagal memuat data master');
        }
      } finally {
        setLoading(false);
      }
    }

    loadOptions();
  }, [activeUser?.id]);

  const gedungList = [...new Set(lokasi.map((l) => l.gedung))].sort();

  return { kategori, lokasi, gedungList, loading, error };
}
