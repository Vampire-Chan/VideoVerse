import React, { useState, useEffect } from 'react';
import { Button, Form, Dropdown } from 'react-bootstrap';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

interface Post {
  id: number;
  content: string;
  user_id: number;
  username: string;
  avatar_url: string;
  created_at: string;
  updated_at?: string;
}

interface Comment {
  id: number;
  content: string;
  user_id: number;
  username: string;
  avatar_url: string;
  created_at: string;
  updated_at?: string;
  parent_comment_id?: number;
}

interface PostCardProps {
  post: Post;
  onPostUpdated: (updatedPost: Post) => void;
  onPostDeleted: (postId: number) => void;
}

const CommentItem: React.FC<{ comment: Comment; postId: number; onCommentUpdated: (comment: Comment) => void; onCommentDeleted: (commentId: number) => void; } > = ({ comment, postId, onCommentUpdated, onCommentDeleted }) => {
  const { currentUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(comment.content);

  const isOwner = currentUser && currentUser.id === comment.user_id;

  const handleEdit = async () => {
    try {
      const response = await api.put(`/community/posts/${postId}/comments/${comment.id}`, { content: editedContent });
      onCommentUpdated(response.data);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating comment:', error);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;
    try {
      await api.delete(`/community/posts/${postId}/comments/${comment.id}`);
      onCommentDeleted(comment.id);
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  return (
    <div className="d-flex mt-3">
      <img src={comment.avatar_url || '/default-avatar.png'} alt={comment.username} className="rounded-circle me-2" width="30" height="30" />
      <div className="flex-grow-1">
        <div className="d-flex align-items-center">
          <h6 className="mb-0 me-2">{comment.username}</h6>
          <small className="text-muted">{new Date(comment.created_at).toLocaleString()}</small>
          {comment.updated_at && comment.created_at !== comment.updated_at && (
            <small className="text-muted ms-2">(edited)</small>
          )}
          {isOwner && (
            <Dropdown className="ms-auto">
              <Dropdown.Toggle variant="link" id={`dropdown-comment-${comment.id}`} className="text-decoration-none p-0">
                <i className="bi bi-three-dots-vertical"></i>
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item onClick={() => setIsEditing(true)}>Edit</Dropdown.Item>
                <Dropdown.Item onClick={handleDelete} className="text-danger">Delete</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          )}
        </div>
        {isEditing ? (
          <Form.Control
            as="textarea"
            rows={2}
            value={editedContent}
            onChange={(e) => setEditedContent(e.target.value)}
          />
        ) : (
          <p className="mb-0">{comment.content}</p>
        )}
        {isEditing && (
          <div className="d-flex justify-content-end mt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsEditing(false)} className="me-2">Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleEdit}>Save</Button>
          </div>
        )}
      </div>
    </div>
  );
};

const PostCard: React.FC<PostCardProps> = ({ post, onPostUpdated, onPostDeleted }) => {
  const { currentUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(post.content);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentContent, setNewCommentContent] = useState('');
  const [showComments, setShowComments] = useState(false);

  const isOwner = currentUser && currentUser.id === post.user_id;

  useEffect(() => {
    if (showComments) {
      const fetchComments = async () => {
        try {
          const response = await api.get(`/community/posts/${post.id}/comments`);
          setComments(response.data);
        } catch (error) {
          console.error('Error fetching comments:', error);
        }
      };
      fetchComments();
    }
  }, [showComments, post.id]);

  const handleEditPost = async () => {
    try {
      const response = await api.put(`/community/posts/${post.id}`, { content: editedContent });
      onPostUpdated(response.data);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating post:', error);
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await api.delete(`/community/posts/${post.id}`);
      onPostDeleted(post.id);
    } catch (error) {
      console.error('Error deleting post:', error);
    }
  };

  const handleAddComment = async () => {
    if (!newCommentContent.trim()) return;
    try {
      const response = await api.post(`/community/posts/${post.id}/comments`, { content: newCommentContent });
      setComments((prevComments) => [...prevComments, response.data]);
      setNewCommentContent('');
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleCommentUpdated = (updatedComment: Comment) => {
    setComments((prevComments) =>
      prevComments.map((comment) => (comment.id === updatedComment.id ? updatedComment : comment))
    );
  };

  const handleCommentDeleted = (commentId: number) => {
    setComments((prevComments) => prevComments.filter((comment) => comment.id !== commentId));
  };

  return (
    <div className="card mb-3">
      <div className="card-body">
        <div className="d-flex align-items-center mb-2">
          <img src={post.avatar_url || '/default-avatar.png'} alt={post.username} className="rounded-circle me-2" width="40" height="40" />
          <div>
            <h6 className="mb-0">{post.username}</h6>
            <small className="text-muted">{new Date(post.created_at).toLocaleString()}</small>
            {post.updated_at && post.created_at !== post.updated_at && (
              <small className="text-muted ms-2">(edited)</small>
            )}
          </div>
          {isOwner && (
            <Dropdown className="ms-auto">
              <Dropdown.Toggle variant="link" id={`dropdown-post-${post.id}`} className="text-decoration-none p-0">
                <i className="bi bi-three-dots-vertical"></i>
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item onClick={() => setIsEditing(true)}>Edit</Dropdown.Item>
                <Dropdown.Item onClick={handleDeletePost} className="text-danger">Delete</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          )}
        </div>
        {isEditing ? (
          <Form.Control
            as="textarea"
            rows={3}
            value={editedContent}
            onChange={(e) => setEditedContent(e.target.value)}
          />
        ) : (
          <p className="card-text">{post.content}</p>
        )}
        {isEditing && (
          <div className="d-flex justify-content-end mt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsEditing(false)} className="me-2">Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleEditPost}>Save</Button>
          </div>
        )}
        <div className="d-flex justify-content-between align-items-center mt-3">
          <Button variant="link" size="sm" onClick={() => console.log('Like')}>Like</Button>
          <Button variant="link" size="sm" onClick={() => console.log('Comment')}>Comment</Button>
          <Button variant="link" size="sm" onClick={() => console.log('Share')}>Share</Button>
          <Button variant="link" size="sm" onClick={() => console.log('Report')}>Report</Button>
        </div>

        <div className="mt-3">
          <Button variant="link" onClick={() => setShowComments(!showComments)}>
            {showComments ? 'Hide Comments' : 'View Comments'}
          </Button>
          {showComments && (
            <div className="comments-section">
              <div className="d-flex mt-3">
                <img src={currentUser?.avatar_url || '/default-avatar.png'} alt="Your Avatar" className="rounded-circle me-2" width="30" height="30" />
                <Form.Control
                  as="textarea"
                  rows={1}
                  placeholder="Add a comment..."
                  value={newCommentContent}
                  onChange={(e) => setNewCommentContent(e.target.value)}
                  className="flex-grow-1 me-2"
                />
                <Button onClick={handleAddComment} disabled={!newCommentContent.trim()}>Comment</Button>
              </div>
              {comments.map((comment) => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  postId={post.id}
                  onCommentUpdated={handleCommentUpdated}
                  onCommentDeleted={handleCommentDeleted}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PostCard;
