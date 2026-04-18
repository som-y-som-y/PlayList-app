const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

export async function searchYouTubeUrl(
  title: string,
  artist: string
): Promise<string | null> {
  const query = encodeURIComponent(`${title} ${artist}`);
  const url = `${YOUTUBE_API_BASE}/search?part=snippet&q=${query}&type=video&maxResults=1&key=${process.env['YOUTUBE_API_KEY']}`;

  const response = await fetch(url);
  if (!response.ok) return null;

  const data = (await response.json()) as {
    items?: { id?: { videoId?: string } }[];
  };

  const videoId = data.items?.[0]?.id?.videoId;
  return videoId ? `https://www.youtube.com/watch?v=${videoId}` : null;
}
