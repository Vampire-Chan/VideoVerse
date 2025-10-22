import { Router, Request, Response } from 'express';
import multer from 'multer';
import cloudinary from '../config/cloudinary';
import auth from '../middleware/auth';
import { videoAuth } from '../middleware/videoAuth';
import jwt from 'jsonwebtoken';
import pool from '../db';
import { Server } from 'socket.io'; // Import Server from socket.io
import ffmpeg from 'fluent-ffmpeg';
import { Readable } from 'stream';

export default (io: Server) => {
  const router = Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Helper function to extract video metadata
const extractVideoMetadata = (buffer: Buffer): Promise<{
  duration: number;
  width: number;
  height: number;
  quality: string;
  fileSize: number;
}> => {
  return new Promise((resolve, reject) => {
    const stream = Readable.from(buffer);
    
    ffmpeg(stream)
      .ffprobe((err, metadata) => {
        if (err) {
          reject(err);
          return;
        }

        const videoStream = metadata.streams.find(s => s.codec_type === 'video');
        if (!videoStream) {
          reject(new Error('No video stream found'));
          return;
        }

        const duration = Math.floor(metadata.format.duration || 0);
        const width = videoStream.width || 0;
        const height = videoStream.height || 0;
        const fileSize = metadata.format.size || buffer.length;
        
        // Determine quality based on height
        let quality = 'SD';
        if (height >= 4320) quality = '8K';
        else if (height >= 2160) quality = '4K';
        else if (height >= 1440) quality = '2K';
        else if (height >= 1080) quality = '1080p';
        else if (height >= 720) quality = '720p';
        else if (height >= 480) quality = '480p';
        else if (height >= 360) quality = '360p';
        else quality = '240p';

        resolve({ duration, width, height, quality, fileSize });
      });
  });
};

// @route   POST /api/videos/upload
// @desc    Upload a video
// @access  Private
router.post('/upload', auth, upload.single('video'), async (req: Request, res: Response) => {
  const { title, description, duration, width, height, fileSize, isShort } = req.body;

  if (!req.file) {
    return res.status(400).json({ message: 'No video file uploaded' });
  }

  if (!title || !description) {
    return res.status(400).json({ message: 'Title and description are required' });
  }

  try {
    let videoMetadata;
    let isShortVideo = false;

    // Try to use client-provided metadata first
    if (duration && width && height) {
      console.log('Using client-provided video metadata');
      const videoHeight = parseInt(height);
      const videoWidth = parseInt(width);
      const videoDuration = parseInt(duration);
      
      // Determine quality based on height
      let quality = 'SD';
      if (videoHeight >= 4320) quality = '8K';
      else if (videoHeight >= 2160) quality = '4K';
      else if (videoHeight >= 1440) quality = '2K';
      else if (videoHeight >= 1080) quality = '1080p';
      else if (videoHeight >= 720) quality = '720p';
      else if (videoHeight >= 480) quality = '480p';
      else if (videoHeight >= 360) quality = '360p';
      else quality = '240p';

      videoMetadata = {
        duration: videoDuration,
        width: videoWidth,
        height: videoHeight,
        quality,
        fileSize: parseInt(fileSize) || req.file.size
      };

      // Use client-provided isShort flag, or calculate it
      // Short: portrait/square (height >= width) AND duration <= 180 seconds (3 mins)
      if (isShort !== undefined) {
        isShortVideo = isShort === 'true' || isShort === true;
      } else {
        const isPortrait = videoHeight >= videoWidth;
        const isShortDuration = videoDuration <= 180;
        isShortVideo = isPortrait && isShortDuration;
      }
    } else {
      // Fallback to ffmpeg extraction (if available)
      console.log('Client metadata not provided, attempting ffmpeg extraction...');
      try {
        videoMetadata = await extractVideoMetadata(req.file.buffer);
        console.log('Video metadata extracted via ffmpeg:', videoMetadata);
        
        // Calculate isShort from extracted metadata
        const isPortrait = videoMetadata.height >= videoMetadata.width;
        const isShortDuration = videoMetadata.duration <= 180;
        isShortVideo = isPortrait && isShortDuration;
      } catch (ffmpegError) {
        console.warn('ffmpeg metadata extraction failed, using defaults:', ffmpegError);
        // Use default values if ffmpeg fails
        videoMetadata = {
          duration: 0,
          width: 1920,
          height: 1080,
          quality: 'HD',
          fileSize: req.file.size
        };
        isShortVideo = false; // Default to regular video if we can't determine
      }
    }

    console.log('Video type determined:', isShortVideo ? 'Short' : 'Regular Video');

    // Upload video to Cloudinary
    const videoUploadResult = await cloudinary.uploader.upload_stream(
      { resource_type: 'video', eager: [{ width: 1920, height: 1080, crop: 'limit' }] },
      async (error, result) => {
        if (error) {
          console.error('Cloudinary video upload error:', error);
          return res.status(500).json({ message: 'Video upload failed' });
        }
        if (!result) {
          return res.status(500).json({ message: 'Video upload failed, no result from Cloudinary' });
        }

        const videoUrl = result.secure_url;
        const thumbnailUrl = result.thumbnail_url || result.secure_url.replace(/\.mp4$/, '.jpg');
        const format = result.format;

        // Save video metadata to database using our extracted metadata
        const newVideo = await pool.query(
          'INSERT INTO videos (user_id, title, description, video_url, thumbnail_url, file_size, duration, width, height, format, quality, is_short) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *',
          [
            req.user?.id, 
            title, 
            description, 
            videoUrl, 
            thumbnailUrl, 
            videoMetadata.fileSize, 
            videoMetadata.duration, 
            videoMetadata.width, 
            videoMetadata.height, 
            format,
            videoMetadata.quality,
            isShortVideo
          ]
        );

        const uploadedVideo = newVideo.rows[0];

        // Get all users who are watching the uploader
        const watchers = await pool.query(
          'SELECT watcher_id FROM watchers WHERE watched_id = $1',
          [req.user?.id]
        );

        // Create a notification for each watcher
        for (const watcher of watchers.rows) {
          // Get the uploader's username from the full user object since JWT tokens only contain ID
          const uploaderResult = await pool.query(
            'SELECT username FROM users WHERE id = $1', 
            [req.user?.id]
          );
          const uploaderUsername = uploaderResult.rows[0]?.username || 'Unknown User';
          
          await pool.query(
            'INSERT INTO notifications (user_id, sender_id, type, message, related_entity_id, related_entity_type) VALUES ($1, $2, $3, $4, $5, $6)',
            [watcher.watcher_id, req.user?.id, 'NEW_VIDEO', `New video from ${uploaderUsername}: ${uploadedVideo.title}`, uploadedVideo.id, 'video']
          );
        }

        res.status(201).json(uploadedVideo);
      }
    ).end(req.file.buffer);

  } catch (err) {
    console.error('Server error during video upload:', err);
    res.status(500).json({ message: 'Server error during video upload' });
  }
});

// @route   GET /api/videos
// @desc    Get all videos
// @access  Public
router.get('/', async (req: Request, res: Response) => {
  try {
    const allVideos = await pool.query(
      'SELECT v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.created_at, v.views, u.username as uploader, u.avatar_url as uploader_avatar_url FROM videos v JOIN users u ON v.user_id = u.id ORDER BY v.created_at DESC'
    );
    res.json(allVideos.rows);
  } catch (err) {
    console.error('Error fetching videos:', err);
    res.status(500).json({ message: 'Server error fetching videos' });
  }
});

// @route   GET /api/videos/search?q=:query
// @desc    Search videos by title or description
// @access  Public
router.get('/search', async (req: Request, res: Response) => {
  const { q } = req.query;
  if (!q) {
    return res.status(400).json({ message: 'Search query is required' });
  }
  try {
    const searchResults = await pool.query(
      'SELECT v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.created_at, v.views, u.username as uploader, u.avatar_url as uploader_avatar_url FROM videos v JOIN users u ON v.user_id = u.id WHERE v.title ILIKE $1 OR v.description ILIKE $1 ORDER BY v.created_at DESC',
      [`%${q}%`]
    );
    res.json(searchResults.rows);
  } catch (err) {
    console.error('Error searching videos:', err);
    res.status(500).json({ message: 'Server error searching videos' });
  }
});

// @route   GET /api/videos/suggestions?q=:query
// @desc    Get video search suggestions by title
// @access  Public
router.get('/suggestions', async (req: Request, res: Response) => {
  const { q } = req.query;
  if (!q) {
    return res.status(400).json({ message: 'Search query is required' });
  }
  try {
    const suggestions = await pool.query(
      'SELECT id, title FROM videos WHERE title ILIKE $1 ORDER BY created_at DESC LIMIT 5',
      [`%${q}%`]
    );
    res.json(suggestions.rows);
  } catch (err) {
    console.error('Error fetching search suggestions:', err);
    res.status(500).json({ message: 'Server error fetching suggestions' });
  }
});

// @route   GET /api/videos/trending
// @desc    Get trending videos (e.g., by views in the last 7 days)
// @access  Public
router.get('/trending', async (req: Request, res: Response) => {
  try {
    const trendingVideos = await pool.query(
      `SELECT
        v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.created_at, v.views,
        u.username as uploader, u.avatar_url as uploader_avatar_url
       FROM videos v
       JOIN users u ON v.user_id = u.id
       WHERE v.created_at >= NOW() - INTERVAL '7 days'
       ORDER BY v.views DESC
       LIMIT 20`
    );
    res.json(trendingVideos.rows);
  } catch (err) {
    console.error('Error fetching trending videos:', err);
    res.status(500).json({ message: 'Server error fetching trending videos' });
  }
});

// @route   GET /api/videos/shorts
// @desc    Get short videos
// @access  Public
router.get('/shorts', async (req: Request, res: Response) => {
  try {
    const shortVideos = await pool.query(
      `SELECT
        v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.created_at, v.views,
        u.username as uploader, u.avatar_url as uploader_avatar_url
       FROM videos v
       JOIN users u ON v.user_id = u.id
       WHERE v.is_short = TRUE
       ORDER BY v.created_at DESC
       LIMIT 20`
    );
    res.json(shortVideos.rows);
  } catch (err) {
    console.error('Error fetching short videos:', err);
    res.status(500).json({ message: 'Server error fetching short videos' });
  }
});

// @route   GET /api/videos/recommended
// @desc    Get recommended videos using X-inspired algorithm
// @access  Public (better if authenticated for personalization)
router.get('/recommended', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id; // Optional user ID for personalization
    const limit = parseInt(req.query.limit as string) || 20;
    
    // X-inspired recommendation algorithm:
    // 1. Mix of high engagement videos (likes, comments, shares)
    // 2. New/fresh content from smaller channels (discovery)
    // 3. Trending videos (high views recently)
    // 4. Diversity of creators (not just popular ones)
    
    const recommendedVideos = await pool.query(
      `WITH video_metrics AS (
        SELECT 
          v.id,
          v.title,
          v.description,
          v.video_url,
          v.thumbnail_url,
          v.created_at,
          v.views,
          v.duration,
          v.is_short,
          u.id as user_id,
          u.username as uploader,
          u.avatar_url as uploader_avatar_url,
          u.is_creator,
          -- Engagement score: likes + comments*2 + shares*3
          COALESCE(COUNT(DISTINCT CASE WHEN vr.type = 'like' THEN vr.id END), 0) as likes,
          COALESCE(COUNT(DISTINCT c.id), 0) as comments,
          COALESCE(v.views, 0) as view_count,
          -- Calculate engagement rate
          CASE 
            WHEN v.views > 0 
            THEN (
              COALESCE(COUNT(DISTINCT CASE WHEN vr.type = 'like' THEN vr.id END), 0) +
              COALESCE(COUNT(DISTINCT c.id), 0) * 2
            )::float / v.views
            ELSE 0
          END as engagement_rate,
          -- Freshness score (newer = higher)
          EXTRACT(EPOCH FROM (NOW() - v.created_at)) / 3600 as hours_old,
          -- Channel size (smaller channels get boost for discovery)
          COALESCE(COUNT(DISTINCT v2.id), 0) as channel_video_count
        FROM videos v
        JOIN users u ON v.user_id = u.id
        LEFT JOIN video_reactions vr ON v.id = vr.video_id
        LEFT JOIN comments c ON v.id = c.video_id
        LEFT JOIN videos v2 ON u.id = v2.user_id
        WHERE v.created_at >= NOW() - INTERVAL '90 days'  -- Focus on recent content
        GROUP BY v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.created_at, 
                 v.views, v.duration, v.is_short, u.id, u.username, u.avatar_url, u.is_creator
      ),
      scored_videos AS (
        SELECT 
          *,
          -- X-inspired scoring formula
          (
            -- Engagement component (40% weight)
            (engagement_rate * 1000 * 0.4) +
            
            -- View velocity component (30% weight) - views per hour
            (CASE 
              WHEN hours_old > 0 
              THEN (view_count::float / hours_old) * 0.3
              ELSE 0 
            END) +
            
            -- Freshness boost (20% weight) - decay over time
            (CASE 
              WHEN hours_old < 24 THEN 100 * 0.2  -- <24h: full boost
              WHEN hours_old < 168 THEN 50 * 0.2  -- <7d: half boost
              ELSE 10 * 0.2  -- older: minimal boost
            END) +
            
            -- Discovery boost for smaller channels (10% weight)
            (CASE 
              WHEN channel_video_count < 10 THEN 50 * 0.1  -- New channels
              WHEN channel_video_count < 50 THEN 20 * 0.1  -- Growing channels
              ELSE 5 * 0.1  -- Established channels
            END) +
            
            -- Absolute engagement boost (bonus)
            (likes * 0.5 + comments * 1.0)
            
          ) as recommendation_score
        FROM video_metrics
      )
      SELECT 
        id, title, description, video_url, thumbnail_url, created_at, views, 
        duration, is_short, uploader, uploader_avatar_url, is_creator,
        likes, comments, engagement_rate, recommendation_score
      FROM scored_videos
      WHERE views > 0  -- Only show videos with at least 1 view
      ORDER BY 
        -- Add some randomization to prevent always showing the same top videos
        (recommendation_score * (0.7 + random() * 0.3)) DESC,
        created_at DESC
      LIMIT $1`,
      [limit]
    );
    
    res.json(recommendedVideos.rows);
  } catch (err) {
    console.error('Error fetching recommended videos:', err);
    res.status(500).json({ message: 'Server error fetching recommendations' });
  }
});

