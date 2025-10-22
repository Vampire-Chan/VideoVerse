import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { getAvatarPlaceholder } from '../utils/placeholderGenerator';
import styles from './ShortsPage.module.css';

interface Video {
  id: string;
  title: string;
  video_url: string;
  uploader: string;
  uploader_avatar_url?: string;
  description?: string;
}

const ShortsPage: React.FC = () => {
  const [shorts, setShorts] = useState<Video[]>([]);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);

  useEffect(() => {
    const fetchShorts = async () => {
      try {
        const response = await api.get('/videos/shorts');
        setShorts(response.data);
      } catch (error) {
        console.error('Error fetching shorts:', error);
      }
    };

    fetchShorts();
  }, []);

  const setVideoRef = useCallback((element: HTMLVideoElement | null, index: number) => {
    videoRefs.current[index] = element;
  }, []);

  const handleVideoPress = (index: number) => {
    const video = videoRefs.current[index];
    if (video) {
      if (video.paused) {
        video.play();
      } else {
        video.pause();
      }
    }
  };

  const handleScroll = () => {
    videoRefs.current.forEach((video, index) => {
      if (video) {
        const rect = video.getBoundingClientRect();
        // Play video if it's mostly in view, pause otherwise
        if (rect.top >= 0 && rect.bottom <= window.innerHeight) {
          video.play();
        } else {
          video.pause();
        }
      }
    });
  };

  useEffect(() => {
    const container = document.querySelector(`.${styles.shortsContainer}`);
    if (container) {
      container.addEventListener('scroll', handleScroll);
      // Initial check for videos in view
      handleScroll();
    }
    return () => {
      if (container) {
        container.removeEventListener('scroll', handleScroll);
      }
    };
  }, [shorts]);

  return (
    <div className={styles.shortsContainer}>
      {shorts.map((short, index) => (
        <div key={short.id} className={styles.shortItem}>
          <div className={styles.videoWrapper}>
            <video
              ref={(el) => setVideoRef(el, index)}
              src={short.video_url}
              loop
              muted // Muted for autoplay
              playsInline
              className={styles.videoElement}
              onClick={() => handleVideoPress(index)}
              onLoadedMetadata={(e) => {
                const videoElement = e.currentTarget;
                const aspectRatio = videoElement.videoWidth / videoElement.videoHeight;
                if (aspectRatio < 1) { // Portrait video
                  videoElement.dataset.aspectRatio = 'portrait';
                } else if (aspectRatio === 1) { // Square video
                  videoElement.dataset.aspectRatio = 'square';
                } else { // Landscape video - will be contained
                  videoElement.dataset.aspectRatio = 'landscape';
                }
              }}
            />
            <div className={styles.videoOverlay}>
              <div className={styles.videoInfo}>
                <Link to={`/profile/${short.uploader}`} className={styles.uploaderName}>
                  <div className={styles.uploaderInfo}>
                    <img src={short.uploader_avatar_url || getAvatarPlaceholder(short.uploader)} alt={short.uploader} className={styles.uploaderAvatar} />
                    @{short.uploader}
                  </div>
                </Link>
                <h3 className={styles.videoTitle}>{short.title}</h3>
                {short.description && <p className={styles.videoDescription}>{short.description}</p>}
              </div>
              <div className={styles.actionButtons}>
                <button className={styles.actionButton}><i className="bi bi-hand-thumbs-up"></i></button>
                <button className={styles.actionButton}><i className="bi bi-hand-thumbs-down"></i></button>
                <button className={styles.actionButton}><i className="bi bi-chat-dots"></i></button>
                <button className={styles.actionButton}><i className="bi bi-share"></i></button>
                <button className={styles.actionButton}><i className="bi bi-flag"></i></button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ShortsPage;