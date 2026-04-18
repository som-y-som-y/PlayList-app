import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env['GEMINI_API_KEY'] ?? '');

export type Track = {
  title: string;
  artist: string;
};

export async function generatePlaylist(
  destination: string,
  mood: string
): Promise<Track[]> {
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `
旅行先「${destination}」で気分「${mood}」のときに聴きたい曲を5曲提案してください。
以下のJSON形式のみで返答してください。説明文は不要です。

[
  { "title": "曲名", "artist": "アーティスト名" },
  ...
]
`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('Gemini response parse failed');
  }

  const tracks = JSON.parse(jsonMatch[0]) as Track[];
  return tracks.slice(0, 5);
}
