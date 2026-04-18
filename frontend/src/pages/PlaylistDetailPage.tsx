import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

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

  useEffect(() => {
    fetchPlaylist();
  }, [id]);

  const fetchPlaylist = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate('/login');
      return;
    }

    try {
      const res = await fetch(`${API}/api/playlists/${id}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) throw new Error();
      const { playlist } = (await res.json()) as { playlist: PlaylistDetail };
      const sorted = {
        ...playlist,
        tracks: [...playlist.tracks].sort((a, b) => a.order - b.order),
      };
      setPlaylist(sorted);
    } catch {
      setError('プレイリストの取得に失敗しました。');
    } finally {
      setLoading(false);
    }
  };

  const getVideoId = (url: string) => {
    const match = url.match(/[?&]v=([^&]+)/);
    return match?.[1] ?? null;
  };

  if (loading) return <p style={styles.message}>読み込み中...</p>;
  if (error) return <p style={{ ...styles.message, color: '#dc2626' }}>{error}</p>;
  if (!playlist) return null;

  return (
    <main style={styles.main}>
      <h1 style={styles.title}>{playlist.name}</h1>
      <p style={styles.date}>
        {new Date(playlist.created_at).toLocaleDateString('ja-JP')}
      </p>

      <ul style={styles.trackList}>
        {playlist.tracks.map((track, i) => {
          const videoId = track.youtube_url ? getVideoId(track.youtube_url) : null;
          const isActive = activeVideoId === videoId;
          return (
            <li key={track.id} style={styles.trackItem}>
              <div style={styles.trackInfo}>
                <span style={styles.trackNumber}>{i + 1}</span>
                <div>
                  <p style={styles.trackTitle}>{track.title}</p>
                  <p style={styles.trackArtist}>{track.artist}</p>
                </div>
                {videoId && (
                  <button
                    onClick={() => setActiveVideoId(isActive ? null : videoId)}
                    style={styles.playButton}
                  >
                    {isActive ? '閉じる' : '再生'}
                  </button>
                )}
              </div>
              {isActive && videoId && (
                <div style={styles.playerWrapper}>
                  <iframe
                    src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                    title={track.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    style={styles.player}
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

const styles: Record<string, React.CSSProperties> = {
  main: {
    maxWidth: '720px',
    margin: '0 auto',
    padding: '40px 24px',
  },
  title: {
    fontSize: '1.8rem',
    fontWeight: 'bold',
    marginBottom: '8px',
    color: '#1d4ed8',
  },
  date: {
    fontSize: '0.85rem',
    color: '#9ca3af',
    marginBottom: '32px',
  },
  message: {
    textAlign: 'center',
    padding: '60px 24px',
    color: '#6b7280',
  },
  trackList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  trackItem: {
    backgroundColor: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    overflow: 'hidden',
  },
  trackInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
  },
  trackNumber: {
    fontSize: '1.1rem',
    fontWeight: 'bold',
    color: '#9ca3af',
    minWidth: '24px',
  },
  trackTitle: {
    margin: 0,
    fontWeight: 'bold',
    fontSize: '1rem',
    color: '#111827',
  },
  trackArtist: {
    margin: '4px 0 0',
    fontSize: '0.85rem',
    color: '#6b7280',
  },
  playButton: {
    marginLeft: 'auto',
    backgroundColor: '#f3f4f6',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    padding: '6px 14px',
    cursor: 'pointer',
    fontSize: '0.85rem',
    whiteSpace: 'nowrap',
  },
  playerWrapper: {
    position: 'relative',
    paddingTop: '56.25%',
    backgroundColor: '#000',
  },
  player: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    border: 'none',
  },
};
