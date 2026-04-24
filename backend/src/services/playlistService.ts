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

// プレイリストをDBに保存
export async function savePlaylist(userId: string, destination: string, 
  mood: string, tracks: TrackWithYT[]): Promise<string> {

  // プレイリスト名は「旅行先×気分」の形式で作成
  const name = `${destination}×${mood}`;

  // まず playlists テーブルに親レコードを保存し、作成された id を受け取る
  const { data: playlist, error: playlistError } = await getClient()
    .from('playlists')
    .insert({ user_id: userId, name: name, destination: destination, mood: mood })
    .select('id')
    .single();

  // 親レコードの保存に失敗したら以降の処理は行わない
  if (playlistError || !playlist) {
    throw new Error('Failed to save playlist');
  }

  // tracks テーブルに入れる子レコード配列へ整形（順番は order に保持）
  const trackRows = tracks.map((t, i) => ({
    playlist_id: playlist.id,
    title: t.title,
    artist: t.artist,
    youtube_url: t.youtube_url,
    order: i,
  }));
  
  // 子レコードを一括保存
  const { error: tracksError } = await getClient().from('tracks').insert(trackRows);
  // 子レコード保存に失敗した場合はエラーを投げる
  if (tracksError) throw new Error('Failed to save tracks');

  // 作成したプレイリストIDを呼び出し元へ返す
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

// プレイリストの削除
export async function deletePlaylist(playlistId: string, userId: string) {
  const { error } = await getClient()
    .from('playlists')
    .delete()
    .eq('id', playlistId)
    .eq('user_id', userId);

  if (error) throw new Error('Failed to delete playlist');
}