// @route   GET /api/videos/:id
// @desc    Get single video details
// @access  Public
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const video = await pool.query(
      `SELECT
        v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.created_at, v.user_id,
        u.username as uploader, u.avatar_url as uploader_avatar_url, u.is_creator,
        COUNT(CASE WHEN vr.type = 'like' THEN 1 END) AS likes,
        COUNT(CASE WHEN vr.type = 'dislike' THEN 1 END) AS dislikes
      FROM videos v
      JOIN users u ON v.user_id = u.id
      LEFT JOIN video_reactions vr ON v.id = vr.video_id
      WHERE v.id = $1
      GROUP BY v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.created_at, v.user_id, u.username, u.avatar_url, u.is_creator`,
      [id]
    );
    if (video.rows.length === 0) {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.json(video.rows[0]);
  } catch (err) {
    console.error('Error fetching video by ID:', err);
    res.status(500).json({ message: 'Server error fetching video' });
  }
});

// @route   POST /api/videos/:id/view
// @desc    Increment video view count and emit real-time update
// @access  Public (or Private if tracking logged-in user views)
router.post('/:id/view', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    // Increment view count in DB
    const updatedVideo = await pool.query(
      'UPDATE videos SET views = views + 1 WHERE id = $1 RETURNING id, views',
      [id]
    );

    if (updatedVideo.rows.length === 0) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const newViewCount = updatedVideo.rows[0].views;

    // Emit real-time update to all clients in the video's room
    io.to(id).emit('video:viewCountUpdate', { videoId: id, views: newViewCount });

    res.status(200).json({ videoId: id, views: newViewCount });
  } catch (err) {
    console.error('Error incrementing video view count:', err);
    res.status(500).json({ message: 'Server error incrementing view count' });
  }
});

