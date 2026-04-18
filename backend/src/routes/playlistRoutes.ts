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

router.post('/generate', async (req, res) => {
  const { destination, mood } = req.body as { destination?: string; mood?: string };

  if (!destination || !mood) {
    res.status(400).json({ error: 'destination and mood are required' });
    return;
  }

  try {
    const tracks = await generatePlaylist(destination, mood);
    res.json({ tracks });
  } catch {
    res.status(500).json({ error: 'Failed to generate playlist' });
  }
});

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

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  const { destination, mood, tracks } = req.body as {
    destination?: string;
    mood?: string;
    tracks?: { title: string; artist: string; youtube_url: string | null }[];
  };

  if (!destination || !mood || !tracks) {
    res.status(400).json({ error: 'destination, mood, and tracks are required' });
    return;
  }

  try {
    const id = await savePlaylist(req.userId!, destination, mood, tracks);
    res.status(201).json({ id });
  } catch {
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
