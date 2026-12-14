import { create } from 'zustand';
import type { User } from '@/lib/types';

const TOKEN_STORAGE_KEY = 'pks_portal_access_token';

function readInitialToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

interface AuthState {
  token: string | null;
  user: User | null;
  isHydrating: boolean;
  setSession: (token: string, user: User) => void;
  setUser: (user: User | null) => void;
  setHydrating: (hydrating: boolean) => void;
  clearSession: () => void;
}

const initialToken = readInitialToken();

export const useAuthStore = create<AuthState>((set) => ({
  token: initialToken,
  user: null,
  isHydrating: Boolean(initialToken),
  setSession: (token, user) => {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch {
      // ignore storage failure in restricted environments
    }
    set({ token, user, isHydrating: false });
  },
  setUser: (user) => set({ user }),
  setHydrating: (isHydrating) => set({ isHydrating }),
  clearSession: () => {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignore storage failure
    }
    set({ token: null, user: null, isHydrating: false });
  },
}));