// Helper function to get current likes and dislikes for a video
const getVideoReactionCounts = async (videoId: string) => {
  const result = await pool.query(
    `SELECT
      COUNT(CASE WHEN type = 'like' THEN 1 END) AS likes,
      COUNT(CASE WHEN type = 'dislike' THEN 1 END) AS dislikes
    FROM video_reactions
    WHERE video_id = $1`,
    [videoId]
  );
  return result.rows[0];
};

// @route   POST /api/videos/:id/like
// @desc    Like a video
// @access  Private
router.post('/:id/like', auth, async (req: Request, res: Response) => {
  const { id } = req.params; // video_id
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    // Check if user has already reacted to this video
    const existingReaction = await pool.query(
      'SELECT type FROM video_reactions WHERE video_id = $1 AND user_id = $2',
      [id, userId]
    );

    if (existingReaction.rows.length > 0) {
      const reactionType = existingReaction.rows[0].type;
      if (reactionType === 'like') {
        // Already liked, so unlike (delete reaction)
        await pool.query(
          'DELETE FROM video_reactions WHERE video_id = $1 AND user_id = $2',
          [id, userId]
        );
      } else {
        // Was disliked, now like (update reaction)
        await pool.query(
          `UPDATE video_reactions SET type = 'like' WHERE video_id = $1 AND user_id = $2`,
          [id, userId]
        );
      }
    } else {
      // No existing reaction, so add like
      await pool.query(
        `INSERT INTO video_reactions (video_id, user_id, type) VALUES ($1, $2, 'like')`,
        [id, userId]
      );
    }

    const { likes, dislikes } = await getVideoReactionCounts(id);
    io.to(id).emit('video:reactionUpdate', { videoId: id, likes: parseInt(likes), dislikes: parseInt(dislikes) });

    res.status(200).json({ message: 'Reaction updated', likes: parseInt(likes), dislikes: parseInt(dislikes) });
  } catch (err) {
    console.error('Error liking video:', err);
    res.status(500).json({ message: 'Server error liking video' });
  }
});

