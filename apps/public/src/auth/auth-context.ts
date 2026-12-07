import { createContext } from 'react';
import type { UserProfile } from '../services/api';

export type Credentials = { email: string; password: string };
export type Registration = Credentials & { name: string };
export type AuthContextValue = {
  user: UserProfile | null;
  isLoading: boolean;
  login: (credentials: Credentials) => Promise<void>;
  register: (details: Registration) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (name: string, bio: string) => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
