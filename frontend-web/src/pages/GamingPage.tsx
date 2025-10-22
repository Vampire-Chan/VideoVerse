import React, { useState, useEffect } from 'react';
import { Container, Row, Card } from 'react-bootstrap';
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
}

const GamingPage: React.FC = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGamingVideos = async () => {
      try {
        // TODO: Filter by category 'Gaming' when backend supports it
        const response = await api.get('/videos/trending');
        setVideos(response.data.slice(0, 12));
      } catch (error) {
        console.error('Error fetching gaming videos:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGamingVideos();
  }, []);

  if (loading) {
    return <Spinner message="Loading gaming videos..." />;
  }

  return (
    <Container className="mt-4">
      <h1>
        <i className="bi bi-controller me-2"></i>
        Gaming
      </h1>
      <p className="text-muted mb-4">Watch the latest gameplay, walkthroughs, and gaming content</p>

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
            <i className="bi bi-controller fs-1 text-muted d-block mb-3"></i>
            <p className="text-muted">No gaming videos available</p>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default GamingPage;
