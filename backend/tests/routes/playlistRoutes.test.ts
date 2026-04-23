import request from 'supertest';
import app from '../../src/index';
import { generatePlaylist } from '../../src/services/geminiService';
import { searchYouTubeUrl } from '../../src/services/youtubeService';
import { savePlaylist, getPlaylists, getPlaylistById, deletePlaylist } from '../../src/services/playlistService';

jest.mock('../../src/middleware/auth', () => ({
  authMiddleware: (req: any, _res: any, next: any) => {
    req.userId = 'test-user-id';
    next();
  },
}));

jest.mock('../../src/services/geminiService');
jest.mock('../../src/services/youtubeService');
jest.mock('../../src/services/playlistService');

const mockGeneratePlaylist = jest.mocked(generatePlaylist);
const mockSearchYouTube = jest.mocked(searchYouTubeUrl);
const mockSavePlaylist = jest.mocked(savePlaylist);
const mockGetPlaylists = jest.mocked(getPlaylists);
const mockGetPlaylistById = jest.mocked(getPlaylistById);
const mockDeletePlaylist = jest.mocked(deletePlaylist);

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── Health ───────────────────────────────────────────────────────────────────

describe('GET /health', () => {
  it('200 + { status: ok } を返す', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

// ─── POST /api/playlists/generate ─────────────────────────────────────────────

describe('POST /api/playlists/generate', () => {
  it('GN-01: destination 欠損 → 400', async () => {
    const res = await request(app)
      .post('/api/playlists/generate')
      .send({ mood: 'さわやか' });
    expect(res.status).toBe(400);
  });

  it('GN-02: mood 欠損 → 400', async () => {
    const res = await request(app)
      .post('/api/playlists/generate')
      .send({ destination: '沖縄' });
    expect(res.status).toBe(400);
  });

  it('GN-03: 正常系 → 200 + { tracks }', async () => {
    const tracks = [{ title: 'Song A', artist: 'Artist A' }];
    mockGeneratePlaylist.mockResolvedValue(tracks);
    const res = await request(app)
      .post('/api/playlists/generate')
      .send({ destination: '沖縄', mood: 'さわやか' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ tracks });
  });

  it('GN-04: サービスエラー → 500', async () => {
    mockGeneratePlaylist.mockRejectedValue(new Error('API error'));
    const res = await request(app)
      .post('/api/playlists/generate')
      .send({ destination: '沖縄', mood: 'さわやか' });
    expect(res.status).toBe(500);
  });
});

// ─── POST /api/playlists/youtube/search ───────────────────────────────────────

describe('POST /api/playlists/youtube/search', () => {
  it('YT-01: title 欠損 → 400', async () => {
    const res = await request(app)
      .post('/api/playlists/youtube/search')
      .send({ artist: 'Artist A' });
    expect(res.status).toBe(400);
  });

  it('YT-02: artist 欠損 → 400', async () => {
    const res = await request(app)
      .post('/api/playlists/youtube/search')
      .send({ title: 'Song A' });
    expect(res.status).toBe(400);
  });

  it('YT-03: 正常系（URL あり） → 200 + { youtubeUrl }', async () => {
    mockSearchYouTube.mockResolvedValue('https://www.youtube.com/watch?v=abc123');
    const res = await request(app)
      .post('/api/playlists/youtube/search')
      .send({ title: 'Song A', artist: 'Artist A' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ youtubeUrl: 'https://www.youtube.com/watch?v=abc123' });
  });

  it('YT-04: 正常系（URL なし） → 200 + { youtubeUrl: null }', async () => {
    mockSearchYouTube.mockResolvedValue(null);
    const res = await request(app)
      .post('/api/playlists/youtube/search')
      .send({ title: 'Song A', artist: 'Artist A' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ youtubeUrl: null });
  });

  it('YT-05: サービスエラー → 500', async () => {
    mockSearchYouTube.mockRejectedValue(new Error('API error'));
    const res = await request(app)
      .post('/api/playlists/youtube/search')
      .send({ title: 'Song A', artist: 'Artist A' });
    expect(res.status).toBe(500);
  });
});

// ─── POST /api/playlists ──────────────────────────────────────────────────────

describe('POST /api/playlists', () => {
  const validBody = {
    destination: '沖縄',
    mood: 'さわやか',
    tracks: [{ title: 'Song A', artist: 'Artist A', youtube_url: null }],
  };

  it('SP-01: destination 欠損 → 400', async () => {
    const res = await request(app)
      .post('/api/playlists')
      .set('Authorization', 'Bearer token')
      .send({ mood: 'さわやか', tracks: [] });
    expect(res.status).toBe(400);
  });

  it('SP-02: mood 欠損 → 400', async () => {
    const res = await request(app)
      .post('/api/playlists')
      .set('Authorization', 'Bearer token')
      .send({ destination: '沖縄', tracks: [] });
    expect(res.status).toBe(400);
  });

  it('SP-03: tracks 欠損 → 400', async () => {
    const res = await request(app)
      .post('/api/playlists')
      .set('Authorization', 'Bearer token')
      .send({ destination: '沖縄', mood: 'さわやか' });
    expect(res.status).toBe(400);
  });

  it('SP-04: 正常系 → 201 + { id }', async () => {
    mockSavePlaylist.mockResolvedValue('new-playlist-id');
    const res = await request(app)
      .post('/api/playlists')
      .set('Authorization', 'Bearer token')
      .send(validBody);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 'new-playlist-id' });
  });

  it('SP-05: サービスエラー → 500', async () => {
    mockSavePlaylist.mockRejectedValue(new Error('DB error'));
    const res = await request(app)
      .post('/api/playlists')
      .set('Authorization', 'Bearer token')
      .send(validBody);
    expect(res.status).toBe(500);
  });
});

// ─── GET /api/playlists ───────────────────────────────────────────────────────

describe('GET /api/playlists', () => {
  it('GL-01: 正常系 → 200 + { playlists }', async () => {
    const playlists = [{ id: 'pl-1', name: '沖縄×さわやか', destination: '沖縄', mood: 'さわやか', created_at: '2024-01-01' }];
    mockGetPlaylists.mockResolvedValue(playlists as any);
    const res = await request(app)
      .get('/api/playlists')
      .set('Authorization', 'Bearer token');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ playlists });
  });

  it('GL-02: サービスエラー → 500', async () => {
    mockGetPlaylists.mockRejectedValue(new Error('DB error'));
    const res = await request(app)
      .get('/api/playlists')
      .set('Authorization', 'Bearer token');
    expect(res.status).toBe(500);
  });
});

