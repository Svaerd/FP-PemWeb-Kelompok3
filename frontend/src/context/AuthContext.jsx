import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getCached, getStoredUser, setStoredUser } from '../lib/api.js';

const AuthContext = createContext(null);

const PREFETCH_PATHS = [
  '/api/dashboard/ringkasan',
  '/api/laporan?',
  '/api/kategori',
  '/api/lokasi',
  '/api/teknisi',
  '/api/suku-cadang',
];

export function AuthProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [activeUser, setActiveUserState] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadUsers() {
      try {
        setLoading(true);
        const data = await apiFetch('/api/users');
        if (cancelled) return;
        setUsers(data);

        const stored = getStoredUser();
        const matched = stored && data.find((u) => u.id === stored.id);
        const initial = matched || data[0] || null;
        setActiveUserState(initial);
        setStoredUser(initial);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadUsers();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeUser?.id) return;
    const timer = setTimeout(() => {
      const pending = PREFETCH_PATHS.filter((path) => !getCached(path));
      if (pending.length === 0) return;
      Promise.allSettled(pending.map((path) => apiFetch(path)));
    }, 300);
    return () => clearTimeout(timer);
  }, [activeUser?.id]);

  function setActiveUser(user) {
    setActiveUserState(user);
    setStoredUser(user);
  }

  return (
    <AuthContext.Provider value={{ users, activeUser, setActiveUser, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
