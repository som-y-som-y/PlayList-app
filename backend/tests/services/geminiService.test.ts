import { generatePlaylist } from '../../src/services/geminiService';

const mockGenerateContent = jest.fn();
jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: { generateContent: mockGenerateContent },
  })),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('generatePlaylist', () => {
  it('GS-01: Gemini レスポンスから Track 配列を返す', async () => {
    mockGenerateContent.mockResolvedValue({
      text: '[{"title":"Song A","artist":"Artist A"},{"title":"Song B","artist":"Artist B"}]',
    });
    const result = await generatePlaylist('沖縄', 'さわやか');
    expect(result).toEqual([
      { title: 'Song A', artist: 'Artist A' },
      { title: 'Song B', artist: 'Artist B' },
    ]);
  });

  it('GS-02: 6 曲以上のレスポンスでも最大 5 曲にスライスされる', async () => {
    const sixTracks = Array.from({ length: 6 }, (_, i) => ({
      title: `Song ${i + 1}`,
      artist: `Artist ${i + 1}`,
    }));
    mockGenerateContent.mockResolvedValue({ text: JSON.stringify(sixTracks) });
    const result = await generatePlaylist('東京', 'にぎやか');
    expect(result).toHaveLength(5);
  });

  it('GS-03: 説明文が混在していても JSON 部分を抽出できる', async () => {
    mockGenerateContent.mockResolvedValue({
      text: `以下がおすすめの曲です：\n[{"title":"Song A","artist":"Artist A"}]\n以上です。`,
    });
    const result = await generatePlaylist('京都', 'しっとり');
    expect(result).toEqual([{ title: 'Song A', artist: 'Artist A' }]);
  });

  it('GS-04: JSON が含まれないレスポンスの場合エラーをスローする', async () => {
    mockGenerateContent.mockResolvedValue({ text: 'Sorry, I cannot help with that.' });
    await expect(generatePlaylist('パリ', 'ロマンティック')).rejects.toThrow(
      'Gemini response parse failed'
    );
  });
});
