import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner, Dropdown } from 'react-bootstrap';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import VideoActionButtons from '../components/VideoActionButtons';
import CustomVideoControls from '../components/CustomVideoControls';
import styles from './WatchPage.module.css';
import { io } from 'socket.io-client';
import { parseMentionsForMarkdown } from '../utils/mentionParser';
import WatchPageSkeleton from '../components/WatchPageSkeleton';
import { getAvatarPlaceholder } from '../utils/placeholderGenerator';
import SaveToPlaylistButton from '../components/SaveToPlaylistButton';
import TextInputWithAutocomplete from '../components/TextInputWithAutocomplete';

// Define interfaces
interface Comment {
  id: number;
  text: string;
  user_id: number;
  username?: string;
  author?: string;
  avatar_url?: string;
  author_avatar_url?: string;
  created_at: string;
  parent_id: number | null;
  replies?: Comment[];
}

interface Video {
  id: number;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url?: string;
  user_id: number;
  uploader: string;
  uploader_avatar_url?: string;
  is_creator: boolean;
  is_admin: boolean;
  created_at: string;
  views: number;
}



const buildCommentTree = (flatComments: Comment[], parentId: number | null = null): Comment[] => {
  const comments: Comment[] = [];
  for (const comment of flatComments) {
    if (comment.parent_id === parentId) {
      const replies = buildCommentTree(flatComments, comment.id);
      comments.push({ 
        ...comment, 
        username: comment.username || comment.author || 'Anonymous',
        avatar_url: comment.avatar_url || comment.author_avatar_url,
        replies 
      });
    }
  }
  return comments.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
};

