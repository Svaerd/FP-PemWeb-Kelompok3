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
    if (!activeUser) return undefined;
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const [kategoriData, lokasiData] = await Promise.all([
          apiFetch('/api/kategori'),
          apiFetch('/api/lokasi'),
        ]);
        if (cancelled) return;
        setKategori(kategoriData);
        setLokasi(lokasiData);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Gagal memuat data master');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [activeUser?.id]);

  const gedungList = [...new Set(lokasi.map((l) => l.gedung))].sort();

  return { kategori, lokasi, gedungList, loading, error };
}
