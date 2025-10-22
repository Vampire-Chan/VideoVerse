import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Button, Card } from 'react-bootstrap';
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
  watch_duration?: number;
  duration?: number;
  completed?: boolean;
}

const HistoryPage: React.FC = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        // TODO: Replace with actual API endpoint when backend is ready
        // const response = await api.get('/users/watch-history');
        // setVideos(response.data);
        
        // Mock data for now
        const mockResponse = await api.get('/videos/trending');
        setVideos(mockResponse.data.slice(0, 12));
      } catch (error) {
        console.error('Error fetching watch history:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const handleClearHistory = async () => {
    if (window.confirm('Are you sure you want to clear your watch history?')) {
      try {
        // TODO: Implement clear history API
        // await api.delete('/users/watch-history');
        setVideos([]);
      } catch (error) {
        console.error('Error clearing history:', error);
      }
    }
  };

  if (loading) {
    return <Spinner message="Loading watch history..." />;
  }

  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>
          <i className="bi bi-clock-history me-2"></i>
          Watch History
        </h1>
        <Button variant="outline-danger" onClick={handleClearHistory}>
          <i className="bi bi-trash me-2"></i>
          Clear All History
        </Button>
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
            <i className="bi bi-clock-history fs-1 text-muted d-block mb-3"></i>
            <h5>No Watch History</h5>
            <p className="text-muted">Videos you watch will appear here</p>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default HistoryPage;
