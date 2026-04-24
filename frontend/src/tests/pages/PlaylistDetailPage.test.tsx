import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';
import PlaylistDetailPage from '../../pages/PlaylistDetailPage';

const mockNavigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockGetSession = vi.hoisted(() => vi.fn());
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: mockGetSession,
    },
  },
}));

const mockSession = {
  access_token: 'test-token',
  user: { id: 'user-1', email: 'test@example.com' },
};

const mockPlaylist = {
  id: 'playlist-1',
  name: '沖縄×さわやか',
  destination: '沖縄',
  mood: 'さわやか',
  created_at: '2024-01-15T00:00:00.000Z',
  tracks: [
    { id: 't1', title: 'Song B', artist: 'Artist B', youtube_url: null, order: 2 },
    { id: 't2', title: 'Song A', artist: 'Artist A', youtube_url: 'https://www.youtube.com/watch?v=abc123', order: 1 },
  ],
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/playlists/playlist-1']}>
      <Routes>
        <Route path="/playlists/:id" element={<PlaylistDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  globalThis.fetch = vi.fn();
});

describe('PlaylistDetailPage', () => {
  it('PD-01: 未ログイン時に /login へリダイレクトされる', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } });
    renderPage();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/login'));
  });

  it('PD-02: プレイリスト詳細（名前・旅行先・気分）が表示される', async () => {
    mockGetSession.mockResolvedValue({ data: { session: mockSession } });
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlist: mockPlaylist }),
    });

    renderPage();
    await waitFor(() => expect(screen.getByText('沖縄×さわやか')).toBeInTheDocument());
    expect(screen.getAllByText(/沖縄/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/さわやか/).length).toBeGreaterThan(0);
  });

  it('PD-03: トラックが order 昇順にソートされて表示される', async () => {
    mockGetSession.mockResolvedValue({ data: { session: mockSession } });
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlist: mockPlaylist }),
    });

    renderPage();
    await waitFor(() => expect(screen.getByText('Song A')).toBeInTheDocument());

    const listItems = screen.getAllByRole('listitem');
    expect(listItems[0]).toHaveTextContent('Song A');
    expect(listItems[1]).toHaveTextContent('Song B');
  });

  it('PD-04: 再生ボタン押下で対象トラックの iframe が表示される', async () => {
    mockGetSession.mockResolvedValue({ data: { session: mockSession } });
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlist: mockPlaylist }),
    });

    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole('button', { name: '▶ 再生' })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: '▶ 再生' }));
    expect(screen.getByTitle('Song A')).toBeInTheDocument();
  });

  it('PD-05: youtube_url がないトラックは再生ボタンが非表示', async () => {
    mockGetSession.mockResolvedValue({ data: { session: mockSession } });
    const noUrlPlaylist = {
      ...mockPlaylist,
      tracks: [{ id: 't1', title: 'Song B', artist: 'Artist B', youtube_url: null, order: 1 }],
    };
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlist: noUrlPlaylist }),
    });

    renderPage();
    await waitFor(() => expect(screen.getByText('Song B')).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: '▶ 再生' })).not.toBeInTheDocument();
  });

  it('PD-06: 「← マイプレイリストへ」リンクの href が /my-playlists である', async () => {
    mockGetSession.mockResolvedValue({ data: { session: mockSession } });
    (globalThis.fetch as Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ playlist: mockPlaylist }),
    });

    renderPage();
    await waitFor(() => expect(screen.getByRole('link', { name: /マイプレイリストへ/ })).toBeInTheDocument());
    expect(screen.getByRole('link', { name: /マイプレイリストへ/ })).toHaveAttribute('href', '/my-playlists');
  });

  it('PD-07: フェッチ失敗時にエラーメッセージが表示される', async () => {
    mockGetSession.mockResolvedValue({ data: { session: mockSession } });
    (globalThis.fetch as Mock).mockResolvedValue({ ok: false });

    renderPage();
    await waitFor(() =>
      expect(screen.getByText('プレイリストの取得に失敗しました。')).toBeInTheDocument()
    );
  });
});
