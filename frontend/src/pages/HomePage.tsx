import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import type { Track } from '../types';
import styles from './HomePage.module.scss';

type Props = {
  session: Session | null;
};

// 生成した曲に YouTube URL を合成して扱うための型
type TrackWithYT = Track & { youtubeUrl: string | null };

const API = import.meta.env.VITE_API_BASE_URL as string;

export default function HomePage({ session }: Props) {
  console.log('session', session);
  const navigate = useNavigate();
  // 入力フォームで指定する旅行先（例: 沖縄）
  const [destination, setDestination] = useState('');
  // 入力フォームで指定する気分（例: さわやか）
  const [mood, setMood] = useState('');
  // 生成結果として表示する曲一覧（YouTube URL付き）
  const [tracks, setTracks] = useState<TrackWithYT[]>([]);
  // プレイリスト生成APIの実行中かどうか
  const [loading, setLoading] = useState(false);
  // プレイリスト保存APIの実行中かどうか
  const [saving, setSaving] = useState(false);
  // 画面に表示するエラーメッセージ
  const [error, setError] = useState('');
  // 現在再生中のYouTube動画ID（未再生なら null）
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    // フォーム送信時のページ再読み込みを止める
    e.preventDefault();
    // 新規生成開始時に前回結果をクリア
    setError('');
    setTracks([]);
    setActiveVideo(null);
    // 生成中フラグを立て、ボタン表示を「生成中...」にする
    setLoading(true);

    try {
      // 1) 旅行先と気分から楽曲候補を生成
      const genRes = await fetch(`${API}/api/playlists/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination, mood }),
      });
      console.log('genRes', genRes);
      if (!genRes.ok) throw new Error();
      const { tracks: rawTracks } = (await genRes.json()) as { tracks: Track[] };

      // 2) 各曲に対して YouTube 検索を行い URL を付与（並列実行で高速化）
      const tracksWithYT: TrackWithYT[] = await Promise.all(
        rawTracks.map(async (track) => {
          const ytRes = await fetch(`${API}/api/playlists/youtube/search`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: track.title, artist: track.artist }),
          });
          // YouTube検索が失敗した曲は URL を null にして返す
          const { youtubeUrl } = ytRes.ok
            ? ((await ytRes.json()) as { youtubeUrl: string | null })
            : { youtubeUrl: null };
          return { ...track, youtubeUrl };
        })
      );

      // 3) 画面に結果を反映
      setTracks(tracksWithYT);
    } catch {
      // 生成APIまたはYouTube検索で失敗した場合の共通エラー
      setError('プレイリストの生成に失敗しました。もう一度お試しください。');
    } finally {
      // 成功・失敗どちらでも生成中フラグを下げる
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!session) {
      // 未ログインなら保存前にログイン画面へ
      navigate('/login');
      return;
    }
    setSaving(true);
    try {
      // ログインユーザーとしてプレイリストを保存
      const res = await fetch(`${API}/api/playlists`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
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

  // YouTube URL から videoId を取り出して埋め込み再生に使う
  const getVideoId = (url: string) => url.match(/[?&]v=([^&]+)/)?.[1] ?? null;

  console.log('tracks', tracks);
  return (
    <main className={styles.page}>
      <div className={styles.hero}>
        <p className={styles.heroEyebrow}>AI Travel Playlist</p>
        <h1 className={styles.heroTitle}>
          旅の気分を<span>音楽</span>に変える
        </h1>
        <p className={styles.heroSub}>
          旅行先と気分を入力するだけで、AIがあなただけのプレイリストを生成します
        </p>
      </div>

      <div className={styles.formCard}>
        <form onSubmit={handleGenerate}>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label className={styles.label}>旅行先</label>
              <input
                className={styles.input}
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="例：沖縄、パリ、京都"
                required
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>気分</label>
              <input
                className={styles.input}
                type="text"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder="例：さわやか、ロマンティック"
                required
              />
            </div>
          </div>
          <div className={styles.formFooter}>
            <button type="submit" disabled={loading} className={styles.btnGenerate}>
              {loading ? <span className={styles.spinner} /> : '♪'}
              {loading ? '生成中...' : 'プレイリストを生成'}
            </button>
          </div>
        </form>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {tracks.length > 0 && (
        <div className={styles.results}>
          <div className={styles.resultsHeader}>
            <h2 className={styles.resultsTitle}>
              <span>{destination}</span>×<span>{mood}</span>
            </h2>
          </div>

          <ul className={styles.trackList}>
            {tracks.map((track, i) => {
              const videoId = track.youtubeUrl ? getVideoId(track.youtubeUrl) : null;
              const isActive = activeVideo === videoId;
              return (
                <li key={i} className={styles.trackItem}>
                  <div className={styles.trackRow}>
                    <span className={styles.trackNum}>{i + 1}</span>
                    <div className={styles.trackInfo}>
                      <p className={styles.trackTitle}>{track.title}</p>
                      <p className={styles.trackArtist}>{track.artist}</p>
                    </div>

                    {/* videoIdある時 */}
                    {videoId && (
                      <button
                        className={`${styles.playBtn} ${isActive ? styles.active : ''}`}
                        onClick={() => setActiveVideo(isActive ? null : videoId)}
                      >
                        {isActive ? '▪ 閉じる' : '▶ 再生'}
                      </button>
                    )}
                  </div>
                  {isActive && videoId && (
                    // 再生ボタンを押した曲だけ iframe プレイヤーを表示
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

          <div className={styles.saveRow}>
            <button onClick={handleSave} disabled={saving} className={styles.btnSave}>
              {saving ? '保存中...' : '✦ プレイリストを保存'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