// ─── GET /api/playlists/:id ───────────────────────────────────────────────────

describe('GET /api/playlists/:id', () => {
  const mockPlaylist = {
    id: 'pl-1',
    name: '沖縄×さわやか',
    destination: '沖縄',
    mood: 'さわやか',
    created_at: '2024-01-01',
    tracks: [],
  };

  it('GD-01: 正常系 → 200 + { playlist }', async () => {
    mockGetPlaylistById.mockResolvedValue(mockPlaylist as any);
    const res = await request(app)
      .get('/api/playlists/pl-1')
      .set('Authorization', 'Bearer token');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ playlist: mockPlaylist });
  });

  it('GD-02: サービスエラー → 500', async () => {
    mockGetPlaylistById.mockRejectedValue(new Error('DB error'));
    const res = await request(app)
      .get('/api/playlists/pl-1')
      .set('Authorization', 'Bearer token');
    expect(res.status).toBe(500);
  });
});

// ─── DELETE /api/playlists/:id ────────────────────────────────────────────────

describe('DELETE /api/playlists/:id', () => {
  it('DL-01: 正常系 → 204 No Content', async () => {
    mockDeletePlaylist.mockResolvedValue();
    const res = await request(app)
      .delete('/api/playlists/pl-1')
      .set('Authorization', 'Bearer token');
    expect(res.status).toBe(204);
  });

  it('DL-02: サービスエラー → 500', async () => {
    mockDeletePlaylist.mockRejectedValue(new Error('DB error'));
    const res = await request(app)
      .delete('/api/playlists/pl-1')
      .set('Authorization', 'Bearer token');
    expect(res.status).toBe(500);
  });
});
