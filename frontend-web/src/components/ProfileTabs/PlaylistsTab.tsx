import React, { useState, useEffect } from 'react';
import { Card, ListGroup, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import CreatePlaylistModal from '../CreatePlaylistModal';

interface Playlist {
  id: number;
  name: string;
  description: string;
}

interface PlaylistsTabProps {
  userId: number;
}

const PlaylistsTab: React.FC<PlaylistsTabProps> = ({ userId }) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const fetchPlaylists = async () => {
      try {
        const response = await api.get(`/playlists/user/${userId}`);
        setPlaylists(response.data);
      } catch (error) {
        console.error('Error fetching playlists:', error);
      }
    };

    fetchPlaylists();
  }, [userId]);

  const handlePlaylistCreated = (playlist: any) => {
    setPlaylists([playlist, ...playlists]);
  };

  return (
    <div>
      <Button variant="primary" onClick={() => setShowModal(true)} className="mb-3">
        Create Playlist
      </Button>

      {playlists.map((playlist) => (
        <Card key={playlist.id} className="my-3">
          <Card.Header as="h5">
            <Link to={`/playlist/${playlist.id}`}>{playlist.name}</Link>
          </Card.Header>
          <Card.Body>
            <Card.Text>{playlist.description}</Card.Text>
          </Card.Body>
        </Card>
      ))}

      <CreatePlaylistModal
        show={showModal}
        onHide={() => setShowModal(false)}
        onPlaylistCreated={handlePlaylistCreated}
      />
    </div>
  );
};

export default PlaylistsTab;
