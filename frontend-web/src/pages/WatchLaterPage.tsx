import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import VideoCard from '../components/VideoCard';
import api from '../services/api';
import Spinner from '../components/Spinner';

interface Video {
  id: string;
  title: string;
  thumbnail_url: string;
  uploader: string;
  views: number;
  created_at: string;
  uploader_avatar_url?: string;
  added_at?: string;
}

const WatchLaterPage: React.FC = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWatchLater = async () => {
      try {
        // TODO: Replace with actual API endpoint when backend is ready
        // const response = await api.get('/users/watch-later');
        // setVideos(response.data);
        
        // Mock data for now
        const mockResponse = await api.get('/videos/trending');
        setVideos(mockResponse.data.slice(0, 9));
      } catch (error) {
        console.error('Error fetching watch later:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWatchLater();
  }, []);

  if (loading) {
    return <Spinner message="Loading watch later..." />;
  }

  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>
          <i className="bi bi-clock me-2"></i>
          Watch Later
        </h1>
        <div className="text-muted">
          {videos.length} video{videos.length !== 1 ? 's' : ''}
        </div>
      </div>

      {videos.length > 0 ? (
        <Row>
          {videos.map((video) => (
            <VideoCard
              key={video.id}
              id={video.id}
              title={video.title}
              thumbnailUrl={video.thumbnail_url}
              uploader={video.uploader}
              views={video.views}
              createdAt={video.created_at}
              uploaderAvatarUrl={video.uploader_avatar_url}
            />
          ))}
        </Row>
      ) : (
        <Card className="text-center py-5">
          <Card.Body>
            <i className="bi bi-clock fs-1 text-muted d-block mb-3"></i>
            <h5>No Videos Saved</h5>
            <p className="text-muted">Videos you save to watch later will appear here</p>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default WatchLaterPage;
