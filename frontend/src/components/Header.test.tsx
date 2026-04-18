import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import Header from './Header';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: vi.fn(),
    },
  },
}));

describe('Header', () => {
  it('shows login and signup links when not logged in', () => {
    render(
      <MemoryRouter>
        <Header session={null} />
      </MemoryRouter>
    );
    expect(screen.getByText('ログイン')).toBeInTheDocument();
    expect(screen.getByText('新規登録')).toBeInTheDocument();
  });

  it('shows my playlists and logout when logged in', () => {
    const mockSession = {
      access_token: 'token',
      user: { id: 'user-1', email: 'test@example.com' },
    } as never;

    render(
      <MemoryRouter>
        <Header session={mockSession} />
      </MemoryRouter>
    );
    expect(screen.getByText('マイプレイリスト')).toBeInTheDocument();
    expect(screen.getByText('ログアウト')).toBeInTheDocument();
  });
});
