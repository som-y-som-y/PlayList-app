import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import type { Playlist } from '../types';
import styles from '../styles/pages/MyPlaylistsPage.module.scss';

type Props = {
  session: Session | null;
};

const API = import.meta.env.VITE_API_BASE_URL as string;
const ITEMS_PER_PAGE = 5;

export default function MyPlaylistsPage({ session }: Props) {
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(playlists.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const pagedPlaylists = playlists.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  useEffect(() => {
    if (!session) { navigate('/login'); return; }
    const run = async () => {
      try {
        const res = await fetch(`${API}/api/playlists`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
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
    void run();
  }, [session, navigate]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);


  const handleDelete = async (id: string) => {
    if (!confirm('このプレイリストを削除しますか？')) return;
    try {
      const res = await fetch(`${API}/api/playlists/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session!.access_token}` },
      });
      if (!res.ok) throw new Error();
      setPlaylists((prevPlaylists) =>
        prevPlaylists.filter((playlist) => playlist.id !== id)
      );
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
          <div className={styles.emptyIcon}></div>
          <p>まだプレイリストが保存されていません</p>
          <Link to="/" className={styles.btnCreate}>
            最初のプレイリストを作成
          </Link>
        </div>
      ) : (
        <>
          <ul className={styles.list}>
            {pagedPlaylists.map((playlist, i) => (
            <li key={playlist.id} className={styles.card}>
              <span className={styles.cardIndex}>{String(startIndex + i + 1).padStart(2, '0')}</span>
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
          {playlists.length > ITEMS_PER_PAGE && (
            <div className={styles.pagination}>
              <button
                type="button"
                className={styles.pageButton}
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                前へ
              </button>
              <p className={styles.pageInfo}>
                {currentPage} / {totalPages}
              </p>
              <button
                type="button"
                className={styles.pageButton}
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                次へ
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );

}
