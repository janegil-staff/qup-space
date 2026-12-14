// apps/mobile/src/lib/auth.js
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearSession,
  get,
  hasStoredSession,
  onSessionEnd,
  post,
  refreshSession,
  saveSession,
} from './api';
import { unregisterPush } from './push';
import { closeSocket } from './socket';
import { getItem } from './storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const [state, setState] = useState({ status: 'loading', user: null });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!(await hasStoredSession())) throw new Error('none');
        const data = await refreshSession();
        if (alive) setState({ status: 'authenticated', user: data.user });
      } catch {
        if (alive) setState({ status: 'anonymous', user: null });
      }
    })();
    const off = onSessionEnd(() => {
      closeSocket();
      qc.clear();
      setState({ status: 'anonymous', user: null });
    });
    return () => {
      alive = false;
      off();
    };
  }, [qc]);

  const start = useCallback(async (data) => {
    await saveSession(data);
    setState({ status: 'authenticated', user: data.user });
    return data.user;
  }, []);

  const login = useCallback(
    (email, password) => post('/auth/login', { email, password }).then(start),
    [start],
  );
  const register = useCallback(
    (name, email, password) => post('/auth/register', { name, email, password }).then(start),
    [start],
  );
  /** Log in as the shared demo user (only when the API has DEMO_ENABLED on). */
  const loginDemo = useCallback(() => post('/auth/demo').then(start), [start]);

  const logout = useCallback(async () => {
    await unregisterPush();
    try {
      await post('/auth/logout', { refreshToken: (await getItem('qs.refreshToken')) ?? undefined });
    } catch {
      // Logging out locally is what matters.
    }
    closeSocket();
    await clearSession();
    qc.clear();
    setState({ status: 'anonymous', user: null });
  }, [qc]);

  /** Ends every session, this phone included. */
  const logoutEverywhere = useCallback(async () => {
    await post('/auth/logout-all');
    closeSocket();
    await clearSession();
    qc.clear();
    setState({ status: 'anonymous', user: null });
  }, [qc]);

  /** After the account is deleted: the server already removed devices and sessions. */
  const forget = useCallback(async () => {
    closeSocket();
    await clearSession();
    qc.clear();
    setState({ status: 'anonymous', user: null });
  }, [qc]);

  const setUser = useCallback((user) => setState((s) => ({ ...s, user })), []);

  const reloadUser = useCallback(async () => {
    const data = await get('/auth/me');
    setUser(data.user);
    return data.user;
  }, [setUser]);

  const value = useMemo(
    () => ({
      ...state,
      login,
      loginDemo,
      register,
      logout,
      logoutEverywhere,
      forget,
      setUser,
      reloadUser,
      applySession: start,
    }),
    [
      state,
      login,
      loginDemo,
      register,
      logout,
      logoutEverywhere,
      forget,
      setUser,
      reloadUser,
      start,
    ],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
