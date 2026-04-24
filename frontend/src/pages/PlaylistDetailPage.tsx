import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import styles from '../styles/pages/PlaylistDetailPage.module.scss';

type TrackRow = {
  id: string;
  title: string;
  artist: string;
  youtube_url: string | null;
  order: number;
};

type PlaylistDetail = {
  id: string;
  name: string;
  destination: string;
  mood: string;
  created_at: string;
  tracks: TrackRow[];
};

const API = import.meta.env.VITE_API_BASE_URL as string;

export default function PlaylistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  const fetchPlaylist = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate('/login'); return; }
    try {
      const res = await fetch(`${API}/api/playlists/${id}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) throw new Error();
      const { playlist } = (await res.json()) as { playlist: PlaylistDetail };
      // 元の tracks 配列をコピーしてorderで昇順ソート
      const sortedTracks = [...playlist.tracks].sort((a, b) => a.order - b.order);
      // 元の playlist をベースにして、tracks だけ sortedTracks に差し替えた新しいオブジェクトを作っている 
      const normalizedPlaylist = { ...playlist, tracks: sortedTracks };
      setPlaylist(normalizedPlaylist);
    } catch {
      setError('プレイリストの取得に失敗しました。');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { fetchPlaylist(); }, [id]);
  
  const getVideoId = (url: string) => url.match(/[?&]v=([^&]+)/)?.[1] ?? null;

  if (loading) return <p className={styles.message}>読み込み中...</p>;
  if (error) return <p className={styles.message}>{error}</p>;
  if (!playlist) return null;

  return (
    <main className={styles.page}>
      <Link to="/my-playlists" className={styles.back}>← マイプレイリストへ</Link>

      <div className={styles.header}>
        <h1 className={styles.title}>{playlist.name}</h1>
        <div className={styles.meta}>
          <span className={styles.metaItem}>
            📍 {playlist.destination}
          </span>
          <span className={styles.metaItem}>
            ♪ {playlist.mood}
          </span>
          <span className={styles.metaBadge}>5曲</span>
          <span className={styles.metaItem}>
            {new Date(playlist.created_at).toLocaleDateString('ja-JP')}
          </span>
        </div>
      </div>

      <ul className={styles.trackList}>
        {playlist.tracks.map((track, i) => {
          const videoId = track.youtube_url ? getVideoId(track.youtube_url) : null;
          const isActive = activeVideoId === videoId;
          return (
            <li key={track.id} className={styles.trackItem}>
              <div className={styles.trackRow}>
                <span className={styles.trackNum}>{String(i + 1).padStart(2, '0')}</span>
                <div className={styles.trackInfo}>
                  <p className={styles.trackTitle}>{track.title}</p>
                  <p className={styles.trackArtist}>{track.artist}</p>
                </div>
                {videoId && (
                  <button
                    className={`${styles.playBtn} ${isActive ? styles.active : ''}`}
                    onClick={() => setActiveVideoId(isActive ? null : videoId)}
                  >
                    {isActive ? '▪ 閉じる' : '▶ 再生'}
                  </button>
                )}
              </div>
              {isActive && videoId && (
                <div className={styles.playerWrapper}>
                  <iframe
                    className={styles.player}
                    src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                    title={track.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
