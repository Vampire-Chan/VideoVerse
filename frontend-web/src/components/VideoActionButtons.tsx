import React from 'react';
import { Button } from 'react-bootstrap';
import styles from './VideoActionButtons.module.css';
import { UserInfo } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface VideoActionButtonsProps {
  likes: number;
  dislikes: number;
  isWatching: boolean;
  handleWatchToggle: () => void;
  isOwner: boolean | null;
  currentUser: UserInfo | null; // Changed from JwtPayload | null
  handleLike: () => void;
  handleDislike: () => void;
}

const VideoActionButtons: React.FC<VideoActionButtonsProps> = ({
  likes,
  dislikes,
  isWatching,
  handleWatchToggle,
  isOwner,
  currentUser,
  handleLike,
  handleDislike,
}) => {
  const { showToast } = useToast();

  const onLike = () => {
    handleLike();
    showToast({
      type: 'like',
      message: 'You liked this video!',
    });
  };

  const onDislike = () => {
    handleDislike();
    showToast({
      type: 'info',
      message: 'Feedback recorded',
    });
  };

  const onWatch = () => {
    handleWatchToggle();
    showToast({
      type: 'subscribe',
      message: isWatching ? 'Removed from watchlist' : 'Added to watchlist!',
    });
  };

  return (
    <div className={styles.actionButtonsGroup}>
      <Button 
        variant="light" 
        className={`${styles.iconButton} btn-hover-lift smooth-transition`} 
        onClick={onLike} 
        disabled={!currentUser}
      >
        <i className="bi bi-hand-thumbs-up"></i> {likes}
      </Button>
      <Button 
        variant="light" 
        className={`${styles.iconButton} btn-hover-lift smooth-transition`} 
        onClick={onDislike} 
        disabled={!currentUser}
      >
        <i className="bi bi-hand-thumbs-down"></i> {dislikes}
      </Button>
      <Button 
        variant="light" 
        className={`${styles.iconButton} btn-hover-lift smooth-transition`}
      >
        <i className="bi bi-share"></i>
      </Button>

      {!isOwner && currentUser && (
        <Button 
          variant={isWatching ? 'outline-secondary' : 'danger'} 
          onClick={onWatch} 
          className={`${styles.watchButton} btn-hover-lift smooth-transition`}
        >
          {isWatching ? 'Watching' : 'Watch'}
        </Button>
      )}
    </div>
  );
};

export default VideoActionButtons;
