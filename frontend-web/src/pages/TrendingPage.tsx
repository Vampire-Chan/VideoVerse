import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Container, Row, Col } from 'react-bootstrap';
import VideoCard from '../components/VideoCard';

interface Video {
  id: string;
  title: string;
  thumbnail_url: string;
  uploader: string;
  views: number;
  created_at: string;
  uploader_avatar_url?: string;
}

const TrendingPage: React.FC = () => {
  const [trendingVideos, setTrendingVideos] = useState<Video[]>([]);

  useEffect(() => {
    const fetchTrendingVideos = async () => {
      try {
        const response = await api.get('/videos/trending');
        setTrendingVideos(response.data);
      } catch (error) {
        console.error('Error fetching trending videos:', error);
      }
    };

    fetchTrendingVideos();
  }, []);

  return (
    <Container className="mt-4">
      <h1>Trending Videos</h1>
      <Row>
        {trendingVideos.map((video) => (
          <Col key={video.id} sm={12} md={6} lg={4} className="mb-4">
            <VideoCard
              id={video.id}
              title={video.title}
              thumbnailUrl={video.thumbnail_url}
              uploader={video.uploader}
              views={video.views}
              createdAt={video.created_at}
              uploaderAvatarUrl={video.uploader_avatar_url}
            />
          </Col>
        ))}
      </Row>
    </Container>
  );
};

export default TrendingPage;
