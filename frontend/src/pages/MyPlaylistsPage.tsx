import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import type { Playlist } from '../types';

type Props = {
  session: Session | null;
};

const API = import.meta.env.VITE_API_BASE_URL as string;

export default function MyPlaylistsPage({ session }: Props) {
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session) {
      navigate('/login');
      return;
    }
    fetchPlaylists();
  }, [session]);

  const fetchPlaylists = async () => {
    try {
      const res = await fetch(`${API}/api/playlists`, {
        headers: { Authorization: `Bearer ${session!.access_token}` },
      });
      if (!res.ok) throw new Error();
      const { playlists } = (await res.json()) as { playlists: Playlist[] };
      setPlaylists(playlists);
    } catch {
      setError('プレイリストの取得に失敗しました。');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('このプレイリストを削除しますか？')) return;

    try {
      const res = await fetch(`${API}/api/playlists/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session!.access_token}` },
      });
      if (!res.ok) throw new Error();
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setError('削除に失敗しました。');
    }
  };

  if (loading) return <p style={styles.message}>読み込み中...</p>;
  if (error) return <p style={{ ...styles.message, color: '#dc2626' }}>{error}</p>;

  return (
    <main style={styles.main}>
      <h1 style={styles.title}>マイプレイリスト</h1>

      {playlists.length === 0 ? (
        <div style={styles.empty}>
          <p>保存されたプレイリストがありません。</p>
          <Link to="/" style={styles.link}>
            プレイリストを生成する
          </Link>
        </div>
      ) : (
        <ul style={styles.list}>
          {playlists.map((playlist) => (
            <li key={playlist.id} style={styles.card}>
              <Link to={`/playlists/${playlist.id}`} style={styles.cardLink}>
                <h2 style={styles.cardTitle}>{playlist.name}</h2>
                <p style={styles.cardDate}>
                  {new Date(playlist.created_at).toLocaleDateString('ja-JP')}
                </p>
              </Link>
              <button
                onClick={() => handleDelete(playlist.id)}
                style={styles.deleteButton}
              >
                削除
              </button>
            </li>
          ))}
        </ul>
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
  message: {
    textAlign: 'center',
    padding: '60px 24px',
    color: '#6b7280',
  },
  empty: {
    textAlign: 'center',
    padding: '60px 0',
    color: '#6b7280',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    alignItems: 'center',
  },
  link: {
    color: '#1d4ed8',
    textDecoration: 'none',
    fontWeight: 'bold',
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  card: {
    backgroundColor: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    padding: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLink: {
    textDecoration: 'none',
    flex: 1,
  },
  cardTitle: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 'bold',
    color: '#111827',
  },
  cardDate: {
    margin: '4px 0 0',
    fontSize: '0.8rem',
    color: '#9ca3af',
  },
  deleteButton: {
    background: 'none',
    border: '1px solid #fca5a5',
    color: '#dc2626',
    borderRadius: '6px',
    padding: '6px 14px',
    cursor: 'pointer',
    fontSize: '0.85rem',
  },
};
