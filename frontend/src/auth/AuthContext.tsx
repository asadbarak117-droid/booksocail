import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiRequest, ACCESS_TOKEN_KEY, AUTH_EXPIRED_EVENT, type AuthResponse, type UserProfile } from '../services/api';
import { AuthContext } from './auth-context';
import type { Credentials, Registration } from './auth-context';

function saveToken(token: string) {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
}

function clearToken() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

async function loadCurrentUser() {
  const data = await apiRequest<{ user: UserProfile }>({ method: 'GET', url: '/users/me' });
  return data.user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(() => sessionStorage.getItem(ACCESS_TOKEN_KEY) !== null);

  useEffect(() => {
    let active = true;
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      return () => { active = false; };
    }

    void loadCurrentUser()
      .then((profile) => { if (active) setUser(profile); })
      .catch(() => { if (active) setUser(null); })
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
    saveToken(result.token);
    try {
      const profile = await loadCurrentUser();
      setUser(profile);
    } catch (error) {
      clearToken();
      setUser(null);
      throw error;
    }
  }, []);

  const login = useCallback((credentials: Credentials) => establishSession('/auth/login', credentials), [establishSession]);
  const register = useCallback((details: Registration) => establishSession('/auth/register', details), [establishSession]);

  const logout = useCallback(async () => {
    try {
      if (sessionStorage.getItem(ACCESS_TOKEN_KEY)) {
        await apiRequest<Record<string, never>>({ method: 'POST', url: '/auth/logout' });
      }
    } catch {
      // Local logout must still complete when the server cannot be reached.
    } finally {
      clearToken();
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
