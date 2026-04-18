export type Track = {
  title: string;
  artist: string;
  youtubeUrl?: string | null;
};

export type Playlist = {
  id: string;
  name: string;
  destination: string;
  mood: string;
  created_at: string;
  tracks: Track[];
};
