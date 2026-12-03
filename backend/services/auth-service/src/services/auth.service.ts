import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError, NotFoundError, AuthenticatedUser } from '@banking/shared';
import { UserRepository } from '../repositories/user.repository.js';
import { env } from '../config/env.js';
import { redis } from '../config/redis.js';
import { Role } from '../../generated/prisma/index.js';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export class AuthService {
  constructor(private readonly userRepository: UserRepository = new UserRepository()) {}

  async register(email: string, password: string, role: 'CUSTOMER' | 'ADMIN' | 'TELLER' | 'SUPPORT' = 'CUSTOMER') {
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('A user with this email address already exists');
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await this.userRepository.create({
      email,
      passwordHash,
      role: role as Role,
    });

    const tokens = await this.generateTokenPair(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
      tokens,
    };
  }

  async login(email: string, password: string) {
    const user = await this.userRepository.findByEmail(email);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid email or password');
    }

    await this.userRepository.updateLastLogin(user.id);
    const tokens = await this.generateTokenPair(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        lastLoginAt: user.lastLoginAt,
      },
      tokens,
    };
  }

  async refreshToken(rawRefreshToken: string) {
    const tokenHash = this.hashToken(rawRefreshToken);
    const tokenRecord = await this.userRepository.findRefreshToken(tokenHash);

    if (!tokenRecord) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    // Token Reuse Detection: If revoked token is used, compromise is suspected!
    if (tokenRecord.isRevoked) {
      await this.userRepository.revokeAllUserTokens(tokenRecord.userId);
      throw new UnauthorizedError('Revoked token detected. All sessions terminated for security.');
    }

    if (new Date() > tokenRecord.expiresAt) {
      throw new UnauthorizedError('Refresh token has expired');
    }

    const { user } = tokenRecord;
    if (!user.isActive) {
      throw new UnauthorizedError('User account is deactivated');
    }

    // Rotate: Revoke the current refresh token
    const newTokens = await this.generateTokenPair(user.id, user.email, user.role);
    const newHash = this.hashToken(newTokens.refreshToken);
    await this.userRepository.revokeRefreshToken(tokenHash, newHash);

    return newTokens;
  }

  async logout(userId: string, rawRefreshToken?: string) {
    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      await this.userRepository.revokeRefreshToken(tokenHash);
    } else {
      await this.userRepository.revokeAllUserTokens(userId);
    }

    try {
      // Invalidate session in Redis
      await redis.del(`user:session:${userId}`);
    } catch {
      // Non-blocking if redis fails in local
    }

    return { message: 'Logged out successfully' };
  }

  async getProfile(userId: string) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    };
  }

  validateAccessToken(token: string): AuthenticatedUser {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as {
        userId: string;
        email: string;
        role: 'CUSTOMER' | 'ADMIN' | 'TELLER' | 'SUPPORT';
      };
      return decoded;
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  private async generateTokenPair(
    userId: string,
    email: string,
    role: string
  ): Promise<AuthTokens> {
    const payload = { userId, email, role };

    const accessToken = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRATION as `${number}m`,
    });

    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(rawRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    await this.userRepository.createRefreshToken(userId, tokenHash, expiresAt);

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: env.JWT_EXPIRATION,
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}
