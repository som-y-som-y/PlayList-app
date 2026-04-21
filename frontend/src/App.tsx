// ブラウザのURLと画面を対応させるためのReact Router
import { BrowserRouter, Routes, Route } from 'react-router-dom';
// 状態（データの記憶）とマウント後の処理に使うReactの仕組み
import { useState, useEffect } from 'react';
// Supabaseの「ログイン中かどうか」のセッション型
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
// 各URLに表示するページコンポーネント
import HomePage from './pages/HomePage';
import MyPlaylistsPage from './pages/MyPlaylistsPage';
import PlaylistDetailPage from './pages/PlaylistDetailPage';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import Header from './components/Header';

/**
 * アプリ全体の入口コンポーネント。
 * - ログイン状態（session）をここで持ち、ヘッダーやページに渡す
 * - URLごとにどのページを出すかを Routes で定義する
 */
function App() {
  // null = 未ログイン、Session = ログイン中のユーザー情報など
  // Session 型か null のどちらか だけが入る
  const [session, setSession] = useState<Session | null>(null);

  // マウント時（ページリロード時）：Supabaseから現在のセッションを取得し、ログイン状態を更新
  useEffect(() => {
    // マウント時に確認
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    // ログイン・ログアウトなど認証状態が変わったときも都度 session を更新
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    // アンマウント時（コンポーネントが画面から消える）：リスナーを解除（メモリリーク防止）
    return () => listener.subscription.unsubscribe();
  }, []);

  return (
    // ここより下が「ルーティングの世界」。Link や useNavigate が使える
    <BrowserRouter>
      {/* どのページでも共通のヘッダー（session で表示切替） */}
      <Header session={session} />
      <Routes>
        <Route path="/" element={<HomePage session={session} />} />
        <Route path="/my-playlists" element={<MyPlaylistsPage session={session} />} />
        {/* :id はプレイリストIDが入る動的パラメータ */}
        <Route path="/playlists/:id" element={<PlaylistDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignUpPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
