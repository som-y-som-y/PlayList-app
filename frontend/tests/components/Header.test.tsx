import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Header from '../../src/components/Header';

const mockNavigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockSignOut = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: mockSignOut,
    },
  },
}));

const mockSession = {
  access_token: 'token',
  user: { id: 'user-1', email: 'test@example.com' },
} as never;

beforeEach(() => {
  vi.clearAllMocks();
});

function renderHeader(session: typeof mockSession | null) {
  return render(
    <MemoryRouter>
      <Header session={session} />
    </MemoryRouter>
  );
}

describe('Header', () => {
  it('H-01: 未ログイン時にログイン・新規登録リンクが表示される', () => {
    renderHeader(null);
    expect(screen.getByRole('link', { name: 'ログイン' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '新規登録' })).toBeInTheDocument();
  });

  it('H-02: ログイン済み時にマイプレイリスト・ログアウトボタンが表示される', () => {
    renderHeader(mockSession);
    expect(screen.getByRole('link', { name: 'マイプレイリスト' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ログアウト' })).toBeInTheDocument();
  });

  it('H-03: ログアウトボタン押下で signOut が呼ばれる', async () => {
    mockSignOut.mockResolvedValue({});
    const user = userEvent.setup();
    renderHeader(mockSession);
    await user.click(screen.getByRole('button', { name: 'ログアウト' }));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
  });

  it('H-04: ログアウト後にホームへ遷移する', async () => {
    mockSignOut.mockResolvedValue({});
    const user = userEvent.setup();
    renderHeader(mockSession);
    await user.click(screen.getByRole('button', { name: 'ログアウト' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/'));
  });

  it('H-05: ロゴリンクの href が / である', () => {
    renderHeader(null);
    expect(screen.getByRole('link', { name: /PlayList/i })).toHaveAttribute('href', '/');
  });
});
