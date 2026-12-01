import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from '../services/auth.service';
import { tokenStorage } from '../services/api';
import type { User, UserRole } from '../types/api.types';

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, role?: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function parseStoredUser(): User | null {
  try {
    const raw = tokenStorage.getStoredUser();
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() => parseStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(tokenStorage.getAccessToken()));

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const profile = await authService.getMe();
      setUser(profile);
      tokenStorage.setStoredUser(JSON.stringify(profile));
    } catch {
      tokenStorage.clearAll();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password);
    tokenStorage.setTokens(result.tokens);
    tokenStorage.setStoredUser(JSON.stringify(result.user));
    setUser(result.user);
    queryClient.clear();
  }, [queryClient]);

  const register = useCallback(
    async (email: string, password: string, role: UserRole = 'CUSTOMER') => {
      const result = await authService.register(email, password, role);
      tokenStorage.setTokens(result.tokens);
      tokenStorage.setStoredUser(JSON.stringify(result.user));
      setUser(result.user);
      queryClient.clear();
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken() ?? undefined;
    try {
      if (tokenStorage.getAccessToken()) {
        await authService.logout(refreshToken);
      }
    } catch {
      // Best-effort server revocation
    } finally {
      tokenStorage.clearAll();
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && tokenStorage.getAccessToken()),
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
