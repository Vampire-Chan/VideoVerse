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

const PodcastsPage: React.FC = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPodcasts = async () => {
      try {
        // TODO: Filter by category 'Podcasts' when backend supports it
        const response = await api.get('/videos/trending');
        setVideos(response.data.slice(0, 12));
      } catch (error) {
        console.error('Error fetching podcasts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPodcasts();
  }, []);

  if (loading) {
    return <Spinner message="Loading podcasts..." />;
  }

  return (
    <Container className="mt-4">
      <h1>
        <i className="bi bi-mic me-2"></i>
        Podcasts
      </h1>
      <p className="text-muted mb-4">Listen to podcasts and audio content</p>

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
            <i className="bi bi-mic fs-1 text-muted d-block mb-3"></i>
            <p className="text-muted">No podcasts available</p>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default PodcastsPage;
