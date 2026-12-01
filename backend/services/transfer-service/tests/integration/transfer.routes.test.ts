import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { redis } from '../../src/config/redis.js';

describe('Transfer Routes Integration Tests', () => {
  const app = createApp();
  const token = jwt.sign(
    {
      userId: '11111111-1111-1111-1111-111111111111',
      email: 'customer@bank.test',
      role: 'CUSTOMER',
    },
    process.env.JWT_SECRET!
  );

  it('rejects unauthenticated transfer initiation with 401', async () => {
    const res = await request(app).post('/v1/transfers').send({});
    expect(res.status).toBe(401);
  });

  it('rejects missing x-idempotency-key header with 400 validation error', async () => {
    const res = await request(app)
      .post('/v1/transfers')
      .set('Authorization', `Bearer ${token}`)
      .send({
        sourceAccountId: '22222222-2222-2222-2222-222222222222',
        destinationAccountId: '33333333-3333-3333-3333-333333333333',
        amount: 50,
        currency: 'USD',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects identical source and destination accounts', async () => {
    const sameId = '22222222-2222-2222-2222-222222222222';
    const res = await request(app)
      .post('/v1/transfers')
      .set('Authorization', `Bearer ${token}`)
      .set('x-idempotency-key', 'idem-same-account-123')
      .send({
        sourceAccountId: sameId,
        destinationAccountId: sameId,
        amount: 50,
        currency: 'USD',
      });

    expect(res.status).toBe(400);
  });

  it('returns cached response from Redis on duplicate idempotency key', async () => {
    (redis.get as jest.Mock).mockResolvedValueOnce(
      JSON.stringify({
        statusCode: 200,
        data: { success: true, data: { transfer: { id: 'cached-tx-1', status: 'COMPLETED' } } },
      })
    );

    const res = await request(app)
      .post('/v1/transfers')
      .set('Authorization', `Bearer ${token}`)
      .set('x-idempotency-key', 'idem-replay-key-999')
      .send({
        sourceAccountId: '22222222-2222-2222-2222-222222222222',
        destinationAccountId: '33333333-3333-3333-3333-333333333333',
        amount: 50,
        currency: 'USD',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.transfer.id).toBe('cached-tx-1');
  });
});
