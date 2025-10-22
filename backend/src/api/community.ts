import express from "express";
import isAuthenticated from "../middleware/auth";
import { AuthenticatedRequest } from "../express.d";
import pool from "../db/index";
import multer from "multer";
import cloudinary from "../config/cloudinary";
import { UploadApiResponse } from "cloudinary";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Helper function to extract mentions from text
function extractMentions(text: string): string[] {
  const mentionRegex = /@(\w+)/g;
  const mentions: string[] = [];
  let match;
  while ((match = mentionRegex.exec(text)) !== null) {
    mentions.push(match[1]);
  }
  return [...new Set(mentions)]; // Remove duplicates
}

// Helper function to extract hashtags from text
function extractHashtags(text: string): string[] {
  const hashtagRegex = /#(\w+)/g;
  const hashtags: string[] = [];
  let match;
  while ((match = hashtagRegex.exec(text)) !== null) {
    hashtags.push(match[1].toLowerCase());
  }
  return [...new Set(hashtags)];
}

// Helper function to create mentions
async function createMentions(
  text: string,
  mentionedBy: number,
  entityType: string,
  entityId: number
) {
  const usernames = extractMentions(text);
  if (usernames.length === 0) return;

  const client = await pool.connect();
  try {
    for (const username of usernames) {
      const userResult = await client.query(
        "SELECT id FROM users WHERE username = $1",
        [username]
      );
      
      if (userResult.rows.length > 0) {
        await client.query(
          `INSERT INTO mentions (user_id, mentioned_by, entity_type, entity_id)
           VALUES ($1, $2, $3, $4)`,
          [userResult.rows[0].id, mentionedBy, entityType, entityId]
        );
      }
    }
  } finally {
    client.release();
  }
}