const WatchPage = () => {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [video, setVideo] = useState<Video | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [isWatching, setIsWatching] = useState(false);
  const [views, setViews] = useState(0);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Video player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [relatedVideos, setRelatedVideos] = useState<Video[]>([]);
  const viewCountedRef = useRef(false); // Track if view has been counted
  
  // Theater mode and PiP state
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isPiPSupported, setIsPiPSupported] = useState(false);

  // Check PiP support on mount
  useEffect(() => {
    if (document.pictureInPictureEnabled) {
      setIsPiPSupported(true);
    }
  }, []);

  useEffect(() => {
    const socket = io('http://localhost:3000');
    
    // Join the video room for real-time updates
    socket.emit('join', id);
    
    // Listen for new comments
    socket.on('newComment', (newComment: Comment) => {
      setComments(prev => buildCommentTree([...prev.flat(), newComment]));
    });
    
    // Listen for like/dislike updates
    socket.on('video:reactionUpdate', (data: { videoId: string, likes: number, dislikes: number }) => {
      if (data.videoId === id) {
        setLikes(data.likes);
        setDislikes(data.dislikes);
      }
    });
    
    // Listen for view count updates
    socket.on('video:viewCountUpdate', (data: { videoId: string, views: number }) => {
      if (data.videoId === id) {
        setViews(data.views);
      }
    });
    
    // Listen for comment count updates
    socket.on('video:commentCountUpdate', (data: { videoId: string, commentCount: number }) => {
      if (data.videoId === id) {
        // The comment count is derived from the comments array length
        // This event helps us know when to refetch if needed
      }
    });
    
    return () => { 
      socket.emit('leave', id);
      socket.disconnect(); 
    };
  }, [id]);

  useEffect(() => {
    const fetchVideoData = async () => {
      try {
        setLoading(true);
        const [videoRes, commentsRes, recommendedRes] = await Promise.all([
          api.get(`/videos/${id}`),
          api.get(`/videos/${id}/comments`),
          api.get('/videos/recommended?limit=15')
        ]);
        setVideo(videoRes.data);
        setViews(videoRes.data.views || 0);
        setLikes(videoRes.data.likes || 0);
        setDislikes(videoRes.data.dislikes || 0);
        setComments(buildCommentTree(commentsRes.data));
        
        // Filter out current video from recommended videos
        const filtered = recommendedRes.data.filter((v: Video) => v.id !== parseInt(id || '0'));
        setRelatedVideos(filtered.slice(0, 10));
        
        if (currentUser) {
          const watchStatusRes = await api.get(`/users/${videoRes.data.user_id}/is-watching`);
          setIsWatching(watchStatusRes.data.isWatching);
        }
      } catch (err) {
        console.error('Error fetching video data:', err);
        setError('Failed to load video data.');
      } finally {
        setLoading(false);
      }
    };
    fetchVideoData();
  }, [id, currentUser]);

  const handleCommentSubmit = async (text: string, parentId: number | null) => {
    if (!currentUser) return setError('You must be logged in to comment.');
    if (text.length > 2000) return setError('Comment cannot exceed 2000 characters.');
    if (!text.trim()) return;
    
    setIsSubmittingComment(true);
    try {
      await api.post<Comment>(`/videos/${id}/comments`, { text, parent_id: parentId });
      if (!parentId) setNewCommentText('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit comment.');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleLike = async () => {
    if (!currentUser) return;
    try { await api.post(`/videos/${id}/like`); } catch (err) { console.error(err); }
  };

  const handleDislike = async () => {
    if (!currentUser) return;
    try { await api.post(`/videos/${id}/dislike`); } catch (err) { console.error(err); }
  };

  const handleWatchToggle = async () => {
    if (!video || !currentUser) return;
    try {
      await api.post(`/users/${video.user_id}/${isWatching ? 'unwatch' : 'watch'}`);
      setIsWatching(!isWatching);
    } catch (err) { console.error(err); }
  };

  const formatCommentTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffSeconds < 60) return 'just now';
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  // Video controls handlers
  const handlePlayPause = useCallback(() => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        
        // Count view when video starts playing for the first time
        if (!viewCountedRef.current && id) {
          viewCountedRef.current = true;
          api.post(`/videos/${id}/view`).catch(err => {
            console.error('Error counting view:', err);
          });
        }
      } else {
        videoRef.current.pause();
      }
      setIsPlaying(!videoRef.current.paused);
    }
  }, [videoRef, id]);

  const handleVolumeChange = (newVolume: number) => {
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
    }
  };

  const handleSeek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);  // Update state immediately for UI responsiveness
    }
  };

  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const handleToggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      setIsFullscreen(false);
    } else {
      if (videoRef.current?.parentElement) {
        videoRef.current.parentElement.requestFullscreen();
        setIsFullscreen(true);
      }
    }
  };

  const handleToggleTheaterMode = () => {
    setIsTheaterMode(prev => !prev);
  };

  const handleTogglePiP = async () => {
    if (!videoRef.current) return;
    
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (error) {
      console.error('PiP error:', error);
    }
  };

  // Handle fullscreen change event
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleMouseMove = () => {
    setControlsVisible(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    // Only hide controls if not seeking and playing
    if (!isSeeking && isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => setControlsVisible(false), 3000);
    }
  };

  const handleMouseEnterVideo = () => {
    setControlsVisible(true);
  };

  const handleMouseLeaveVideo = () => {
    // Only hide controls when mouse leaves AND not seeking
    if (!isSeeking) {
      setControlsVisible(false);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    }
  };

  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const timeUpdate = () => {
      if (!isSeeking) {
        setCurrentTime(videoElement.currentTime);
      }
    };

    const durationChange = () => setDuration(videoElement.duration);
    const playEvent = () => setIsPlaying(true);
    const pauseEvent = () => setIsPlaying(false);
    
    // Auto-exit theater mode when video ends
    const videoEnded = () => {
      if (isTheaterMode) {
        setIsTheaterMode(false);
      }
    };

    videoElement.addEventListener('timeupdate', timeUpdate);
    videoElement.addEventListener('durationchange', durationChange);
    videoElement.addEventListener('play', playEvent);
    videoElement.addEventListener('pause', pauseEvent);
    videoElement.addEventListener('loadedmetadata', durationChange);
    videoElement.addEventListener('ended', videoEnded);

    return () => {
      videoElement.removeEventListener('timeupdate', timeUpdate);
      videoElement.removeEventListener('durationchange', durationChange);
      videoElement.removeEventListener('play', playEvent);
      videoElement.removeEventListener('pause', pauseEvent);
      videoElement.removeEventListener('loadedmetadata', durationChange);
      videoElement.removeEventListener('ended', videoEnded);
    };
  }, [video, isSeeking, isTheaterMode]);

  const CommentItem: React.FC<{ comment: Comment }> = ({ comment }) => {
    const [showReply, setShowReply] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(comment.text);
    const [showUserCard, setShowUserCard] = useState(false);

    const handleReplySubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!replyText.trim()) return;
      handleCommentSubmit(replyText, comment.id);
      setShowReply(false);
      setReplyText('');
    };

    const handleEdit = async () => {
      try {
        await api.put(`/videos/comments/${comment.id}`, { text: editText });
        comment.text = editText;
        setIsEditing(false);
      } catch (err) {
        console.error('Failed to edit comment', err);
      }
    };

    const handleDelete = async () => {
      if (!window.confirm('Delete this comment?')) return;
      try {
        await api.delete(`/videos/comments/${comment.id}`);
        setComments(prev => prev.filter(c => c.id !== comment.id));
      } catch (err) {
        console.error('Failed to delete comment', err);
      }
    };

    const handleReport = () => {
      alert('Comment reported to moderators');
    };

    return (
      <div className={styles.commentItem}>
        <div 
          className={styles.commentAvatarWrapper}
          onMouseEnter={() => setShowUserCard(true)}
          onMouseLeave={() => setShowUserCard(false)}
        >
          <Link to={`/profile/${comment.username}`}>
            <img
              src={comment.avatar_url || getAvatarPlaceholder(comment.username || 'User')}
              alt={`${comment.username}'s Avatar`}
              className={`rounded-circle ${styles.commentAvatar}`}
            />
          </Link>
          {showUserCard && (
            <div className={styles.userCard}>
              <img
                src={comment.avatar_url || getAvatarPlaceholder(comment.username || 'User')}
                alt={comment.username}
                className={styles.userCardAvatar}
              />
              <h6>{comment.username}</h6>
              <Link to={`/profile/${comment.username}`} className="btn btn-sm btn-primary">
                View Profile
              </Link>
            </div>
          )}
        </div>
        <div className={styles.commentContent}>
          <div className="d-flex justify-content-between align-items-start">
            <div>
              <Link to={`/profile/${comment.username}`} className={styles.commentAuthor}>
                {comment.username}
              </Link>
              <span className={styles.commentTime}>{formatCommentTime(comment.created_at)}</span>
            </div>
            <Dropdown align="end">
              <Dropdown.Toggle as="button" className={styles.commentMenuButton}>
                <i className="bi bi-three-dots-vertical"></i>
              </Dropdown.Toggle>
              <Dropdown.Menu>
                {currentUser && currentUser.username === comment.username && (
                  <>
                    <Dropdown.Item onClick={() => setIsEditing(true)}>
                      <i className="bi bi-pencil me-2"></i>Edit
                    </Dropdown.Item>
                    <Dropdown.Item onClick={handleDelete} className="text-danger">
                      <i className="bi bi-trash me-2"></i>Delete
                    </Dropdown.Item>
                    <Dropdown.Divider />
                  </>
                )}
                <Dropdown.Item onClick={handleReport}>
                  <i className="bi bi-flag me-2"></i>Report
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
          {isEditing ? (
            <div className="mt-2">
              <TextInputWithAutocomplete
                value={editText}
                onChange={setEditText}
                placeholder="Edit comment... Use @mention or #hashtag"
                as="textarea"
                rows={2}
                maxLength={2000}
              />
              <div className="d-flex justify-content-end mt-2 gap-2">
                <Button size="sm" variant="secondary" onClick={() => setIsEditing(false)}>Cancel</Button>
                <Button size="sm" variant="primary" onClick={handleEdit}>Save</Button>
              </div>
            </div>
          ) : (
            <div className={styles.commentText}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {parseMentionsForMarkdown(comment.text)}
              </ReactMarkdown>
            </div>
          )}
          <Button variant="link" size="sm" onClick={() => setShowReply(!showReply)}>Reply</Button>
          {showReply && (
            <Form onSubmit={handleReplySubmit} className="mt-2">
              <TextInputWithAutocomplete
                value={replyText}
                onChange={setReplyText}
                placeholder={`Replying to @${comment.username} - Use @mention or #hashtag`}
                className={styles.commentInput}
                as="textarea"
                rows={1}
                maxLength={2000}
              />
              <div className="d-flex justify-content-end mt-2">
                <Button variant="secondary" size="sm" onClick={() => setShowReply(false)} className="me-2">Cancel</Button>
                <Button variant="primary" size="sm" type="submit" disabled={!replyText.trim()}>Submit</Button>
              </div>
            </Form>
          )}
          {comment.replies && comment.replies.length > 0 && (
            <div className={styles.repliesContainer}>
              {comment.replies.map(reply => <CommentItem key={reply.id} comment={reply} />)}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loading) return <WatchPageSkeleton />;
  if (error) return <Container className="mt-4"><Alert variant="danger">{error}</Alert></Container>;
  if (!video) return <Container className="mt-4"><Alert variant="warning">Video not found.</Alert></Container>;

  const isOwner = currentUser && currentUser.id === video.user_id;

  return (
    <Container className={`${styles.watchContainer} ${isFullscreen ? styles.fullscreenMode : ''} ${isTheaterMode ? styles.theaterMode : ''}`}>
      <div className={`${styles.watchPageGrid} ${isTheaterMode ? styles.theaterGrid : ''}`}>
        <div className={styles.mainContentCol}>
          <div 
            className={`${styles.videoPlayerContainer} ${isFullscreen ? styles.fullscreenPlayer : ''} ${isTheaterMode ? styles.theaterPlayer : ''}`}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnterVideo}
            onMouseLeave={handleMouseLeaveVideo}
          >
            <video 
              ref={videoRef} 
              src={video.video_url} 
              className={styles.videoElement}
              onClick={handlePlayPause}
              onLoadedMetadata={() => {
                if (videoRef.current) {
                  setDuration(videoRef.current.duration);
                }
              }}
            />
            <CustomVideoControls 
                videoRef={videoRef}
                isPlaying={isPlaying}
                volume={volume}
                currentTime={currentTime}
                duration={duration}
                onPlayPause={handlePlayPause}
                onVolumeChange={handleVolumeChange}
                onSeek={handleSeek}
                onToggleFullscreen={handleToggleFullscreen}
                controlsVisible={controlsVisible}
                isSeeking={isSeeking}
                onSeekingChange={setIsSeeking}
                isTheaterMode={isTheaterMode}
                onToggleTheaterMode={handleToggleTheaterMode}
                onTogglePiP={handleTogglePiP}
                isPiPSupported={isPiPSupported}
            />
          </div>
          {!isFullscreen && ( // Only show video details when not in full screen
            <div>
              <h1 className={styles.videoTitle}>{video.title}</h1>
              <div className={styles.videoStats}>
                <span>{new Intl.NumberFormat().format(views)} views</span>
                <span> • </span>
                <span>{new Date(video.created_at).toLocaleDateString()}</span>
              </div>
              <div className={styles.channelInfo}>
                <div className={styles.channelDetails}>
                  <Link to={`/profile/${video.uploader}`}>
                    <img
                      src={video.uploader_avatar_url || getAvatarPlaceholder(video.uploader)}
                      alt={`${video.uploader}'s Avatar`}
                      className={`rounded-circle me-3 ${styles.channelAvatar}`}
                    />
                  </Link>
                  <div>
                    <Link to={`/profile/${video.uploader}`} className={`text-decoration-none ${styles.channelName}`}>
                      {video.uploader}
                    </Link>
                    <div className={styles.channelBadges}>
                      {video.is_creator && <span className="badge bg-primary me-1">Creator</span>}
                      {video.is_admin && <span className="badge bg-danger">Admin</span>}
                    </div>
                  </div>
                </div>
                <div className={styles.actionButtons}>
                  <VideoActionButtons
                    likes={likes}
                    dislikes={dislikes}
                    isWatching={isWatching}
                    handleWatchToggle={handleWatchToggle}
                    isOwner={isOwner}
                    currentUser={currentUser}
                    handleLike={handleLike}
                    handleDislike={handleDislike}
                  />
                  {video.id && <SaveToPlaylistButton videoId={video.id.toString()} />}
                </div>
              </div>
              <div className={`${styles.descriptionBox} ${isDescriptionExpanded ? styles.expanded : ''}`}>
                <div className={`${styles.descriptionContent} ${isDescriptionExpanded ? styles.expanded : ''}`}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{parseMentionsForMarkdown(video.description)}</ReactMarkdown>
                </div>
                {video.description.length > 200 && (
                  <Button variant="link" className={styles.showMoreButton} onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}>
                    {isDescriptionExpanded ? 'Show less' : 'Show more'}
                  </Button>
                )}
              </div>
            </div>
          )}
          <div className={styles.commentsSection}>
            <h3>{comments.length} Comments</h3>
            <div className={styles.commentForm}>
              {currentUser && (
                <img
                  src={currentUser.avatar_url || '/default-avatar.png'}
                  alt="Your avatar"
                  className="rounded-circle"
                  style={{ width: '40px', height: '40px' }}
                />
              )}
              <TextInputWithAutocomplete
                value={newCommentText}
                onChange={setNewCommentText}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleCommentSubmit(newCommentText, null))}
                placeholder="Add a comment... Use @username or #hashtag (Markdown supported, max 2000 chars)"
                className={styles.commentInput}
                as="textarea"
                rows={1}
                maxLength={2000}
                disabled={!currentUser || isSubmittingComment}
              />
              <div className="d-flex justify-content-between align-items-center mt-1">
                <small className="text-muted">{newCommentText.length}/2000</small>
                <Button 
                  size="sm"
                  onClick={() => handleCommentSubmit(newCommentText, null)} 
                  disabled={!newCommentText.trim() || isSubmittingComment || newCommentText.length > 2000}
                >
                  {isSubmittingComment ? <Spinner as="span" size="sm" /> : 'Comment'}
                </Button>
              </div>
            </div>
            <div>
              {comments.map(comment => <CommentItem key={comment.id} comment={comment} />)}
              {comments.length > 0 && (
                <div className={styles.endMarker}>
                  <hr />
                  <p className="text-center text-muted">— the end —</p>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className={styles.relatedVideosCol}>
          <div className={styles.relatedVideosContainer}>
            <h5 className="mb-3">Related Videos</h5>
            {relatedVideos.length > 0 ? (
              relatedVideos.map((relatedVideo) => (
                <Card 
                  key={relatedVideo.id} 
                  className={`mb-3 ${styles.relatedVideoCard}`}
                  onClick={() => navigate(`/watch/${relatedVideo.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <Row className="g-0">
                    <Col xs={5}>
                      <img 
                        src={relatedVideo.thumbnail_url || getAvatarPlaceholder(relatedVideo.title)} 
                        alt={relatedVideo.title}
                        className={styles.relatedVideoThumbnail}
                      />
                    </Col>
                    <Col xs={7}>
                      <Card.Body className="p-2">
                        <Card.Title className={styles.relatedVideoTitle}>
                          {relatedVideo.title}
                        </Card.Title>
                        <Card.Text className={styles.relatedVideoInfo}>
                          <div>{relatedVideo.uploader}</div>
                          <div>{new Intl.NumberFormat().format(relatedVideo.views || 0)} views</div>
                        </Card.Text>
                      </Card.Body>
                    </Col>
                  </Row>
                </Card>
              ))
            ) : null}
          </div>
        </div>
      </div>
    </Container>
  );
};

export default WatchPage;