// @route   POST /api/videos/:id/dislike
// @desc    Dislike a video
// @access  Private
router.post('/:id/dislike', auth, async (req: Request, res: Response) => {
  const { id } = req.params; // video_id
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    // Check if user has already reacted to this video
    const existingReaction = await pool.query(
      'SELECT type FROM video_reactions WHERE video_id = $1 AND user_id = $2',
      [id, userId]
    );

    if (existingReaction.rows.length > 0) {
      const reactionType = existingReaction.rows[0].type;
      if (reactionType === 'dislike') {
        // Already disliked, so undislike (delete reaction)
        await pool.query(
          'DELETE FROM video_reactions WHERE video_id = $1 AND user_id = $2',
          [id, userId]
        );
      } else {
        // Was liked, now dislike (update reaction)
        await pool.query(
          `UPDATE video_reactions SET type = 'dislike' WHERE video_id = $1 AND user_id = $2`,
          [id, userId]
        );
      }
    } else {
      // No existing reaction, so add dislike
      await pool.query(
        `INSERT INTO video_reactions (video_id, user_id, type) VALUES ($1, $2, 'dislike')`,
        [id, userId]
      );
    }

    const { likes, dislikes } = await getVideoReactionCounts(id);
    io.to(id).emit('video:reactionUpdate', { videoId: id, likes: parseInt(likes), dislikes: parseInt(dislikes) });

    res.status(200).json({ message: 'Reaction updated', likes: parseInt(likes), dislikes: parseInt(dislikes) });
  } catch (err) {
    console.error('Error disliking video:', err);
    res.status(500).json({ message: 'Server error disliking video' });
  }
});

