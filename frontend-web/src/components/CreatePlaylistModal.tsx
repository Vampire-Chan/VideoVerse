import React, { useState, useEffect } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import api from '../services/api';

interface CreatePlaylistModalProps {
  show: boolean;
  onHide: () => void;
  onPlaylistCreated: (playlist: any) => void;
  playlistToEdit?: any;
}

const CreatePlaylistModal: React.FC<CreatePlaylistModalProps> = ({ show, onHide, onPlaylistCreated, playlistToEdit }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (playlistToEdit) {
      setName(playlistToEdit.name);
      setDescription(playlistToEdit.description);
    } else {
      setName('');
      setDescription('');
    }
  }, [playlistToEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const playlistData = { name, description };

    try {
      if (playlistToEdit) {
        const response = await api.put(`/playlists/${playlistToEdit.id}`, playlistData);
        onPlaylistCreated(response.data);
      } else {
        const response = await api.post('/playlists', playlistData);
        onPlaylistCreated(response.data);
      }
      onHide();
    } catch (error) {
      console.error('Error saving playlist:', error);
    }
  };

  return (
    <Modal show={show} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>{playlistToEdit ? 'Edit Playlist' : 'Create Playlist'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Name</Form.Label>
            <Form.Control
              type="text"
              placeholder="Enter playlist name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Description</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              placeholder="Enter playlist description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Form.Group>
          <Button variant="primary" type="submit">
            {playlistToEdit ? 'Save Changes' : 'Create'}
          </Button>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default CreatePlaylistModal;
