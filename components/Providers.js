'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CheckCircle2, AlertTriangle, X, Info } from 'lucide-react';
import { api, setCsrf, setAuthErrorHandler } from '@/lib/api';

/* ---------------- Auth ---------------- */
const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, unread: 0 });
  const router = useRouter();

  const refresh = useCallback(async () => {
    const me = await api('/auth/me');
    setCsrf(me.csrfToken);
    setState({ loading: false, user: me.user, unread: me.unread });
    return me.user;
  }, []);

  useEffect(() => {
    refresh().catch(() => setState({ loading: false, user: null, unread: 0 }));
    setAuthErrorHandler((err) => {
      if (err.code === 'MUST_CHANGE_PASSWORD') router.replace('/change-password');
      else { setState((s) => ({ ...s, user: null })); router.replace('/login'); }
    });
  }, [refresh, router]);

  const login = async (email, password) => {
    const res = await api('/auth/login', { method: 'POST', body: { email, password } });
    setCsrf(res.csrfToken);
    await refresh();
    return res;
  };
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setState({ loading: false, user: null, unread: 0 });
    await refresh().catch(() => {});
    router.replace('/login');
  };

  return <AuthContext.Provider value={{ ...state, refresh, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Load JSON from the API. `path` null = don't load.
export function useData(path) {
  const [result, setResult] = useState({ data: null, error: null, loading: true });
  const load = useCallback(async () => {
    if (!path) return;
    try {
      const data = await api(path);
      setResult({ data, error: null, loading: false });
    } catch (e) {
      setResult((r) => ({ data: r.data, error: e.message, loading: false }));
    }
  }, [path]);
  useEffect(() => { setResult((r) => ({ ...r, loading: true })); load(); }, [load]);
  return { ...result, reload: load };
}

/* ---------------- Toasts ---------------- */
const ToastContext = createContext(null);
const ICON = { success: CheckCircle2, error: AlertTriangle, info: Info };
const TONE = {
  success: 'border-emerald-200 bg-white text-emerald-700',
  error: 'border-rose-200 bg-white text-rose-700',
  info: 'border-sky-200 bg-white text-sky-700',
};

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const id = useRef(0);
  const dismiss = (tid) => setToasts((t) => t.filter((x) => x.id !== tid));
  const toast = useCallback((type, message, title) => {
    const tid = ++id.current;
    setToasts((t) => [...t.slice(-3), { id: tid, type, message, title }]);
    setTimeout(() => dismiss(tid), type === 'error' ? 7000 : 4500);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-full max-w-sm flex-col gap-2" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICON[t.type];
          return (
            <div key={t.id} className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg shadow-stone-900/5 ${TONE[t.type]}`}>
              <Icon className="mt-0.5 size-5 shrink-0" />
              <div className="flex-1 text-sm">
                {t.title && <p className="font-semibold text-stone-900">{t.title}</p>}
                <p className="text-stone-600">{t.message}</p>
              </div>
              <button onClick={() => dismiss(t.id)} className="text-stone-400 hover:text-stone-600" aria-label="Dismiss"><X className="size-4" /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);

/* ---------------- Confirm dialog ---------------- */
const ConfirmContext = createContext(null);

function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve })), []);
  const close = (v) => { dialog.resolve(v); setDialog(null); };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-sm" onClick={() => close(false)}>
          <div role="alertdialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold">{dialog.title}</h3>
            {dialog.message && <p className="mt-2 text-sm text-stone-600">{dialog.message}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button className="rounded-lg px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100" onClick={() => close(false)}>Cancel</button>
              <button autoFocus onClick={() => close(true)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${dialog.danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-600 hover:bg-brand-700'}`}>
                {dialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmContext);

// Run an API action with toast feedback. Returns the result or null on error.
export function useAction() {
  const toast = useToast();
  const confirm = useConfirm();
  return useCallback(async (fn, { confirm: c, success } = {}) => {
    if (c && !(await confirm(c))) return null;
    try {
      const r = await fn();
      const msg = success || (r && r.message);
      if (msg) toast('success', msg);
      return r || {};
    } catch (e) {
      toast('error', e.message);
      return null;
    }
  }, [toast, confirm]);
}

export default function Providers({ children }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AuthProvider>{children}</AuthProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}

export function usePageTitle(title) {
  const pathname = usePathname();
  useEffect(() => { if (title) document.title = `${title} · Rental Passport Rwanda`; }, [title, pathname]);
}
