import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isEngineer: boolean;

  setAuth: (user: User, token: string, refreshToken: string) => void;
  clearAuth: () => void;
  updateUser: (user: Partial<User>) => void;
}

// Derive role flags from a user object — always lowercase comparison
const getRoleFlags = (user: User | null) => ({
  isAdmin:    user?.role?.toLowerCase() === 'admin',
  isEngineer: user?.role?.toLowerCase() === 'engineer',
});

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isAdmin: false,
      isEngineer: false,

      setAuth: (user, token, refreshToken) => {
        set({
          user,
          token,
          refreshToken,
          isAuthenticated: true,
          ...getRoleFlags(user),  // FIX: derive from actual role value
        });
      },

      clearAuth: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          isAdmin: false,
          isEngineer: false,
        });
      },

      updateUser: (userData) => {
        const currentUser = get().user;
        if (currentUser) {
          const updatedUser = { ...currentUser, ...userData };
          set({
            user: updatedUser,
            ...getRoleFlags(updatedUser),
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      // FIX: persist isAdmin + isEngineer so they survive hard refresh
      // OR recompute them in onRehydrateStorage below (both approaches shown)
      partialize: (state) => ({
        user:            state.user,
        token:           state.token,
        refreshToken:    state.refreshToken,
        isAuthenticated: state.isAuthenticated,
        // Include role flags so they're available immediately on reload
        isAdmin:         state.isAdmin,
        isEngineer:      state.isEngineer,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.user) {
          // FIX: recompute role flags from the stored user on every rehydration
          // This ensures they're always in sync even if role changed server-side
          const flags = getRoleFlags(state.user);
          state.isAdmin    = flags.isAdmin;
          state.isEngineer = flags.isEngineer;
        }
      },
    }
  )
);