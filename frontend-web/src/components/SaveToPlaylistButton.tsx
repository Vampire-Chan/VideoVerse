import React, { useState, useEffect } from 'react';
import { Button, Modal, ListGroup } from 'react-bootstrap';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

interface SaveToPlaylistButtonProps {
  videoId: string;
}

const SaveToPlaylistButton: React.FC<SaveToPlaylistButtonProps> = ({ videoId }) => {
  const [show, setShow] = useState(false);
  const [playlists, setPlaylists] = useState<any[]>([]);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (show && currentUser) {
      const fetchPlaylists = async () => {
        try {
          const response = await api.get(`/playlists/user/${currentUser.id}`);
          setPlaylists(response.data);
        } catch (error) {
          console.error('Error fetching playlists:', error);
        }
      };
      fetchPlaylists();
    }
  }, [show, currentUser]);

  const handleSave = async (playlistId: number) => {
    try {
      await api.post(`/playlists/${playlistId}/videos`, { videoId });
      setShow(false);
    } catch (error) {
      console.error('Error saving to playlist:', error);
    }
  };

  return (
    <>
      <Button variant="outline-primary" onClick={() => setShow(true)}>
        Save to Playlist
      </Button>

      <Modal show={show} onHide={() => setShow(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Save to Playlist</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <ListGroup>
            {playlists.map((playlist) => (
              <ListGroup.Item key={playlist.id} action onClick={() => handleSave(playlist.id)}>
                {playlist.name}
              </ListGroup.Item>
            ))}
          </ListGroup>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default SaveToPlaylistButton;
