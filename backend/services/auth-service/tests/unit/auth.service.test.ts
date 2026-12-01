import bcrypt from 'bcryptjs';
import { AuthService } from '../../src/services/auth.service.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { ConflictError, UnauthorizedError } from '@banking/shared';

describe('AuthService Unit Tests', () => {
  let mockRepo: jest.Mocked<UserRepository>;
  let authService: AuthService;

  beforeEach(() => {
    mockRepo = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateLastLogin: jest.fn(),
      createRefreshToken: jest.fn(),
      findRefreshToken: jest.fn(),
      revokeRefreshToken: jest.fn(),
      revokeAllUserTokens: jest.fn(),
    } as unknown as jest.Mocked<UserRepository>;

    authService = new AuthService(mockRepo);
  });

  describe('register', () => {
    it('hashes the password, creates user, and returns access/refresh tokens', async () => {
      mockRepo.findByEmail.mockResolvedValue(null);
      mockRepo.create.mockResolvedValue({
        id: 'user-123',
        email: 'alice@bank.test',
        passwordHash: 'hashed',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: false,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      mockRepo.createRefreshToken.mockResolvedValue({} as never);

      const result = await authService.register('alice@bank.test', 'StrongP@ss1', 'CUSTOMER');

      expect(result.user.email).toBe('alice@bank.test');
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'alice@bank.test',
          role: 'CUSTOMER',
        })
      );
      const createdArgs = mockRepo.create.mock.calls[0]![0];
      expect(createdArgs.passwordHash).not.toBe('StrongP@ss1');
      expect(await bcrypt.compare('StrongP@ss1', createdArgs.passwordHash)).toBe(true);
    });

    it('throws ConflictError when email already exists', async () => {
      mockRepo.findByEmail.mockResolvedValue({ id: 'existing-1' } as never);

      await expect(authService.register('alice@bank.test', 'StrongP@ss1')).rejects.toThrow(
        ConflictError
      );
    });
  });

  describe('login', () => {
    it('returns tokens for valid email and password', async () => {
      const passwordHash = await bcrypt.hash('ValidP@ss1', 10);
      mockRepo.findByEmail.mockResolvedValue({
        id: 'user-123',
        email: 'alice@bank.test',
        passwordHash,
        role: 'CUSTOMER',
        isActive: true,
        lastLoginAt: null,
      } as never);
      mockRepo.updateLastLogin.mockResolvedValue({} as never);
      mockRepo.createRefreshToken.mockResolvedValue({} as never);

      const result = await authService.login('alice@bank.test', 'ValidP@ss1');

      expect(result.user.id).toBe('user-123');
      expect(result.tokens.accessToken).toBeTruthy();
      expect(mockRepo.updateLastLogin).toHaveBeenCalledWith('user-123');
    });

    it('throws UnauthorizedError on incorrect password', async () => {
      const passwordHash = await bcrypt.hash('ValidP@ss1', 10);
      mockRepo.findByEmail.mockResolvedValue({
        id: 'user-123',
        email: 'alice@bank.test',
        passwordHash,
        isActive: true,
      } as never);

      await expect(authService.login('alice@bank.test', 'WrongPass')).rejects.toThrow(
        UnauthorizedError
      );
    });
  });

  describe('refreshToken', () => {
    it('rotates valid refresh token and revokes the old one', async () => {
      mockRepo.findRefreshToken.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-123',
        isRevoked: false,
        expiresAt: new Date(Date.now() + 3600_000),
        user: {
          id: 'user-123',
          email: 'alice@bank.test',
          role: 'CUSTOMER',
          isActive: true,
        },
      } as never);
      mockRepo.createRefreshToken.mockResolvedValue({} as never);
      mockRepo.revokeRefreshToken.mockResolvedValue({} as never);

      const tokens = await authService.refreshToken('raw-refresh-token');

      expect(tokens.accessToken).toBeDefined();
      expect(tokens.refreshToken).toBeDefined();
      expect(mockRepo.revokeRefreshToken).toHaveBeenCalledTimes(1);
    });

    it('revokes all user tokens when a revoked refresh token is reused (replay detection)', async () => {
      mockRepo.findRefreshToken.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-123',
        isRevoked: true,
        expiresAt: new Date(Date.now() + 3600_000),
        user: { id: 'user-123', isActive: true },
      } as never);

      await expect(authService.refreshToken('replayed-token')).rejects.toThrow(UnauthorizedError);
      expect(mockRepo.revokeAllUserTokens).toHaveBeenCalledWith('user-123');
    });
  });

  describe('logout', () => {
    it('revokes specific refresh token when provided', async () => {
      mockRepo.revokeRefreshToken.mockResolvedValue({} as never);

      const res = await authService.logout('user-123', 'my-refresh-token');

      expect(res.message).toBe('Logged out successfully');
      expect(mockRepo.revokeRefreshToken).toHaveBeenCalledTimes(1);
    });
  });
});