// Helper function to create hashtags
async function createHashtags(
  text: string,
  entityType: string,
  entityId: number
) {
  const tags = extractHashtags(text);
  if (tags.length === 0) return;

  const client = await pool.connect();
  try {
    for (const tag of tags) {
      // Upsert hashtag
      const hashtagResult = await client.query(
        `INSERT INTO hashtags (tag, usage_count)
         VALUES ($1, 1)
         ON CONFLICT (tag) DO UPDATE SET usage_count = hashtags.usage_count + 1
         RETURNING id`,
        [tag]
      );
      
      const hashtagId = hashtagResult.rows[0].id;
      
      // Create association
      await client.query(
        `INSERT INTO hashtag_associations (hashtag_id, entity_type, entity_id)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [hashtagId, entityType, entityId]
      );
    }
  } finally {
    client.release();
  }
}

// Get all posts with attachments, mentions, and hashtags
router.get("/posts", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        posts.*,
        users.username,
        users.avatar_url,
        COALESCE(
          json_agg(
            DISTINCT jsonb_build_object(
              'id', post_attachments.id,
              'type', post_attachments.type,
              'url', post_attachments.url,
              'thumbnail_url', post_attachments.thumbnail_url,
              'width', post_attachments.width,
              'height', post_attachments.height,
              'duration', post_attachments.duration,
              'size', post_attachments.size,
              'mime_type', post_attachments.mime_type,
              'order', post_attachments.order
            )
          ) FILTER (WHERE post_attachments.id IS NOT NULL), 
          '[]'
        ) as attachments,
        (SELECT json_build_object(
          'id', p.id,
          'content', p.content,
          'username', u.username,
          'avatar_url', u.avatar_url
        ) FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = posts.quoted_post_id) as quoted_post,
        (SELECT json_build_object(
          'id', v.id,
          'title', v.title,
          'thumbnail_url', v.thumbnail_url,
          'username', u.username
        ) FROM videos v JOIN users u ON v.user_id = u.id WHERE v.id = posts.quoted_video_id) as quoted_video
       FROM posts
       JOIN users ON posts.user_id = users.id
       LEFT JOIN post_attachments ON posts.id = post_attachments.post_id
       GROUP BY posts.id, users.username, users.avatar_url
       ORDER BY posts.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create a new post
router.post("/posts", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const { content } = req.body;
  const userId = req.user.id;

  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  try {
    const result = await pool.query(
      "INSERT INTO posts (user_id, content) VALUES ($1, $2) RETURNING *",
      [userId, content]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update a post
router.put("/posts/:id", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const postId = parseInt(req.params.id, 10);
  const { content } = req.body;
  const userId = req.user.id;

  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  try {
    const postResult = await pool.query("SELECT * FROM posts WHERE id = $1", [postId]);
    if (postResult.rows.length === 0) {
      return res.status(404).json({ error: "Post not found" });
    }

    const post = postResult.rows[0];
    if (post.user_id !== userId) {
      return res.status(403).json({ error: "You are not authorized to update this post" });
    }

    const result = await pool.query(
      "UPDATE posts SET content = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
      [content, postId]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete a post
router.delete("/posts/:id", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const postId = parseInt(req.params.id, 10);
  const userId = req.user.id;

  try {
    const postResult = await pool.query("SELECT * FROM posts WHERE id = $1", [postId]);
    if (postResult.rows.length === 0) {
      return res.status(404).json({ error: "Post not found" });
    }

    const post = postResult.rows[0];
    if (post.user_id !== userId) {
      return res.status(403).json({ error: "You are not authorized to delete this post" });
    }

    await pool.query("DELETE FROM posts WHERE id = $1", [postId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Like/unlike a post
router.post("/posts/:id/like", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const postId = parseInt(req.params.id, 10);
  const userId = req.user.id;

  try {
    const likeResult = await pool.query("SELECT * FROM post_likes WHERE post_id = $1 AND user_id = $2", [postId, userId]);

    if (likeResult.rows.length > 0) {
      // Unlike
      await pool.query("DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2", [postId, userId]);
      res.json({ message: "Post unliked" });
    } else {
      // Like
      await pool.query("INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)", [postId, userId]);
      res.json({ message: "Post liked" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get comments for a post
router.get("/posts/:id/comments", async (req, res) => {
  const postId = parseInt(req.params.id, 10);

  try {
    const result = await pool.query(
      `SELECT post_comments.*, users.username, users.avatar_url
       FROM post_comments
       JOIN users ON post_comments.user_id = users.id
       WHERE post_comments.post_id = $1
       ORDER BY post_comments.created_at DESC`,
      [postId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Add a comment to a post
router.post("/posts/:id/comments", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const postId = parseInt(req.params.id, 10);
  const { content, parent_comment_id } = req.body;
  const userId = req.user.id;

  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  try {
    const result = await pool.query(
      "INSERT INTO post_comments (post_id, user_id, content, parent_comment_id) VALUES ($1, $2, $3, $4) RETURNING *",
      [postId, userId, content, parent_comment_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update a comment on a post
router.put("/posts/:postId/comments/:commentId", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const postId = parseInt(req.params.postId, 10);
  const commentId = parseInt(req.params.commentId, 10);
  const { content } = req.body;
  const userId = req.user.id;

  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  try {
    const commentResult = await pool.query("SELECT * FROM post_comments WHERE id = $1 AND post_id = $2", [commentId, postId]);
    if (commentResult.rows.length === 0) {
      return res.status(404).json({ error: "Comment not found" });
    }

    const comment = commentResult.rows[0];
    if (comment.user_id !== userId) {
      return res.status(403).json({ error: "You are not authorized to update this comment" });
    }

    const result = await pool.query(
      "UPDATE post_comments SET content = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
      [content, commentId]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete a comment on a post
router.delete("/posts/:postId/comments/:commentId", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const postId = parseInt(req.params.postId, 10);
  const commentId = parseInt(req.params.commentId, 10);
  const userId = req.user.id;

  try {
    const commentResult = await pool.query("SELECT * FROM post_comments WHERE id = $1 AND post_id = $2", [commentId, postId]);
    if (commentResult.rows.length === 0) {
      return res.status(404).json({ error: "Comment not found" });
    }

    const comment = commentResult.rows[0];
    if (comment.user_id !== userId) {
      return res.status(403).json({ error: "You are not authorized to delete this comment" });
    }

    await pool.query("DELETE FROM post_comments WHERE id = $1", [commentId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;