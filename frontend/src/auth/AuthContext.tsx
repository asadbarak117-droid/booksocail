import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiRequest, clearAccessToken, refreshAccessToken, setAccessToken, AUTH_EXPIRED_EVENT, type AuthResponse, type UserProfile } from '../services/api';
import { AuthContext } from './auth-context';
import type { Credentials, Registration } from './auth-context';

async function loadCurrentUser() {
  const data = await apiRequest<{ user: UserProfile }>({ method: 'GET', url: '/users/me' });
  return data.user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void refreshAccessToken()
      .then(() => loadCurrentUser())
      .then((profile) => { if (active) setUser(profile); })
      .catch(() => { clearAccessToken(); if (active) setUser(null); })
      .finally(() => { if (active) setIsLoading(false); });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    const handleExpiredSession = () => {
      setUser(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession);
  }, []);

  const establishSession = useCallback(async (endpoint: '/auth/login' | '/auth/register', body: Credentials | Registration) => {
    const result = await apiRequest<AuthResponse>({ method: 'POST', url: endpoint, data: body });
    setAccessToken(result.accessToken);
    try {
      const profile = await loadCurrentUser();
      setUser(profile);
    } catch (error) {
      clearAccessToken();
      setUser(null);
      throw error;
    }
  }, []);

  const login = useCallback((credentials: Credentials) => establishSession('/auth/login', credentials), [establishSession]);
  const register = useCallback((details: Registration) => establishSession('/auth/register', details), [establishSession]);

  const logout = useCallback(async () => {
    try {
      await apiRequest<Record<string, never>>({ method: 'POST', url: '/auth/logout' });
    } catch {
      // Local logout must still complete when the server cannot be reached.
    } finally {
      clearAccessToken();
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (name: string, bio: string) => {
    const result = await apiRequest<{ user: UserProfile }>({
      method: 'PATCH',
      url: '/users/me',
      data: { name, bio },
    });
    setUser(result.user);
  }, []);

  const value = useMemo(() => ({ user, isLoading, login, register, logout, updateProfile }), [user, isLoading, login, register, logout, updateProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
