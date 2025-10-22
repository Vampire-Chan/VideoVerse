import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Spinner from '../components/Spinner';

interface DownloadedVideo {
  id: string;
  title: string;
  thumbnail_url: string;
  uploader: string;
  duration: number;
  quality: string;
  file_size: number;
  downloaded_at: string;
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatDuration = (seconds: number) => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const DownloadsPage: React.FC = () => {
  const [videos, setVideos] = useState<DownloadedVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDownloads = async () => {
      try {
        // TODO: Replace with actual API endpoint when backend is ready
        // const response = await api.get('/users/downloaded-videos');
        // setVideos(response.data);
        
        // Mock data for now
        setVideos([]);
      } catch (error) {
        console.error('Error fetching downloads:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDownloads();
  }, []);

  const handleRemove = async (videoId: string) => {
    if (window.confirm('Remove this video from downloads?')) {
      try {
        // TODO: Implement remove API
        setVideos(videos.filter(v => v.id !== videoId));
      } catch (error) {
        console.error('Error removing download:', error);
      }
    }
  };

  if (loading) {
    return <Spinner message="Loading downloads..." />;
  }

  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>
          <i className="bi bi-download me-2"></i>
          Downloaded Videos
        </h1>
        <Badge bg="info">{videos.length} video{videos.length !== 1 ? 's' : ''}</Badge>
      </div>

      {videos.length > 0 ? (
        <Card>
          <Table responsive hover className="mb-0">
            <thead>
              <tr>
                <th>Video</th>
                <th>Quality</th>
                <th>Size</th>
                <th>Downloaded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {videos.map((video) => (
                <tr key={video.id}>
                  <td>
                    <div className="d-flex align-items-center">
                      <img
                        src={video.thumbnail_url}
                        alt={video.title}
                        style={{ width: '120px', borderRadius: '4px', marginRight: '12px', cursor: 'pointer' }}
                        onClick={() => navigate(`/watch/${video.id}`)}
                      />
                      <div>
                        <div className="fw-bold">{video.title}</div>
                        <small className="text-muted">
                          {video.uploader} • {formatDuration(video.duration)}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <Badge bg="primary">{video.quality}</Badge>
                  </td>
                  <td>{formatFileSize(video.file_size)}</td>
                  <td>
                    <small>{new Date(video.downloaded_at).toLocaleDateString()}</small>
                  </td>
                  <td>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => handleRemove(video.id)}
                    >
                      <i className="bi bi-trash"></i>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      ) : (
        <Card className="text-center py-5">
          <Card.Body>
            <i className="bi bi-download fs-1 text-muted d-block mb-3"></i>
            <h5>No Downloads</h5>
            <p className="text-muted">Videos you download for offline viewing will appear here</p>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default DownloadsPage;
