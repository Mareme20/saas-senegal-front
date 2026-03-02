import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '@/lib/api';
import { AuthUser, LoginResponse, Plan } from '@/types';

interface AuthStore {
  user: AuthUser | null;
  entreprise: { id: string; nom: string; plan: Plan; logo?: string } | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;

  login: (email: string, motDePasse: string, entrepriseId: string) => Promise<void>;
  logout: () => Promise<void>;
  setTokens: (access: string, refresh: string) => void;
  updateEntreprise: (data: Partial<{ nom: string; plan: Plan; logo?: string }>) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      entreprise: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      login: async (email, motDePasse, entrepriseId) => {
        const { data } = await api.post<{ data: LoginResponse }>('/auth/login', {
          email, motDePasse, entrepriseId,
        });
        const { utilisateur, entreprise, accessToken, refreshToken } = data.data;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);

        set({
          user: utilisateur,
          entreprise,
          accessToken,
          refreshToken,
          isAuthenticated: true,
        });
      },

      logout: async () => {
        try { await api.post('/auth/logout'); } catch { /* ignore */ }
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ user: null, entreprise: null, accessToken: null, refreshToken: null, isAuthenticated: false });
      },

      setTokens: (accessToken, refreshToken) => {
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        set({ accessToken, refreshToken });
      },

      updateEntreprise: (data) => {
        const current = get().entreprise;
        if (current) set({ entreprise: { ...current, ...data } });
      },
    }),
    {
      name: 'auth-store',
      partialize: (s) => ({
        user: s.user,
        entreprise: s.entreprise,
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        isAuthenticated: s.isAuthenticated,
      }),
    }
  )
);
