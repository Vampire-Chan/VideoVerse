
import { Router, Request, Response } from 'express';
import auth from '../middleware/auth';
import pool from '../db';

const router = Router();

// @route   GET /api/studio/my-videos
// @desc    Get all videos for the current user
// @access  Private
router.get('/my-videos', auth, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const userVideosRes = await pool.query(
      'SELECT v.*, (SELECT COUNT(*) FROM comments c WHERE c.video_id = v.id) as engagement, (SELECT COUNT(*) FROM video_reactions vr WHERE vr.video_id = v.id AND vr.type = \'like\') as likes, v.file_size, v.duration, v.width, v.height, v.format, v.video_url FROM videos v WHERE v.user_id = $1 ORDER BY v.created_at DESC',
      [userId]
    );

    res.json(userVideosRes.rows);
  } catch (err) {
    console.error('Error fetching user videos:', err);
    res.status(500).json({ message: 'Server error fetching videos' });
  }
});

// @route   GET /api/studio/analytics/:videoId
// @desc    Get detailed analytics for a specific video
// @access  Private
router.get('/analytics/:videoId', auth, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { videoId } = req.params;
  const { period = '7d' } = req.query;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    // Verify video ownership
    const videoCheck = await pool.query(
      'SELECT user_id FROM videos WHERE id = $1',
      [videoId]
    );

    if (videoCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Video not found' });
    }

    if (videoCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Calculate date range based on period
    let daysBack = 7;
    if (period === '24h') daysBack = 1;
    else if (period === '30d') daysBack = 30;
    else if (period === 'lifetime') daysBack = 365 * 10; // 10 years

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    // Get basic video stats
    const videoStatsQuery = `
      SELECT 
        v.views,
        v.duration,
        v.created_at,
        (SELECT COUNT(*) FROM video_reactions WHERE video_id = v.id AND type = 'like') as likes,
        (SELECT COUNT(*) FROM video_reactions WHERE video_id = v.id AND type = 'dislike') as dislikes,
        (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comments,
        (SELECT COUNT(*) FROM video_shares WHERE video_id = v.id) as shares
      FROM videos v
      WHERE v.id = $1
    `;

    const videoStats = await pool.query(videoStatsQuery, [videoId]);
    const stats = videoStats.rows[0];

    // Generate mock time-based data (in production, this would come from a views tracking table)
    const viewsOverTime = [];
    for (let i = daysBack - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      viewsOverTime.push({
        date: date.toISOString().split('T')[0],
        views: Math.floor(Math.random() * (stats.views / daysBack)) + 50,
        watchTime: Math.floor(Math.random() * 1200) + 500
      });
    }

    // Generate retention curve data
    const retentionCurve = [];
    for (let i = 0; i <= 100; i += 5) {
      let retention = 100;
      if (i < 10) retention = 100 - i * 2;
      else if (i < 50) retention = 80 - (i - 10) * 0.8;
      else retention = 48 - (i - 50) * 0.4;
      
      retentionCurve.push({
        percentage: i,
        retention: Math.max(retention, 20)
      });
    }

    // Generate peak viewing times
    const peakViewingTimes = [];
    for (let hour = 0; hour < 24; hour++) {
      let baseViews = Math.floor(stats.views / 24);
      // Peak hours typically 18-21
      if (hour >= 18 && hour <= 21) baseViews *= 2;
      else if (hour >= 12 && hour <= 17) baseViews *= 1.5;
      else if (hour >= 0 && hour <= 6) baseViews *= 0.3;
      
      peakViewingTimes.push({
        hour,
        views: Math.floor(baseViews + (Math.random() * baseViews * 0.3))
      });
    }

    // Calculate engagement metrics
    const totalEngagement = stats.likes + stats.dislikes + stats.comments + stats.shares;
    const engagementRate = stats.views > 0 ? parseFloat(((totalEngagement / stats.views) * 100).toFixed(2)) : 0;
    const avgWatchTime = stats.duration > 0 ? parseFloat((stats.duration * 0.6).toFixed(1)) : 0; // Mock: 60% avg watch
    const retentionRate = 68.5; // Mock value
    const clickThroughRate = 4.2; // Mock value

    // Mock demographics and traffic data
    const analytics = {
      videoId,
      views: stats.views || 0,
      likes: stats.likes || 0,
      dislikes: stats.dislikes || 0,
      comments: stats.comments || 0,
      shares: stats.shares || 0,
      watchTime: Math.floor((stats.views || 0) * (stats.duration || 0) * 0.6 / 60), // Total minutes
      avgWatchTime,
      engagementRate,
      clickThroughRate,
      retentionRate,
      subscribers: Math.floor((stats.views || 0) * 0.01), // Mock: 1% conversion
      trafficSources: {
        direct: 35,
        suggested: 42,
        search: 15,
        external: 5,
        playlist: 3
      },
      demographics: {
        age: {
          '13-17': 8,
          '18-24': 35,
          '25-34': 28,
          '35-44': 18,
          '45-54': 8,
          '55+': 3
        },
        gender: {
          'Male': 62,
          'Female': 35,
          'Other': 3
        },
        location: {
          'United States': 45,
          'United Kingdom': 12,
          'Canada': 8,
          'Australia': 6,
          'India': 15,
          'Other': 14
        }
      },
      deviceTypes: {
        desktop: 45,
        mobile: 48,
        tablet: 5,
        tv: 2
      },
      peakViewingTimes,
      viewsOverTime,
      retentionCurve,
      revenueEstimate: ((stats.views || 0) / 1000) * 2.5 // Mock: $2.5 CPM
    };

    res.json(analytics);
  } catch (err) {
    console.error('Error fetching video analytics:', err);
    res.status(500).json({ message: 'Server error fetching analytics' });
  }
});

export default router;
