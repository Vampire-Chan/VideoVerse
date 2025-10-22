import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import ShortCard from '../components/ShortCard';
import api from '../services/api';
import Spinner from '../components/Spinner';

interface Short {
  id: string;
  title: string;
  thumbnail_url: string;
  uploader: string;
  views: number;
  created_at: string;
  uploader_avatar_url?: string;
  duration?: number;
}

const ShortsGridPage: React.FC = () => {
  const [shorts, setShorts] = useState<Short[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchShorts = async () => {
      try {
        const response = await api.get('/videos/shorts');
        setShorts(response.data);
      } catch (error) {
        console.error('Error fetching shorts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchShorts();
  }, []);

  if (loading) {
    return <Spinner message="Loading shorts..." />;
  }

  return (
    <Container className="mt-4">
      <h1>
        <i className="bi bi-film me-2"></i>
        Shorts
      </h1>
      <p className="text-muted mb-4">Watch short-form vertical videos</p>

      {shorts.length > 0 ? (
        <Row className="g-4">
          {shorts.map((short) => (
            <Col key={short.id} xs={6} sm={4} md={3} lg={2}>
              <ShortCard
                id={short.id}
                title={short.title}
                thumbnailUrl={short.thumbnail_url}
                uploader={short.uploader}
                views={short.views}
                createdAt={short.created_at}
                uploaderAvatarUrl={short.uploader_avatar_url}
                duration={short.duration}
              />
            </Col>
          ))}
        </Row>
      ) : (
        <Card className="text-center py-5">
          <Card.Body>
            <i className="bi bi-film fs-1 text-muted d-block mb-3"></i>
            <p className="text-muted">No shorts available</p>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default ShortsGridPage;
