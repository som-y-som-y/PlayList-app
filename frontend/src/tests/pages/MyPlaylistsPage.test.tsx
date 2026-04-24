import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mock } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import MyPlaylistsPage from '../../pages/MyPlaylistsPage';

const mockNavigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockSession = {
  access_token: 'test-token',
  user: { id: 'user-1', email: 'test@example.com' },
} as unknown as Session;

function makePlaylists(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `pl-${i}`,
    name: `Playlist ${i + 1}`,
    destination: '沖縄',
    mood: 'さわやか',
    created_at: '2024-01-01T00:00:00.000Z',
    tracks: [],
  }));
}

function renderPage(session: Session | null) {
  return render(
    <MemoryRouter>
      <MyPlaylistsPage session={session} />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  globalThis.fetch = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MyPlaylistsPage', () => {
  it('MP-01: 未ログイン時に /login へリダイレクトされる', async () => {
    renderPage(null);
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/login'));
  });

  it('MP-02: 取得したプレイリストが一覧表示される', async () => {
    const playlists = makePlaylists(2);
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlists }),
    });

    renderPage(mockSession);
    await waitFor(() => expect(screen.getByText('Playlist 1')).toBeInTheDocument());
    expect(screen.getByText('Playlist 2')).toBeInTheDocument();
  });

  it('MP-03: プレイリスト件数が正しく表示される', async () => {
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlists: makePlaylists(3) }),
    });

    renderPage(mockSession);
    await waitFor(() =>
      expect(screen.getByText('3件のプレイリストが保存されています')).toBeInTheDocument()
    );
  });

  it('MP-04: 0 件時に「最初のプレイリストを作成」リンクが表示される', async () => {
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlists: [] }),
    });

    renderPage(mockSession);
    await waitFor(() =>
      expect(screen.getByRole('link', { name: '最初のプレイリストを作成' })).toBeInTheDocument()
    );
  });

  it('MP-05: 削除確認 OK → 削除 API が呼ばれ一覧から消える', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const playlists = makePlaylists(2);
    (globalThis.fetch as Mock)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ playlists }) })
      .mockResolvedValueOnce({ ok: true });

    const user = userEvent.setup();
    renderPage(mockSession);
    await waitFor(() => expect(screen.getByText('Playlist 1')).toBeInTheDocument());

    await user.click(screen.getAllByRole('button', { name: '削除' })[0]);

    await waitFor(() => expect(screen.queryByText('Playlist 1')).not.toBeInTheDocument());
    expect(screen.getByText('Playlist 2')).toBeInTheDocument();
  });

  it('MP-06: 削除確認キャンセル → 削除されない', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const playlists = makePlaylists(2);
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlists }),
    });

    const user = userEvent.setup();
    renderPage(mockSession);
    await waitFor(() => expect(screen.getByText('Playlist 1')).toBeInTheDocument());

    await user.click(screen.getAllByRole('button', { name: '削除' })[0]);

    expect(screen.getByText('Playlist 1')).toBeInTheDocument();
    const fetchCalls = (globalThis.fetch as Mock).mock.calls;
    expect(fetchCalls.every((args) => args[1]?.method !== 'DELETE')).toBe(true);
  });

  describe('ページネーション', () => {
    it('MP-07/MP-08: 6 件以上でページ 1 は「前へ」disabled・「次へ」enabled、次ページは逆転する', async () => {
      (globalThis.fetch as Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ playlists: makePlaylists(6) }),
      });

      const user = userEvent.setup();
      renderPage(mockSession);
      await waitFor(() => expect(screen.getByText('Playlist 1')).toBeInTheDocument());

      expect(screen.getByRole('button', { name: '前へ' })).toBeDisabled();
      expect(screen.getByRole('button', { name: '次へ' })).not.toBeDisabled();

      await user.click(screen.getByRole('button', { name: '次へ' }));

      await waitFor(() => expect(screen.getByText('Playlist 6')).toBeInTheDocument());
      expect(screen.getByRole('button', { name: '前へ' })).not.toBeDisabled();
      expect(screen.getByRole('button', { name: '次へ' })).toBeDisabled();
    });
  });

  it('MP-09: フェッチ失敗時にエラーメッセージが表示される', async () => {
    (globalThis.fetch as Mock).mockResolvedValue({ ok: false });

    renderPage(mockSession);
    await waitFor(() =>
      expect(screen.getByText('プレイリストの取得に失敗しました。')).toBeInTheDocument()
    );
  });
});
