import { apiClient } from './api';
import type { ApiResponse, AuthResult, AuthTokens, User, UserRole } from '../types/api.types';

export const authService = {
  async register(email: string, password: string, role: UserRole = 'CUSTOMER'): Promise<AuthResult> {
    const res = await apiClient.post<ApiResponse<AuthResult>>('/v1/auth/register', {
      email,
      password,
      role,
    });
    if (!res.data.data) throw new Error('Invalid registration response');
    return res.data.data;
  },

  async login(email: string, password: string): Promise<AuthResult> {
    const res = await apiClient.post<ApiResponse<AuthResult>>('/v1/auth/login', {
      email,
      password,
    });
    if (!res.data.data) throw new Error('Invalid login response');
    return res.data.data;
  },

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    const res = await apiClient.post<ApiResponse<{ tokens: AuthTokens }>>('/v1/auth/refresh', {
      refreshToken,
    });
    if (!res.data.data?.tokens) throw new Error('Invalid refresh response');
    return res.data.data.tokens;
  },

  async logout(refreshToken?: string): Promise<void> {
    await apiClient.post('/v1/auth/logout', refreshToken ? { refreshToken } : {});
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get<ApiResponse<{ user: User }>>('/v1/auth/me');
    if (!res.data.data?.user) throw new Error('User profile unavailable');
    return res.data.data.user;
  },
};
