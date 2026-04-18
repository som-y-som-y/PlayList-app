import request from 'supertest';
import app from '../index';

describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('POST /api/playlists/generate', () => {
  it('returns 400 when destination is missing', async () => {
    const res = await request(app)
      .post('/api/playlists/generate')
      .send({ mood: 'さわやか' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when mood is missing', async () => {
    const res = await request(app)
      .post('/api/playlists/generate')
      .send({ destination: '沖縄' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/playlists/youtube/search', () => {
  it('returns 400 when title is missing', async () => {
    const res = await request(app)
      .post('/api/playlists/youtube/search')
      .send({ artist: 'Test Artist' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/playlists', () => {
  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/playlists');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/playlists', () => {
  it('returns 401 without token', async () => {
    const res = await request(app)
      .post('/api/playlists')
      .send({ destination: '沖縄', mood: 'さわやか', tracks: [] });
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/playlists/:id', () => {
  it('returns 401 without token', async () => {
    const res = await request(app).delete('/api/playlists/some-id');
    expect(res.status).toBe(401);
  });
});
