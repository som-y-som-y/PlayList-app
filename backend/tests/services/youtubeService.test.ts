import { searchYouTubeUrl } from '../../src/services/youtubeService';

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
});

describe('searchYouTubeUrl', () => {
  it('YS-01: videoId が取得できたとき YouTube URL を返す', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ items: [{ id: { videoId: 'abc123' } }] }),
    });
    const result = await searchYouTubeUrl('夏の終わり', 'Artist A');
    expect(result).toBe('https://www.youtube.com/watch?v=abc123');
  });

  it('YS-02: items が空のとき null を返す', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ items: [] }),
    });
    const result = await searchYouTubeUrl('Unknown Song', 'Unknown Artist');
    expect(result).toBeNull();
  });

  it('YS-03: fetch が失敗（ok: false）のとき null を返す', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });
    const result = await searchYouTubeUrl('Song', 'Artist');
    expect(result).toBeNull();
  });

  it('YS-04: title と artist が URL エンコードされてリクエストされる', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ items: [] }),
    });
    await searchYouTubeUrl('Song Title', 'Test Artist');
    expect(global.fetch as jest.Mock).toHaveBeenCalledWith(
      expect.stringContaining(encodeURIComponent('Song Title Test Artist'))
    );
  });
});
