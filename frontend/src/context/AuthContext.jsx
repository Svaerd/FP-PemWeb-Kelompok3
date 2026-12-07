import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredUser, setStoredUser } from '../lib/api.js';

const AuthContext = createContext(null);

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
