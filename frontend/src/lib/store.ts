import { create } from 'zustand';
import { User } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
  setLoading: (loading: boolean) => void;
  initFromStorage: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,

  setAuth: (user, token) => {
    localStorage.setItem('pathmind_token', token);
    localStorage.setItem('pathmind_user', JSON.stringify(user));
    set({ user, token, isLoading: false });
  },

  clearAuth: () => {
    localStorage.removeItem('pathmind_token');
    localStorage.removeItem('pathmind_user');
    set({ user: null, token: null, isLoading: false });
  },

  setLoading: (loading) => set({ isLoading: loading }),

  initFromStorage: () => {
    const token = localStorage.getItem('pathmind_token');
    const userStr = localStorage.getItem('pathmind_user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ user, token, isLoading: false });
      } catch {
        set({ isLoading: false });
      }
    } else {
      set({ isLoading: false });
    }
  },
}));
