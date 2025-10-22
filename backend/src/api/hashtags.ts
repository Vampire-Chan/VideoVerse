import { Router, Request, Response } from 'express';
import pool from '../db';

const router = Router();

// @route   GET /api/hashtags/trending
// @desc    Get trending hashtags
// @access  Public
router.get('/trending', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    
    const trendingTags = await pool.query(
      `SELECT 
        h.name,
        h.id,
        COUNT(vh.video_id) as count,
        MAX(v.created_at) as last_used
      FROM hashtags h
      LEFT JOIN video_hashtags vh ON h.id = vh.hashtag_id
      LEFT JOIN videos v ON vh.video_id = v.id
      WHERE v.created_at >= NOW() - INTERVAL '7 days'
      GROUP BY h.id, h.name
      ORDER BY count DESC, last_used DESC
      LIMIT $1`,
      [limit]
    );
    
    res.json(trendingTags.rows);
  } catch (err) {
    console.error('Error fetching trending hashtags:', err);
    res.status(500).json({ message: 'Server error fetching trending hashtags' });
  }
});

// @route   GET /api/hashtags/search?q=:query
// @desc    Search hashtags
// @access  Public
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q } = req.query;
    const limit = parseInt(req.query.limit as string) || 5;
    
    if (!q) {
      return res.status(400).json({ message: 'Search query required' });
    }

    const hashtags = await pool.query(
      `SELECT 
        h.name,
        h.id,
        COUNT(vh.video_id) as count
      FROM hashtags h
      LEFT JOIN video_hashtags vh ON h.id = vh.hashtag_id
      WHERE h.name ILIKE $1
      GROUP BY h.id, h.name
      ORDER BY count DESC
      LIMIT $2`,
      [`${q}%`, limit]
    );
    
    res.json(hashtags.rows);
  } catch (err) {
    console.error('Error searching hashtags:', err);
    res.status(500).json({ message: 'Server error searching hashtags' });
  }
});

// @route   GET /api/hashtags/:name/videos
// @desc    Get videos with specific hashtag
// @access  Public
router.get('/:name/videos', async (req: Request, res: Response) => {
  try {
    const { name } = req.params;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const videos = await pool.query(
      `SELECT 
        v.id,
        v.title,
        v.description,
        v.video_url,
        v.thumbnail_url,
        v.created_at,
        v.views,
        v.duration,
        v.is_short,
        u.username as uploader,
        u.avatar_url as uploader_avatar_url
      FROM videos v
      JOIN users u ON v.user_id = u.id
      JOIN video_hashtags vh ON v.id = vh.video_id
      JOIN hashtags h ON vh.hashtag_id = h.id
      WHERE h.name = $1
      ORDER BY v.created_at DESC
      LIMIT $2`,
      [name, limit]
    );
    
    res.json(videos.rows);
  } catch (err) {
    console.error('Error fetching videos by hashtag:', err);
    res.status(500).json({ message: 'Server error fetching videos' });
  }
});

export default router;
