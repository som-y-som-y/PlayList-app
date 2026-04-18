import { Link, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import styles from './Header.module.scss';

type Props = {
  session: Session | null;
};

export default function Header({ session }: Props) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.logo}>
        旅行プレイリスト
      </Link>
      <nav className={styles.nav}>
        {session ? (
          <>
            <Link to="/my-playlists" className={styles.navLink}>
              マイプレイリスト
            </Link>
            <button onClick={handleLogout} className={styles.btnOutline}>
              ログアウト
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={styles.navLink}>
              ログイン
            </Link>
            <Link to="/signup" className={styles.btnPrimary}>
              新規登録
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
