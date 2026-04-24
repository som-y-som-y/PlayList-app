import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import HomePage from '../../pages/HomePage';

const mockNavigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockSession = {
  access_token: 'test-token',
  user: { id: 'user-1', email: 'test@example.com' },
} as unknown as Session;

const RAW_TRACKS = [
  { title: '夏の終わり', artist: 'Artist A' },
  { title: 'Blue Sky', artist: 'Artist B' },
];

function renderPage(session: Session | null = null) {
  return render(
    <MemoryRouter>
      <HomePage session={session} />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  globalThis.fetch = vi.fn();
});

describe('HomePage', () => {
  describe('HP-01: フォーム表示', () => {
    it('旅行先・気分の入力フィールドと生成ボタンが表示される', () => {
      renderPage();
      expect(screen.getByPlaceholderText('例：沖縄、パリ、京都')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('例：さわやか、ロマンティック')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'プレイリストを生成' })).toBeInTheDocument();
    });
  });

  describe('プレイリスト生成', () => {
    it('HP-02: 生成成功でトラックリストが表示される', async () => {
      const user = userEvent.setup();
      (globalThis.fetch as Mock)
        .mockResolvedValueOnce({ ok: true, json: async () => ({ tracks: RAW_TRACKS }) })
        .mockResolvedValueOnce({ ok: true, json: async () => ({ youtubeUrl: 'https://www.youtube.com/watch?v=abc123' }) })
        .mockResolvedValueOnce({ ok: false });

      renderPage();
      await user.type(screen.getByPlaceholderText('例：沖縄、パリ、京都'), '沖縄');
      await user.type(screen.getByPlaceholderText('例：さわやか、ロマンティック'), 'さわやか');
      await user.click(screen.getByRole('button', { name: 'プレイリストを生成' }));

      await waitFor(() => {
        expect(screen.getByText('夏の終わり')).toBeInTheDocument();
        expect(screen.getByText('Blue Sky')).toBeInTheDocument();
      });
    });

    it('HP-03: 生成中はボタンが無効化され「生成中...」と表示される', async () => {
      const user = userEvent.setup();
      (globalThis.fetch as Mock).mockReturnValueOnce(new Promise(() => {}));

      renderPage();
      await user.type(screen.getByPlaceholderText('例：沖縄、パリ、京都'), '沖縄');
      await user.type(screen.getByPlaceholderText('例：さわやか、ロマンティック'), 'さわやか');
      await user.click(screen.getByRole('button', { name: 'プレイリストを生成' }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: '生成中...' })).toBeDisabled();
      });
    });

    it('HP-04: 生成 API エラー時にエラーメッセージが表示される', async () => {
      const user = userEvent.setup();
      (globalThis.fetch as Mock).mockResolvedValueOnce({ ok: false });

      renderPage();
      await user.type(screen.getByPlaceholderText('例：沖縄、パリ、京都'), '沖縄');
      await user.type(screen.getByPlaceholderText('例：さわやか、ロマンティック'), 'さわやか');
      await user.click(screen.getByRole('button', { name: 'プレイリストを生成' }));

      await waitFor(() => {
        expect(screen.getByText('プレイリストの生成に失敗しました。もう一度お試しください。')).toBeInTheDocument();
      });
    });

    it('HP-05: YouTube URL がないトラックは再生ボタンが表示されない', async () => {
      const user = userEvent.setup();
      (globalThis.fetch as Mock)
        .mockResolvedValueOnce({ ok: true, json: async () => ({ tracks: [RAW_TRACKS[0]] }) })
        .mockResolvedValueOnce({ ok: false });

      renderPage();
      await user.type(screen.getByPlaceholderText('例：沖縄、パリ、京都'), '沖縄');
      await user.type(screen.getByPlaceholderText('例：さわやか、ロマンティック'), 'さわやか');
      await user.click(screen.getByRole('button', { name: 'プレイリストを生成' }));

      await waitFor(() => expect(screen.getByText('夏の終わり')).toBeInTheDocument());
      expect(screen.queryByRole('button', { name: '▶ 再生' })).not.toBeInTheDocument();
    });
  });

  describe('YouTube 再生', () => {
    async function renderWithTracks() {
      const user = userEvent.setup();
      (globalThis.fetch as Mock)
        .mockResolvedValueOnce({ ok: true, json: async () => ({ tracks: RAW_TRACKS }) })
        .mockResolvedValueOnce({ ok: true, json: async () => ({ youtubeUrl: 'https://www.youtube.com/watch?v=abc123' }) })
        .mockResolvedValueOnce({ ok: true, json: async () => ({ youtubeUrl: 'https://www.youtube.com/watch?v=xyz789' }) });

      renderPage();
      await user.type(screen.getByPlaceholderText('例：沖縄、パリ、京都'), '沖縄');
      await user.type(screen.getByPlaceholderText('例：さわやか、ロマンティック'), 'さわやか');
      await user.click(screen.getByRole('button', { name: 'プレイリストを生成' }));
      await waitFor(() => expect(screen.getAllByRole('button', { name: '▶ 再生' })).toHaveLength(2));
      return user;
    }

    it('HP-06: 再生ボタン押下で対象トラックの iframe が表示される', async () => {
      const user = await renderWithTracks();
      await user.click(screen.getAllByRole('button', { name: '▶ 再生' })[0]);
      expect(screen.getByTitle('夏の終わり')).toBeInTheDocument();
    });

    it('HP-07: 別トラックを再生すると前の iframe が消える', async () => {
      const user = await renderWithTracks();
      const [play1, play2] = screen.getAllByRole('button', { name: '▶ 再生' });
      await user.click(play1);
      expect(screen.getByTitle('夏の終わり')).toBeInTheDocument();
      await user.click(play2);
      expect(screen.queryByTitle('夏の終わり')).not.toBeInTheDocument();
      expect(screen.getByTitle('Blue Sky')).toBeInTheDocument();
    });

    it('HP-08: 同じ再生ボタンを再押下すると iframe が閉じる', async () => {
      const user = await renderWithTracks();
      await user.click(screen.getAllByRole('button', { name: '▶ 再生' })[0]);
      expect(screen.getByTitle('夏の終わり')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: '▪ 閉じる' }));
      expect(screen.queryByTitle('夏の終わり')).not.toBeInTheDocument();
    });
  });

  describe('保存フロー', () => {
    async function renderWithTracksAndSession(session: Session | null) {
      const user = userEvent.setup();
      (globalThis.fetch as Mock)
        .mockResolvedValueOnce({ ok: true, json: async () => ({ tracks: RAW_TRACKS }) })
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({ ok: false });

      renderPage(session);
      await user.type(screen.getByPlaceholderText('例：沖縄、パリ、京都'), '沖縄');
      await user.type(screen.getByPlaceholderText('例：さわやか、ロマンティック'), 'さわやか');
      await user.click(screen.getByRole('button', { name: 'プレイリストを生成' }));
      await waitFor(() => expect(screen.getByText('夏の終わり')).toBeInTheDocument());
      return user;
    }

    it('HP-09: 未ログイン時に保存ボタン押下で /login へリダイレクト', async () => {
      const user = await renderWithTracksAndSession(null);
      await user.click(screen.getByRole('button', { name: 'プレイリストを保存' }));
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });

    it('HP-10: 保存成功で /my-playlists へ遷移する', async () => {
      const user = await renderWithTracksAndSession(mockSession);
      (globalThis.fetch as Mock).mockResolvedValueOnce({ ok: true, json: async () => ({}) });
      await user.click(screen.getByRole('button', { name: 'プレイリストを保存' }));
      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/my-playlists'));
    });

    it('HP-11: 保存 API エラー時にエラーメッセージが表示される', async () => {
      const user = await renderWithTracksAndSession(mockSession);
      (globalThis.fetch as Mock).mockResolvedValueOnce({ ok: false });
      await user.click(screen.getByRole('button', { name: 'プレイリストを保存' }));
      await waitFor(() => expect(screen.getByText('保存に失敗しました。')).toBeInTheDocument());
    });
  });
});
