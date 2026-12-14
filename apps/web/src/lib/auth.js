// apps/web/src/lib/auth.js
'use client';

import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { get, onSessionEnd, post, refreshSession, setAccessToken } from './api';
import { closeSocket } from './socket';

const AuthContext = createContext(null);

/**
 * Holds the logged-in user. On first load it tries the refresh cookie,
 * so a page reload keeps you logged in.
 */
export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState({ status: 'loading', user: null });

  useEffect(() => {
    let alive = true;
    refreshSession()
      .then((data) => alive && setState({ status: 'authenticated', user: data.user }))
      .catch(() => alive && setState({ status: 'anonymous', user: null }));
    const off = onSessionEnd(() => {
      closeSocket();
      queryClient.clear();
      setState({ status: 'anonymous', user: null });
    });
    return () => {
      alive = false;
      off();
    };
  }, [queryClient]);

  const startSession = useCallback((data) => {
    setAccessToken(data.accessToken);
    setState({ status: 'authenticated', user: data.user });
  }, []);

  const login = useCallback(
    async (email, password) => {
      const data = await post('/auth/login', { email, password });
      startSession(data);
      return data.user;
    },
    [startSession],
  );

  /** Log in as the shared demo user (only when the API has DEMO_ENABLED on). */
  const loginDemo = useCallback(async () => {
    const data = await post('/auth/demo');
    startSession(data);
    return data.user;
  }, [startSession]);

  const register = useCallback(
    async (name, email, password) => {
      const data = await post('/auth/register', { name, email, password });
      startSession(data);
      return data.user;
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    try {
      await post('/auth/logout');
    } finally {
      closeSocket();
      setAccessToken(null);
      queryClient.clear();
      setState({ status: 'anonymous', user: null });
    }
  }, [queryClient]);

  /** Ends every session, this one included. */
  const logoutEverywhere = useCallback(async () => {
    await post('/auth/logout-all');
    closeSocket();
    setAccessToken(null);
    queryClient.clear();
    setState({ status: 'anonymous', user: null });
  }, [queryClient]);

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
      setUser,
      reloadUser,
      applySession: startSession,
    }),
    [
      state,
      login,
      loginDemo,
      register,
      logout,
      logoutEverywhere,
      setUser,
      reloadUser,
      startSession,
    ],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
