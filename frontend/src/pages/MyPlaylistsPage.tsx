import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import type { Playlist } from '../types';
import styles from './MyPlaylistsPage.module.scss';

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
    if (!session) { navigate('/login'); return; }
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

  if (loading) return <p className={styles.message}>読み込み中...</p>;

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>マイプレイリスト</h1>
        <p className={styles.subtitle}>{playlists.length}件のプレイリストが保存されています</p>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {playlists.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>♪</div>
          <p>まだプレイリストが保存されていません</p>
          <Link to="/" className={styles.btnCreate}>
            最初のプレイリストを作成
          </Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {playlists.map((playlist, i) => (
            <li key={playlist.id} className={styles.card}>
              <span className={styles.cardIndex}>{String(i + 1).padStart(2, '0')}</span>
              <Link to={`/playlists/${playlist.id}`} className={styles.cardBody}>
                <p className={styles.cardName}>{playlist.name}</p>
                <div className={styles.cardMeta}>
                  <span className={styles.cardDate}>
                    {new Date(playlist.created_at).toLocaleDateString('ja-JP')}
                  </span>
                  <span className={styles.cardBadge}>5曲</span>
                </div>
              </Link>
              <button onClick={() => handleDelete(playlist.id)} className={styles.btnDelete}>
                削除
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
