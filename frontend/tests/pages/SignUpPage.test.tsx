import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import SignUpPage from '../../src/pages/SignUpPage';

const mockNavigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockSignUp = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: mockSignUp,
    },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <SignUpPage />
    </MemoryRouter>
  );
}

describe('SignUpPage', () => {
  it('SU-01: フォームが表示される', () => {
    renderPage();
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'アカウントを作成' })).toBeInTheDocument();
  });

  it('SU-02: 登録成功でホームへ遷移する', async () => {
    mockSignUp.mockResolvedValue({ error: null });
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByPlaceholderText('you@example.com'), 'new@example.com');
    await user.type(screen.getByPlaceholderText('••••••••'), 'password123');
    await user.click(screen.getByRole('button', { name: 'アカウントを作成' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/'));
  });

  it('SU-03: 登録失敗でエラーメッセージが表示される', async () => {
    mockSignUp.mockResolvedValue({ error: { message: 'already registered' } });
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByPlaceholderText('you@example.com'), 'exists@example.com');
    await user.type(screen.getByPlaceholderText('••••••••'), 'password123');
    await user.click(screen.getByRole('button', { name: 'アカウントを作成' }));
    await waitFor(() =>
      expect(screen.getByText('登録に失敗しました。メールアドレスを確認してください。')).toBeInTheDocument()
    );
  });

  it('SU-04: 送信中はボタンが無効化され「登録中...」と表示される', async () => {
    mockSignUp.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByPlaceholderText('you@example.com'), 'new@example.com');
    await user.type(screen.getByPlaceholderText('••••••••'), 'password123');
    await user.click(screen.getByRole('button', { name: 'アカウントを作成' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '登録中...' })).toBeDisabled());
  });

  it('SU-05: ログインリンク（/login）が存在する', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'ログイン' })).toHaveAttribute('href', '/login');
  });
});