// @route   PUT /api/videos/:id
// @desc    Update video metadata
// @access  Private (Owner only)
router.put('/:id', auth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, description, visibility, category } = req.body;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    // Check if video exists and belongs to the user
    const videoCheck = await pool.query('SELECT user_id FROM videos WHERE id = $1', [id]);
    if (videoCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Video not found' });
    }
    if (videoCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden: You do not own this video' });
    }

    const updateVideo = await pool.query(
      'UPDATE videos SET title = $1, description = $2, visibility = $3, category = $4 WHERE id = $5 RETURNING * ',
      [title, description, visibility, category, id]
    );

    res.json(updateVideo.rows[0]);
  } catch (err) {
    console.error('Error updating video:', err);
    res.status(500).json({ message: 'Server error updating video' });
  }
});

// @route   DELETE /api/videos/:id
// @desc    Delete a video
// @access  Private (Owner only)
router.delete('/:id', auth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    // Check if video exists and belongs to the user
    const videoCheck = await pool.query('SELECT user_id, video_url FROM videos WHERE id = $1', [id]);
    if (videoCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Video not found' });
    }
    if (videoCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden: You do not own this video' });
    }

    // Optionally delete from Cloudinary as well (requires Cloudinary public_id)
    // For now, just delete from DB
    await pool.query('DELETE FROM videos WHERE id = $1', [id]);

    res.json({ message: 'Video deleted successfully' });
  } catch (err) {
    console.error('Error deleting video:', err);
    res.status(500).json({ message: 'Server error deleting video' });
  }
});

