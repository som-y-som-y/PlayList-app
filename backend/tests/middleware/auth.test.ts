import express from 'express';
import request from 'supertest';
import { authMiddleware } from '../../src/middleware/auth';
import type { AuthRequest } from '../../src/middleware/auth';

const mockGetUser = jest.fn();
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    auth: { getUser: mockGetUser },
  })),
}));

const testApp = express();
testApp.use(express.json());
testApp.get('/protected', authMiddleware, (req, res) => {
  res.json({ userId: (req as AuthRequest).userId });
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('authMiddleware', () => {
  it('AM-01: Authorization ヘッダーがない場合 401 を返す', async () => {
    const res = await request(testApp).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('AM-02: Bearer 形式でない場合 401 を返す', async () => {
    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Basic some-token');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('AM-03: トークンが無効な場合 401 を返す', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'invalid' } });
    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer invalid-token');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid token' });
  });

  it('AM-04: トークンが有効な場合 req.userId がセットされ next() が呼ばれる', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-123' } }, error: null });
    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer valid-token');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ userId: 'user-123' });
  });
});
