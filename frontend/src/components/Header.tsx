import { Link, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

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
    <header style={styles.header}>
      <Link to="/" style={styles.logo}>
        旅行プレイリスト
      </Link>
      <nav style={styles.nav}>
        {session ? (
          <>
            <Link to="/my-playlists" style={styles.link}>
              マイプレイリスト
            </Link>
            <button onClick={handleLogout} style={styles.button}>
              ログアウト
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={styles.link}>
              ログイン
            </Link>
            <Link to="/signup" style={styles.link}>
              新規登録
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 24px',
    borderBottom: '1px solid #e5e7eb',
    backgroundColor: '#fff',
  },
  logo: {
    fontWeight: 'bold',
    fontSize: '1.1rem',
    textDecoration: 'none',
    color: '#1d4ed8',
  },
  nav: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center',
  },
  link: {
    textDecoration: 'none',
    color: '#374151',
    fontSize: '0.9rem',
  },
  button: {
    background: 'none',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    padding: '4px 12px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    color: '#374151',
  },
};
