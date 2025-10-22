import express from "express";
import isAuthenticated from "../middleware/auth";
import { AuthenticatedRequest } from "../express.d";
import pool from "../db/index";

const router = express.Router();

// Get all playlists for a user
router.get("/user/:userId", async (req, res) => {
  const userId = parseInt(req.params.userId, 10);

  try {
    const result = await pool.query("SELECT * FROM playlists WHERE user_id = $1", [userId]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get a single playlist with its videos
router.get("/:id", async (req, res) => {
  const playlistId = parseInt(req.params.id, 10);

  try {
    const playlistResult = await pool.query("SELECT * FROM playlists WHERE id = $1", [playlistId]);
    if (playlistResult.rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    const videosResult = await pool.query(
      `SELECT videos.* FROM videos
       JOIN playlist_videos ON videos.id = playlist_videos.video_id
       WHERE playlist_videos.playlist_id = $1`,
      [playlistId]
    );

    const playlist = playlistResult.rows[0];
    playlist.videos = videosResult.rows;

    res.json(playlist);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create a new playlist
router.post("/", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const { name, description } = req.body;
  const userId = req.user.id;

  if (!name) {
    return res.status(400).json({ error: "Name is required" });
  }

  try {
    const result = await pool.query(
      "INSERT INTO playlists (user_id, name, description) VALUES ($1, $2, $3) RETURNING *",
      [userId, name, description]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update a playlist's details
router.put("/:id", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const playlistId = parseInt(req.params.id, 10);
  const { name, description } = req.body;
  const userId = req.user.id;

  try {
    const playlistResult = await pool.query("SELECT * FROM playlists WHERE id = $1", [playlistId]);
    if (playlistResult.rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (playlistResult.rows[0].user_id !== userId) {
      return res.status(403).json({ error: "You are not authorized to update this playlist" });
    }

    const result = await pool.query(
      "UPDATE playlists SET name = $1, description = $2 WHERE id = $3 RETURNING *",
      [name, description, playlistId]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete a playlist
router.delete("/:id", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const playlistId = parseInt(req.params.id, 10);
  const userId = req.user.id;

  try {
    const playlistResult = await pool.query("SELECT * FROM playlists WHERE id = $1", [playlistId]);
    if (playlistResult.rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (playlistResult.rows[0].user_id !== userId) {
      return res.status(403).json({ error: "You are not authorized to delete this playlist" });
    }

    await pool.query("DELETE FROM playlists WHERE id = $1", [playlistId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Add a video to a playlist
router.post("/:id/videos", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const playlistId = parseInt(req.params.id, 10);
  const { videoId } = req.body;
  const userId = req.user.id;

  try {
    const playlistResult = await pool.query("SELECT * FROM playlists WHERE id = $1", [playlistId]);
    if (playlistResult.rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (playlistResult.rows[0].user_id !== userId) {
      return res.status(403).json({ error: "You are not authorized to add videos to this playlist" });
    }

    const result = await pool.query(
      "INSERT INTO playlist_videos (playlist_id, video_id) VALUES ($1, $2) RETURNING *",
      [playlistId, videoId]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Remove a video from a playlist
router.delete("/:id/videos/:videoId", isAuthenticated, async (req: AuthenticatedRequest, res) => {
  const playlistId = parseInt(req.params.id, 10);
  const videoId = parseInt(req.params.videoId, 10);
  const userId = req.user.id;

  try {
    const playlistResult = await pool.query("SELECT * FROM playlists WHERE id = $1", [playlistId]);
    if (playlistResult.rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    if (playlistResult.rows[0].user_id !== userId) {
      return res.status(403).json({ error: "You are not authorized to remove videos from this playlist" });
    }

    await pool.query("DELETE FROM playlist_videos WHERE playlist_id = $1 AND video_id = $2", [playlistId, videoId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
