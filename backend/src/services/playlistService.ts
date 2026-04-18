import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Track } from './geminiService';

let _supabase: SupabaseClient | null = null;
function getClient(): SupabaseClient {
  if (!_supabase) {
    _supabase = createClient(
      process.env['SUPABASE_URL'] ?? '',
      process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? ''
    );
  }
  return _supabase;
}

export type TrackWithYT = Track & { youtube_url: string | null };

export async function savePlaylist(
  userId: string,
  destination: string,
  mood: string,
  tracks: TrackWithYT[]
): Promise<string> {
  const name = `${destination}×${mood}`;

  const { data: playlist, error: playlistError } = await getClient()
    .from('playlists')
    .insert({ user_id: userId, name, destination, mood })
    .select('id')
    .single();

  if (playlistError || !playlist) {
    throw new Error('Failed to save playlist');
  }

  const trackRows = tracks.map((t, i) => ({
    playlist_id: playlist.id,
    title: t.title,
    artist: t.artist,
    youtube_url: t.youtube_url,
    order: i,
  }));

  const { error: tracksError } = await getClient().from('tracks').insert(trackRows);
  if (tracksError) throw new Error('Failed to save tracks');

  return playlist.id as string;
}

export async function getPlaylists(userId: string) {
  const { data, error } = await getClient()
    .from('playlists')
    .select('id, name, destination, mood, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error('Failed to fetch playlists');
  return data;
}

export async function getPlaylistById(playlistId: string, userId: string) {
  const { data, error } = await getClient()
    .from('playlists')
    .select('id, name, destination, mood, created_at, tracks(id, title, artist, youtube_url, order)')
    .eq('id', playlistId)
    .eq('user_id', userId)
    .single();

  if (error) throw new Error('Failed to fetch playlist');
  return data;
}

export async function deletePlaylist(playlistId: string, userId: string) {
  const { error } = await getClient()
    .from('playlists')
    .delete()
    .eq('id', playlistId)
    .eq('user_id', userId);

  if (error) throw new Error('Failed to delete playlist');
}
