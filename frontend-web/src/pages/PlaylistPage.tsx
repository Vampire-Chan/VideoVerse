import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import { Container, Row, Col, Card, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';

interface Video {
  id: string;
  title: string;
  thumbnail_url: string;
}

interface Playlist {
  id: number;
  name: string;
  description: string;
  videos: Video[];
}

const PlaylistPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);

  useEffect(() => {
    const fetchPlaylist = async () => {
      try {
        const response = await api.get(`/playlists/${id}`);
        setPlaylist(response.data);
      } catch (error) {
        console.error('Error fetching playlist:', error);
      }
    };

    if (id) {
      fetchPlaylist();
    }
  }, [id]);

  if (!playlist) {
    return <div>Loading...</div>;
  }

  return (
    <Container className="mt-4">
      <Row>
        <Col md={4}>
          <Card>
            <Card.Body>
              <Card.Title>{playlist.name}</Card.Title>
              <Card.Text>{playlist.description}</Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={8}>
          <ListGroup>
            {playlist.videos.map((video) => (
              <ListGroup.Item key={video.id} action as={Link} to={`/watch/${video.id}`}>
                <img src={video.thumbnail_url} alt={video.title} width="120" className="me-3" />
                {video.title}
              </ListGroup.Item>
            ))}
          </ListGroup>
        </Col>
      </Row>
    </Container>
  );
};

export default PlaylistPage;
