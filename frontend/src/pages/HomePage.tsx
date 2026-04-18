import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import type { Track } from '../types';

type Props = {
  session: Session | null;
};

type TrackWithYT = Track & { youtubeUrl: string | null };

const API = import.meta.env.VITE_API_BASE_URL as string;

export default function HomePage({ session }: Props) {
  const navigate = useNavigate();
  const [destination, setDestination] = useState('');
  const [mood, setMood] = useState('');
  const [tracks, setTracks] = useState<TrackWithYT[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setTracks([]);
    setActiveVideo(null);
    setLoading(true);

    try {
      const genRes = await fetch(`${API}/api/playlists/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination, mood }),
      });
      if (!genRes.ok) throw new Error('生成に失敗しました');
      const { tracks: rawTracks } = (await genRes.json()) as { tracks: Track[] };

      const tracksWithYT: TrackWithYT[] = await Promise.all(
        rawTracks.map(async (track) => {
          const ytRes = await fetch(`${API}/api/playlists/youtube/search`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: track.title, artist: track.artist }),
          });
          const { youtubeUrl } = ytRes.ok
            ? ((await ytRes.json()) as { youtubeUrl: string | null })
            : { youtubeUrl: null };
          return { ...track, youtubeUrl };
        })
      );

      setTracks(tracksWithYT);
    } catch {
      setError('プレイリストの生成に失敗しました。もう一度お試しください。');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!session) {
      navigate('/login');
      return;
    }

    setSaving(true);
    try {
      const token = session.access_token;
      const res = await fetch(`${API}/api/playlists`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          destination,
          mood,
          tracks: tracks.map((t) => ({
            title: t.title,
            artist: t.artist,
            youtube_url: t.youtubeUrl,
          })),
        }),
      });
      if (!res.ok) throw new Error();
      navigate('/my-playlists');
    } catch {
      setError('保存に失敗しました。');
    } finally {
      setSaving(false);
    }
  };

  const getVideoId = (url: string) => {
    const match = url.match(/[?&]v=([^&]+)/);
    return match?.[1] ?? null;
  };

  return (
    <main style={styles.main}>
      <h1 style={styles.title}>旅行プレイリストを生成する</h1>

      <form onSubmit={handleGenerate} style={styles.form}>
        <label style={styles.label}>
          旅行先
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="例：沖縄、パリ、京都"
            required
            style={styles.input}
          />
        </label>
        <label style={styles.label}>
          気分
          <input
            type="text"
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            placeholder="例：さわやか、ロマンティック、テンション高め"
            required
            style={styles.input}
          />
        </label>
        <button type="submit" disabled={loading} style={styles.generateButton}>
          {loading ? '生成中...' : 'プレイリストを生成'}
        </button>
      </form>

      {error && <p style={styles.error}>{error}</p>}

      {tracks.length > 0 && (
        <section style={styles.result}>
          <h2 style={styles.resultTitle}>
            {destination}×{mood}
          </h2>

          <ul style={styles.trackList}>
            {tracks.map((track, i) => {
              const videoId = track.youtubeUrl ? getVideoId(track.youtubeUrl) : null;
              const isActive = activeVideo === videoId;
              return (
                <li key={i} style={styles.trackItem}>
                  <div style={styles.trackInfo}>
                    <span style={styles.trackNumber}>{i + 1}</span>
                    <div>
                      <p style={styles.trackTitle}>{track.title}</p>
                      <p style={styles.trackArtist}>{track.artist}</p>
                    </div>
                    {videoId && (
                      <button
                        onClick={() => setActiveVideo(isActive ? null : videoId)}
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

          <button onClick={handleSave} disabled={saving} style={styles.saveButton}>
            {saving ? '保存中...' : 'プレイリストを保存する'}
          </button>
        </section>
      )}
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
    marginBottom: '32px',
    color: '#111827',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    marginBottom: '32px',
  },
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    fontSize: '0.9rem',
    color: '#374151',
  },
  input: {
    padding: '10px 12px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '1rem',
  },
  generateButton: {
    backgroundColor: '#1d4ed8',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '12px',
    fontSize: '1rem',
    cursor: 'pointer',
    alignSelf: 'flex-start',
    minWidth: '180px',
  },
  error: {
    color: '#dc2626',
    fontSize: '0.9rem',
  },
  result: {
    marginTop: '16px',
  },
  resultTitle: {
    fontSize: '1.3rem',
    fontWeight: 'bold',
    marginBottom: '16px',
    color: '#1d4ed8',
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
  saveButton: {
    marginTop: '24px',
    backgroundColor: '#059669',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 24px',
    fontSize: '1rem',
    cursor: 'pointer',
  },
};
