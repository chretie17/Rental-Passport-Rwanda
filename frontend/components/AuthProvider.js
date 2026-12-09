'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api, setCsrf, ApiError } from '@/lib/api';

const AuthContext = createContext(null);
const PUBLIC = ['/login', '/register'];

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, unread: 0 });
  const router = useRouter();
  const pathname = usePathname();

  const refresh = useCallback(async () => {
    const me = await api('/auth/me');
    setCsrf(me.csrfToken);
    setState({ loading: false, user: me.user, unread: me.unread });
    return me.user;
  }, []);

  useEffect(() => { refresh().catch(() => setState({ loading: false, user: null, unread: 0 })); }, [refresh, pathname]);

  useEffect(() => {
    if (!state.loading && !state.user && !PUBLIC.includes(pathname)) router.replace('/login');
  }, [state, pathname, router]);

  const login = async (email, password) => {
    const res = await api('/auth/login', { method: 'POST', body: { email, password } });
    setCsrf(res.csrfToken);
    await refresh();
  };
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setState({ loading: false, user: null, unread: 0 });
    router.replace('/login');
  };

  return <AuthContext.Provider value={{ ...state, refresh, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Load data from the API; redirects to sign-in on 401.
export function useData(path) {
  const [result, setResult] = useState({ data: null, error: null, loading: true });
  const router = useRouter();
  const load = useCallback(async () => {
    if (!path) return;
    try {
      const data = await api(path);
      setResult({ data, error: null, loading: false });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) router.replace('/login');
      setResult({ data: null, error: e.message, loading: false });
    }
  }, [path, router]);
  useEffect(() => { load(); }, [load]);
  return { ...result, reload: load };
}
