import { GoogleGenAI, type GoogleGenAI as GoogleGenAIType } from '@google/genai';

let _ai: GoogleGenAIType | null = null;
function getAI(): GoogleGenAIType {
  if (!_ai) {
    _ai = new GoogleGenAI({ apiKey: process.env['GEMINI_API_KEY'] ?? '' });
  }
  return _ai;
}

export type Track = {
  title: string;
  artist: string;
};

export async function generatePlaylist(
  destination: string,
  mood: string
): Promise<Track[]> {
  const prompt = `
旅行先「${destination}」で気分「${mood}」のときに聴きたい曲を5曲提案してください。
以下のJSON形式のみで返答してください。説明文は不要です。

[
  { "title": "曲名", "artist": "アーティスト名" },
  ...
]
`;

  const response = await getAI().models.generateContent({
    // model: 'gemini-2.5-flash',
    model: 'gemini-2.5-flash-lite',
    contents: prompt,
  });


  const text = response.text ?? '';
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('Gemini response parse failed');
  }
  
  const tracks = JSON.parse(jsonMatch[0]) as Track[];
  // console.log('text', text);
  // console.log('tracks', tracks);
  return tracks.slice(0, 5);
}
