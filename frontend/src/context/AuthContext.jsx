import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { session } from '../services/session.js';
import { authApi } from '../services/endpoints.js';

const AuthContext = createContext(null);

/**
 * status: 'checking' (يتحقق من التوكن المحفوظ) | 'signed-in' | 'signed-out'
 * expiredCode: سبب آخر خروج إجباري (لعرض رسالة في شاشة الدخول)
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (session.getToken() ? 'checking' : 'signed-out'));
  const [expiredCode, setExpiredCode] = useState(null);

  useEffect(() => {
    if (status !== 'checking') return;
    let cancelled = false;
    authApi
      .me()
      .then(me => {
        if (cancelled) return;
        setUser(me);
        setStatus('signed-in');
      })
      .catch(() => {
        if (cancelled) return;
        // 401 مسح التوكن عبر interceptor؛ خطأ شبكة: نبقيه ونعرض الدخول
        setUser(null);
        setStatus('signed-out');
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  useEffect(
    () =>
      session.onExpire(code => {
        setUser(null);
        setStatus('signed-out');
        setExpiredCode(code ?? null);
      }),
    []
  );

  const login = useCallback(async (username, password, remember) => {
    const { token, user: me } = await authApi.login({ username, password });
    session.setToken(token, remember);
    setExpiredCode(null);
    setUser(me);
    setStatus('signed-in');
    return me;
  }, []);

  const logout = useCallback(() => {
    session.clear();
    setExpiredCode(null);
    setUser(null);
    setStatus('signed-out');
  }, []);

  const changePassword = useCallback(async body => {
    const { token } = await authApi.changePassword(body);
    session.replaceToken(token);
  }, []);

  const value = useMemo(
    () => ({ user, status, expiredCode, isAdmin: user?.role === 'admin', login, logout, changePassword, setUser }),
    [user, status, expiredCode, login, logout, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
