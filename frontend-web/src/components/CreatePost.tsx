import React, { useState } from 'react';
import api from '../services/api';
import TextInputWithAutocomplete from './TextInputWithAutocomplete';

interface CreatePostProps {
  onPostCreated: (post: any) => void;
}

const CreatePost: React.FC<CreatePostProps> = ({ onPostCreated }) => {
  const [content, setContent] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    try {
      const response = await api.post('/community/posts', { content });
      onPostCreated(response.data);
      setContent('');
    } catch (error) {
      console.error('Error creating post:', error);
    }
  };

  return (
    <div className="card mb-3">
      <div className="card-body">
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <TextInputWithAutocomplete
              value={content}
              onChange={setContent}
              placeholder="What's on your mind? @mention friends or add #hashtags"
              as="textarea"
              rows={3}
              maxLength={3000}
              className="form-control"
            />
            <small className="text-muted d-block mt-1">
              {content.length}/3000 characters
            </small>
          </div>
          <button type="submit" className="btn btn-primary" disabled={!content.trim()}>
            Post
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