// @route   GET /api/videos/:id/comments
// @desc    Get all comments for a video
// @access  Public
router.get('/:id/comments', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const videoComments = await pool.query(
      'SELECT c.id, c.text, c.created_at, c.parent_id, u.username as author, u.avatar_url as author_avatar_url FROM comments c JOIN users u ON c.user_id = u.id WHERE c.video_id = $1 ORDER BY c.created_at DESC',
      [id]
    );
    res.json(videoComments.rows);
  } catch (err) {
    console.error('Error fetching comments:', err);
    res.status(500).json({ message: 'Server error fetching comments' });
  }
});

// @route   POST /api/videos/:id/comments
// @desc    Add a comment to a video
// @access  Private
router.post('/:id/comments', auth, async (req: Request, res: Response) => {
  const { id } = req.params; // video_id
  const { text, parent_id } = req.body; // Get parent_id from body
  const userId = req.user?.id;

  if (!text) {
    return res.status(400).json({ message: 'Comment text is required' });
  }
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const newCommentRes = await pool.query(
      'INSERT INTO comments (user_id, video_id, text, parent_id) VALUES ($1, $2, $3, $4) RETURNING id, user_id, video_id, text, created_at, parent_id',
      [userId, id, text, parent_id]
    );

    const newComment = newCommentRes.rows[0];

    // Fetch author details for the new comment
    const authorRes = await pool.query(
      'SELECT username as author, avatar_url as author_avatar_url FROM users WHERE id = $1',
      [newComment.user_id]
    );

    const fullComment = {
      ...newComment,
      author: authorRes.rows[0].author,
      author_avatar_url: authorRes.rows[0].author_avatar_url,
    };

    // Handle @mentions
    const mentionRegex = /@([a-zA-Z0-9_]+)/g;
    let match;
    const mentionedUsernames: string[] = [];

    while ((match = mentionRegex.exec(text)) !== null) {
      mentionedUsernames.push(match[1]);
    }

    if (mentionedUsernames.length > 0) {
      const mentionedUsers = await pool.query(
        'SELECT id, username FROM users WHERE username = ANY($1::text[])',
        [mentionedUsernames]
      );

      for (const mentionedUser of mentionedUsers.rows) {
        await pool.query(
          'INSERT INTO notifications (user_id, sender_id, type, message, related_entity_id, related_entity_type) VALUES ($1, $2, $3, $4, $5, $6)',
          [mentionedUser.id, userId, 'MENTION', `@${authorRes.rows[0].author} mentioned you in a comment on ${fullComment.video_id}`, fullComment.id, 'comment']
        );
        // Optionally, emit a real-time notification to the mentioned user if they are online
        // io.to(mentionedUser.id).emit('notification', { message: `@${authorRes.rows[0].author} mentioned you...` });
      }
    }

    io.to(id).emit('newComment', fullComment); // Emit to clients in the video room

    // Get updated comment count and emit
    const commentCountRes = await pool.query(
      'SELECT COUNT(*) as count FROM comments WHERE video_id = $1',
      [id]
    );
    const commentCount = parseInt(commentCountRes.rows[0].count);
    io.to(id).emit('video:commentCountUpdate', { videoId: id, commentCount });

    res.status(201).json(fullComment);
  } catch (err) {
    console.error('Error adding comment:', err);
    res.status(500).json({ message: 'Server error adding comment' });
  }
});

  // @route   PUT /api/videos/comments/:id
  // @desc    Edit a comment
  // @access  Private (Owner only)
  router.put('/comments/:id', auth, async (req: Request, res: Response) => {
    const { id } = req.params;
    const { text } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
      const commentCheck = await pool.query('SELECT user_id FROM comments WHERE id = $1', [id]);
      if (commentCheck.rows.length === 0) {
        return res.status(404).json({ message: 'Comment not found' });
      }
      if (commentCheck.rows[0].user_id !== userId) {
        return res.status(403).json({ message: 'Forbidden: You do not own this comment' });
      }

      const updatedComment = await pool.query(
        'UPDATE comments SET text = $1 WHERE id = $2 RETURNING *',
        [text, id]
      );

      res.json(updatedComment.rows[0]);
    } catch (err) {
      console.error('Error editing comment:', err);
      res.status(500).json({ message: 'Server error editing comment' });
    }
  });

  // @route   DELETE /api/videos/comments/:id
  // @desc    Delete a comment
  // @access  Private (Owner only)
  router.delete('/comments/:id', auth, async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
      const commentCheck = await pool.query('SELECT user_id, video_id FROM comments WHERE id = $1', [id]);
      if (commentCheck.rows.length === 0) {
        return res.status(404).json({ message: 'Comment not found' });
      }
      if (commentCheck.rows[0].user_id !== userId) {
        return res.status(403).json({ message: 'Forbidden: You do not own this comment' });
      }

      const videoId = commentCheck.rows[0].video_id;

      await pool.query('DELETE FROM comments WHERE id = $1', [id]);
      
      // Get updated comment count and emit
      const commentCountRes = await pool.query(
        'SELECT COUNT(*) as count FROM comments WHERE video_id = $1',
        [videoId]
      );
      const commentCount = parseInt(commentCountRes.rows[0].count);
      io.to(videoId.toString()).emit('video:commentCountUpdate', { videoId, commentCount });
      
      res.json({ message: 'Comment deleted successfully' });
    } catch (err) {
      console.error('Error deleting comment:', err);
      res.status(500).json({ message: 'Server error deleting comment' });
    }
  });

  

  // @route   GET /api/videos/:id/signed-url
  // @desc    Generate a time-limited signed URL for video access
  // @access  Private
  router.get('/:id/signed-url', auth, async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
      // Verify the video exists
      const video = await pool.query(
        `SELECT v.id, v.video_url, v.user_id
         FROM videos v 
         WHERE v.id = $1`,
        [id]
      );

      if (video.rows.length === 0) {
        return res.status(404).json({ message: 'Video not found' });
      }

      const videoInfo = video.rows[0];
      
      // Increment view count in DB for analytics
      await pool.query(
        'UPDATE videos SET views = views + 1 WHERE id = $1',
        [id]
      );

      // In a real implementation with Cloudinary, you could generate a signed URL
      // For this demo, we'll return the video URL directly but in practice you'd
      // generate a short-lived signed URL
      const signedUrl = videoInfo.video_url;
      
      res.json({ signedUrl });
    } catch (err) {
      console.error('Error generating signed URL:', err);
      res.status(500).json({ message: 'Server error generating signed URL' });
    }
  });

  return router;
};
