import { Router } from 'express';
import { generatePlaylist } from '../services/geminiService';
import { searchYouTubeUrl } from '../services/youtubeService';
import {
  savePlaylist,
  getPlaylists,
  getPlaylistById,
  deletePlaylist,
} from '../services/playlistService';
import { authMiddleware } from '../middleware/auth';
import type { AuthRequest } from '../middleware/auth';

const router = Router();

// 旅行先と気分をもとにGeminiを叩いてプレイリストを取得する
router.post('/generate', async (req, res) => {
  // フロントから送られてくる入力値（旅行先と気分）を受け取る
  const { destination, mood } = req.body as { destination?: string; mood?: string };

  // 必須項目が不足している場合は 400 Bad Request を返す
  if (!destination || !mood) {
    res.status(400).json({ error: 'destination and mood are required' });
    return;
  }

  try {
    // Gemini サービスでプレイリスト（曲配列）を生成
    const tracks = await generatePlaylist(destination, mood);
    // 生成結果を JSON で返す
    res.json({ tracks });
  } catch (error) {
    console.error('POST /api/playlists/generate failed:', error);
    // 生成処理で例外が出た場合は 500 Internal Server Error
    res.status(500).json({ error: 'Failed to generate playlist' });
  }
});

// アーティスト名/曲名からyoutubeを叩く
router.post('/youtube/search', async (req, res) => {
  const { title, artist } = req.body as { title?: string; artist?: string };

  if (!title || !artist) {
    res.status(400).json({ error: 'title and artist are required' });
    return;
  }

  try {
    const youtubeUrl = await searchYouTubeUrl(title, artist);
    res.json({ youtubeUrl });
  } catch {
    res.status(500).json({ error: 'Failed to search YouTube' });
  }
});

// プレイリストの保存
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  // フロントから送られた保存対象データを取り出す
  const { destination, mood, tracks } = req.body as {
    destination?: string;
    mood?: string;
    tracks?: { title: string; artist: string; youtube_url: string | null }[];
  };

  // 必須項目が1つでも欠けている場合は保存せず 400 を返す
  if (!destination || !mood || !tracks) {
    res.status(400).json({ error: 'destination, mood, and tracks are required' });
    return;
  }

  try {
    // 認証ユーザーに紐づけてプレイリストを保存し、作成IDを返す
    const id = await savePlaylist(req.userId!, destination, mood, tracks);
    res.status(201).json({ id });
  } catch {
    // DB保存などで失敗した場合は 500 を返す
    res.status(500).json({ error: 'Failed to save playlist' });
  }
});

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const playlists = await getPlaylists(req.userId!);
    res.json({ playlists });
  } catch {
    res.status(500).json({ error: 'Failed to fetch playlists' });
  }
});

router.get('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const id = req.params['id'] as string;
  try {
    const playlist = await getPlaylistById(id, req.userId!);
    res.json({ playlist });
  } catch {
    res.status(500).json({ error: 'Failed to fetch playlist' });
  }
});

// プレイリストの削除
router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const id = req.params['id'] as string;
  try {
    await deletePlaylist(id, req.userId!);
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Failed to delete playlist' });
  }
});

export default router;
