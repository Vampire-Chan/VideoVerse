import React from 'react';
import { Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { getAvatarPlaceholder } from '../utils/placeholderGenerator';
import styles from './ShortCard.module.css';

interface ShortCardProps {
  id: string;
  title: string;
  thumbnailUrl: string;
  uploader: string;
  views: number;
  createdAt: string;
  uploaderAvatarUrl?: string;
  duration?: number;
}

const ShortCard: React.FC<ShortCardProps> = ({ 
  id, 
  title, 
  thumbnailUrl, 
  uploader, 
  views, 
  createdAt, 
  uploaderAvatarUrl,
  duration 
}) => {
  const { theme } = useTheme();
  const formattedViews = new Intl.NumberFormat().format(views);
  const timeAgo = new Date(createdAt).toLocaleDateString();

  return (
    <div className={`${styles.shortCard} mb-4`}>
      <Card className={`${theme === 'dark' ? 'bg-dark text-white' : ''} ${styles.card} border-0`}>
        <Link to={`/watch/${id}`} className={styles.thumbnailLink}>
          <div className={styles.thumbnailWrapper}>
            <Card.Img 
              variant="top" 
              src={thumbnailUrl} 
              alt={title} 
              className={styles.thumbnail}
            />
            {duration && (
              <div className={styles.shortsLabel}>
                <i className="bi bi-play-fill me-1"></i>
                Shorts
              </div>
            )}
            <div className={styles.overlay}>
              <i className="bi bi-play-circle-fill fs-1"></i>
            </div>
          </div>
        </Link>
        <Card.Body className={styles.cardBody}>
          <Card.Title as={Link} to={`/watch/${id}`} className={styles.title}>
            {title}
          </Card.Title>
          <div className="d-flex align-items-center mt-2">
            <img
              src={uploaderAvatarUrl || getAvatarPlaceholder(uploader)}
              alt={`${uploader}'s Avatar`}
              className="rounded-circle me-2"
              style={{ width: '24px', height: '24px' }}
            />
            <div className={styles.metadata}>
              <Link 
                to={`/profile/${uploader}`} 
                className={`text-muted text-decoration-none ${styles.uploader}`}
              >
                {uploader}
              </Link>
              <div className={styles.stats}>
                {formattedViews} views
              </div>
            </div>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
};

export default ShortCard;
