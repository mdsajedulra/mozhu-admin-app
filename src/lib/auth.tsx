import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, loadSession, normalizeSite, saveSession, setSignedOutHandler } from './api';
import type { Me } from './types';

type Ctx = {
  ready: boolean;
  me: Me | null;
  signIn: (site: string, username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const AuthCtx = createContext<Ctx>(null as any);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    setSignedOutHandler(() => setMe(null));
    (async () => {
      const s = await loadSession();
      if (s) {
        try {
          setMe(await api<Me>('me'));
        } catch {
          // offline: keep the session, try again on next screen load
        }
      }
      setReady(true);
    })();
  }, []);

  const signIn = useCallback(async (siteIn: string, username: string, password: string) => {
    const site = normalizeSite(siteIn);
    const res = await api<{ token: string; me: Me }>('login', {
      site,
      body: { username: username.trim(), password, device: 'Store Admin app' },
    });
    await saveSession({ site, token: res.token });
    setMe(res.me);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api('logout', { method: 'POST' });
    } catch {}
    await saveSession(null);
    setMe(null);
  }, []);

  const refreshMe = useCallback(async () => {
    setMe(await api<Me>('me'));
  }, []);

  return <AuthCtx.Provider value={{ ready, me, signIn, signOut, refreshMe }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
