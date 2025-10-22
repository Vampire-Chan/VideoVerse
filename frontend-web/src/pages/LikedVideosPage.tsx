import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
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
  likes?: number;
}

const LikedVideosPage: React.FC = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLikedVideos = async () => {
      try {
        // TODO: Replace with actual API endpoint when backend is ready
        // const response = await api.get('/users/liked-videos');
        // setVideos(response.data);
        
        // Mock data for now
        const mockResponse = await api.get('/videos/trending');
        setVideos(mockResponse.data.slice(0, 15));
      } catch (error) {
        console.error('Error fetching liked videos:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLikedVideos();
  }, []);

  if (loading) {
    return <Spinner message="Loading liked videos..." />;
  }

  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>
          <i className="bi bi-hand-thumbs-up me-2"></i>
          Liked Videos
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
            <i className="bi bi-hand-thumbs-up fs-1 text-muted d-block mb-3"></i>
            <h5>No Liked Videos</h5>
            <p className="text-muted">Videos you like will appear here</p>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default LikedVideosPage;
