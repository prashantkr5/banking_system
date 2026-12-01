import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { prisma } from '../../src/config/database.js';

describe('Auth Routes Integration Tests', () => {
  const app = createApp();
  const mockPrisma = prisma as unknown as {
    user: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
    refreshToken: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock; updateMany: jest.Mock };
  };

  describe('POST /v1/auth/register', () => {
    it('returns 201 and tokens on valid registration', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: '11111111-1111-1111-1111-111111111111',
        email: 'newuser@bank.test',
        passwordHash: 'hashed',
        role: 'CUSTOMER',
        isActive: true,
        createdAt: new Date(),
      });
      mockPrisma.refreshToken.create.mockResolvedValue({});

      const res = await request(app).post('/v1/auth/register').send({
        email: 'newuser@bank.test',
        password: 'BankUser@2026',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tokens.accessToken).toBeDefined();
    });

    it('returns 409 on duplicate email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing-user' });

      const res = await request(app).post('/v1/auth/register').send({
        email: 'dup@bank.test',
        password: 'BankUser@2026',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /v1/auth/login', () => {
    it('returns 200 and tokens on valid login', async () => {
      const passwordHash = await bcrypt.hash('BankUser@2026', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '11111111-1111-1111-1111-111111111111',
        email: 'user@bank.test',
        passwordHash,
        role: 'CUSTOMER',
        isActive: true,
        lastLoginAt: null,
      });
      mockPrisma.user.update.mockResolvedValue({});
      mockPrisma.refreshToken.create.mockResolvedValue({});

      const res = await request(app).post('/v1/auth/login').send({
        email: 'user@bank.test',
        password: 'BankUser@2026',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('user@bank.test');
    });

    it('returns 401 when user does not exist', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const res = await request(app).post('/v1/auth/login').send({
        email: 'missing@bank.test',
        password: 'BankUser@2026',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /v1/auth/me', () => {
    it('returns 401 without Authorization header', async () => {
      const res = await request(app).get('/v1/auth/me');
      expect(res.status).toBe(401);
    });

    it('returns 200 with authenticated profile', async () => {
      const token = jwt.sign(
        { userId: '11111111-1111-1111-1111-111111111111', email: 'user@bank.test', role: 'CUSTOMER' },
        process.env.JWT_SECRET!
      );
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '11111111-1111-1111-1111-111111111111',
        email: 'user@bank.test',
        role: 'CUSTOMER',
        isActive: true,
        isEmailVerified: true,
        lastLoginAt: null,
        createdAt: new Date(),
      });

      const res = await request(app).get('/v1/auth/me').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('user@bank.test');
    });
  });
});
