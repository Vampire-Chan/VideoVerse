import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Container, Row, Col, Button, Alert, Card, Table, Tabs, Tab, Form, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import EditVideoModal from '../components/EditVideoModal';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import UploadModal from '../components/UploadModal';
import VideoAnalyticsDashboard from '../components/VideoAnalyticsDashboard';
import './StudioPage.css';

interface StudioVideo {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  video_url: string;
  created_at: string;
  visibility: string;
  restrictions: string;
  views: number;
  engagement: number;
  likes: number;
  dislikes: number;
  category: string;
  file_size: number;
  duration: number;
  width: number;
  height: number;
  format: string;
  is_short?: boolean;
}

interface LibraryVideo {
  id: string;
  title: string;
  thumbnail_url: string;
  video_url: string;
  duration: number;
  username?: string;
  views?: number;
  likes?: number;
  created_at?: string;
  watch_duration?: number;
  completed?: boolean;
  quality?: string;
  file_size?: number;
  downloaded_at?: string;
  added_at?: string;
}

type SortKey = keyof StudioVideo;

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatDuration = (seconds: number) => {
  const date = new Date(seconds * 1000);
  const hh = date.getUTCHours();
  const mm = date.getUTCMinutes();
  const ss = date.getUTCSeconds().toString().padStart(2, '0');
  if (hh) {
    return `${hh}:${mm.toString().padStart(2, '0')}:${ss}`;
  }
  return `${mm}:${ss}`;
};


const StudioPage: React.FC = () => {
  const [videos, setVideos] = useState<StudioVideo[]>([]);
  const [error, setError] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [currentVideo, setCurrentVideo] = useState<StudioVideo | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<StudioVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { currentUser, login } = useAuth();
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'ascending' | 'descending' } | null>(null);
  const [activeTab, setActiveTab] = useState<string>('content');
  const [contentSubTab, setContentSubTab] = useState<string>('videos');
  
  // Library states
  const [watchHistory, setWatchHistory] = useState<LibraryVideo[]>([]);
  const [watchLater, setWatchLater] = useState<LibraryVideo[]>([]);
  const [likedVideos, setLikedVideos] = useState<LibraryVideo[]>([]);
  const [downloadedVideos, setDownloadedVideos] = useState<LibraryVideo[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);

  const fetchLibraryData = useCallback(async () => {
    if (!currentUser) return;
    setLibraryLoading(true);
    try {
      // These endpoints need to be created in the backend
      // For now, using mock data
      const mockHistoryData: LibraryVideo[] = videos.slice(0, 5).map(v => ({
        ...v,
        watch_duration: Math.floor(v.duration * 0.7),
        completed: Math.random() > 0.3,
      }));
      setWatchHistory(mockHistoryData);
      
      const mockWatchLater: LibraryVideo[] = videos.slice(0, 3).map(v => ({
        ...v,
        added_at: new Date().toISOString(),
      }));
      setWatchLater(mockWatchLater);
      
      const mockLiked: LibraryVideo[] = videos.filter(v => v.likes > 0).slice(0, 4);
      setLikedVideos(mockLiked);
      
      const mockDownloaded: LibraryVideo[] = videos.slice(0, 2).map(v => ({
        ...v,
        quality: getVideoQuality(v),
        downloaded_at: new Date().toISOString(),
      }));
      setDownloadedVideos(mockDownloaded);
    } catch (err) {
      console.error('Error fetching library data:', err);
    } finally {
      setLibraryLoading(false);
    }
  }, [currentUser, videos]);

  useEffect(() => {
    if (videos.length > 0) {
      fetchLibraryData();
    }
  }, [videos]);

  const fetchUserVideos = useCallback(async () => {
    if (!currentUser?.is_creator) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const response = await api.get<StudioVideo[]>('/studio/my-videos');
      setVideos(response.data);
      if (response.data.length > 0 && !selectedVideo) {
        setSelectedVideo(response.data[0]);
      }
    } catch (err: any) {
      console.error('Error fetching user videos:', err);
      setError(err.response?.data?.message || 'Failed to load your videos.');
    } finally {
      setLoading(false);
    }
  }, [currentUser, selectedVideo]);

  const loadVideoMetadata = async (video: StudioVideo) => {
    return new Promise<{ duration: number; width: number; height: number }>((resolve) => {
      const videoElement = document.createElement('video');
      videoElement.preload = 'metadata';
      videoElement.src = video.video_url;
      
      videoElement.onloadedmetadata = () => {
        const metadata = {
          duration: Math.floor(videoElement.duration),
          width: videoElement.videoWidth,
          height: videoElement.videoHeight,
        };
        videoElement.remove();
        resolve(metadata);
      };

      videoElement.onerror = () => {
        videoElement.remove();
        resolve({ duration: 0, width: 0, height: 0 });
      };
    });
  };

  const getVideoQuality = (video: StudioVideo): string => {
    if (!video.height) return 'Unknown';
    const height = video.height;
    
    if (height >= 4320) return '8K (4320p)';
    if (height >= 2160) return '4K (2160p)';
    if (height >= 1440) return '2K (1440p)';
    if (height >= 1080) return '1080p';
    if (height >= 720) return '720p';
    if (height >= 480) return '480p';
    return '360p';
  };

  const handleVideoSelect = (video: StudioVideo) => {
    setSelectedVideo(video);
    
    if (!video.duration || !video.width || !video.height) {
      loadVideoMetadata(video).then((metadata) => {
        const updatedVideo = { ...video, ...metadata };
        setSelectedVideo(updatedVideo);
        setVideos(videos.map(v => v.id === video.id ? updatedVideo : v));
      });
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchUserVideos();
    }
  }, [currentUser, fetchUserVideos]);

  const sortedVideos = useMemo(() => {
    let sortableVideos = [...videos];
    if (sortConfig !== null) {
      sortableVideos.sort((a, b) => {
        const aVal = a[sortConfig.key];
        const bVal = b[sortConfig.key];
        
        // Handle undefined values
        if (aVal === undefined && bVal === undefined) return 0;
        if (aVal === undefined) return 1;
        if (bVal === undefined) return -1;
        
        if (aVal < bVal) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableVideos;
  }, [videos, sortConfig]);

  const requestSort = (key: SortKey) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const handleActivateChannel = async () => {
    try {
      await api.post('/users/activate-channel');
      login(); // Trigger re-check of auth status
      window.location.reload();
    } catch (err: any) {
      console.error('Error activating channel:', err);
      setError(err.response?.data?.message || 'Failed to activate channel.');
    }
  };

  const handleEdit = (video: StudioVideo) => {
    setCurrentVideo(video);
    setShowEditModal(true);
  };

  const handleDelete = async (videoId: string) => {
    if (window.confirm('Are you sure you want to delete this video?')) {
      try {
        await api.delete(`/videos/${videoId}`);
        fetchUserVideos();
      } catch (err: any) {
        console.error('Error deleting video:', err);
        setError(err.response?.data?.message || 'Failed to delete video.');
      }
    }
  };

  if (!currentUser) {
    return <Spinner message="Loading user data..." />;
  }

  if (!currentUser.is_creator) {
    return (
      <Container className="mt-4 text-center">
        <Card className="p-4">
          <h2>Activate Your Creator Channel</h2>
          <p>To upload and manage videos, you need to activate your creator channel first.</p>
          <Button onClick={handleActivateChannel} variant="primary" size="lg">Activate Channel</Button>
          {error && <Alert variant="danger" className="mt-3">{error}</Alert>}
        </Card>
      </Container>
    );
  }

  return (
    <Container className="mt-4 studio-page">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>
          <i className="bi bi-camera-video me-2"></i>
          Creator Studio
        </h1>
        <Button onClick={() => setShowUploadModal(true)} variant="primary">
          <i className="bi bi-cloud-upload me-2"></i>
          Upload New Video
        </Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Row className="mb-4">
        <Col md={4}>
            <Card className="dashboard-stat-card">
                <div className="stat-icon"><i className="bi bi-collection-play"></i></div>
                <div className="stat-value">{videos.length}</div>
                <div className="stat-label">Total Videos</div>
            </Card>
        </Col>
        <Col md={4}>
            <Card className="dashboard-stat-card">
                <div className="stat-icon"><i className="bi bi-eye"></i></div>
                <div className="stat-value">{videos.reduce((acc, video) => acc + video.views, 0).toLocaleString()}</div>
                <div className="stat-label">Total Views</div>
            </Card>
        </Col>
        <Col md={4}>
            <Card className="dashboard-stat-card">
                <div className="stat-icon"><i className="bi bi-hand-thumbs-up"></i></div>
                <div className="stat-value">{videos.reduce((acc, video) => acc + video.likes, 0).toLocaleString()}</div>
                <div className="stat-label">Total Likes</div>
            </Card>
        </Col>
      </Row>

      {loading ? (
        <Spinner message="Loading your videos..." />
      ) : (
        <>
          <Tabs
            activeKey={activeTab}
            onSelect={(k) => setActiveTab(k || 'content')}
            className="mb-4 studio-tabs"
          >
            {/* Content Tab */}
            <Tab eventKey="content" title={<><i className="bi bi-folder-fill me-2"></i>Content</>}>
              {renderContentTab()}
            </Tab>

            {/* Analytics Tab */}
            <Tab eventKey="analytics" title={<><i className="bi bi-graph-up me-2"></i>Analytics</>}>
              {renderAnalyticsTab()}
            </Tab>

            {/* Watch History Tab */}
            <Tab eventKey="history" title={<><i className="bi bi-clock-history me-2"></i>Watch History</>}>
              {renderHistoryTab()}
            </Tab>

            {/* Watch Later Tab */}
            <Tab eventKey="watch-later" title={<><i className="bi bi-bookmark me-2"></i>Watch Later</>}>
              {renderWatchLaterTab()}
            </Tab>

            {/* Liked Videos Tab */}
            <Tab eventKey="liked" title={<><i className="bi bi-hand-thumbs-up me-2"></i>Liked Videos</>}>
              {renderLikedVideosTab()}
            </Tab>

            {/* Downloaded Tab */}
            <Tab eventKey="downloaded" title={<><i className="bi bi-download me-2"></i>Downloaded</>}>
              {renderDownloadedTab()}
            </Tab>

            {/* Comments Tab */}
            <Tab eventKey="comments" title={<><i className="bi bi-chat-dots me-2"></i>Comments</>}>
              {renderCommentsTab()}
            </Tab>

            {/* Settings Tab */}
            <Tab eventKey="settings" title={<><i className="bi bi-gear me-2"></i>Settings</>}>
              {renderSettingsTab()}
            </Tab>
          </Tabs>
        </>
      )}

      <EditVideoModal
        show={showEditModal}
        handleClose={() => setCurrentVideo(null)}
        video={currentVideo}
        onVideoUpdated={fetchUserVideos}
      />

      <UploadModal
        show={showUploadModal}
        handleClose={() => setShowUploadModal(false)}
        onUploadComplete={fetchUserVideos}
      />

    </Container>
  );

  // Render functions for each tab
  function renderContentTab() {
    // Filter videos based on content type (videos vs shorts)
    const regularVideos = sortedVideos.filter(v => !v.is_short && v.duration > 60);
    const shorts = sortedVideos.filter(v => v.is_short || v.duration <= 60);
    
    const dataToDisplay = contentSubTab === 'videos' ? regularVideos : 
                          contentSubTab === 'shorts' ? shorts : 
                          []; // Posts will be implemented later
    
    const contentTypeLabel = contentSubTab === 'videos' ? 'Videos' : 
                             contentSubTab === 'shorts' ? 'Shorts' : 
                             'Posts';
    
    return (
      <Card>
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Content Management</h5>
            <div className="btn-group" role="group">
              <button 
                className={`btn btn-sm ${contentSubTab === 'videos' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setContentSubTab('videos')}
              >
                <i className="bi bi-play-btn me-1"></i>
                Videos ({regularVideos.length})
              </button>
              <button 
                className={`btn btn-sm ${contentSubTab === 'shorts' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setContentSubTab('shorts')}
              >
                <i className="bi bi-film me-1"></i>
                Shorts ({shorts.length})
              </button>
              <button 
                className={`btn btn-sm ${contentSubTab === 'posts' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setContentSubTab('posts')}
              >
                <i className="bi bi-postcard me-1"></i>
                Posts (0)
              </button>
            </div>
          </div>
        </Card.Header>
        <Table responsive hover className="studio-table mb-0">
            <thead>
                <tr>
                    <th>{contentTypeLabel}</th>
                    <th onClick={() => requestSort('created_at')} style={{ cursor: 'pointer' }}>
                      Date {sortConfig?.key === 'created_at' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                    </th>
                    <th onClick={() => requestSort('views')} style={{ cursor: 'pointer' }}>
                      Views {sortConfig?.key === 'views' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                    </th>
                    <th onClick={() => requestSort('engagement')} style={{ cursor: 'pointer' }}>
                      Engagement {sortConfig?.key === 'engagement' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                    </th>
                    <th onClick={() => requestSort('likes')} style={{ cursor: 'pointer' }}>
                      Likes {sortConfig?.key === 'likes' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                    </th>
                    <th onClick={() => requestSort('file_size')} style={{ cursor: 'pointer' }}>
                      Size {sortConfig?.key === 'file_size' && (sortConfig.direction === 'ascending' ? '↑' : '↓')}
                    </th>
                    <th>Quality</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                {dataToDisplay.length > 0 ? (
                    dataToDisplay.map((video) => (
                        <tr 
                          key={video.id} 
                          onClick={() => handleVideoSelect(video)}
                          className={selectedVideo?.id === video.id ? 'table-active' : ''}
                          style={{ cursor: 'pointer' }}
                        >
                            <td>
                                <div className="d-flex align-items-center">
                                    <div className="position-relative me-3 thumbnail-wrapper">
                                        <img src={video.thumbnail_url} alt={video.title} className="thumbnail-in-table" />
                                        <div className="thumbnail-overlay">
                                            <div className="duration-badge">{formatDuration(video.duration)}</div>
                                        </div>
                                        {(video.is_short || video.duration <= 60) && (
                                          <div className="shorts-indicator">
                                            <i className="bi bi-film"></i>
                                          </div>
                                        )}
                                    </div>
                                    <div className="video-title-wrapper">
                                        <div className="video-title">{video.title}</div>
                                        <div className="video-description">
                                            {video.description.length > 60 ? `${video.description.substring(0, 60)}...` : video.description}
                                        </div>
                                    </div>
                                </div>
                            </td>
                            <td className="text-nowrap">{new Date(video.created_at).toLocaleDateString()}</td>
                            <td><strong>{(video.views || 0).toLocaleString()}</strong></td>
                            <td>{(video.engagement || 0).toLocaleString()}</td>
                            <td>{(video.likes || 0).toLocaleString()}</td>
                            <td className="text-nowrap">{formatFileSize(video.file_size || 0)}</td>
                            <td><span className="quality-badge">{getVideoQuality(video)}</span></td>
                            <td onClick={(e) => e.stopPropagation()}>
                                <div className="action-buttons">
                                  <Button variant="link" size="sm" title="View" onClick={() => navigate(`/watch/${video.id}`)}><i className="bi bi-eye"></i></Button>
                                  <Button variant="link" size="sm" title="Share" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/watch/${video.id}`)}><i className="bi bi-share"></i></Button>
                                  <Button variant="link" size="sm" title="Edit" onClick={() => handleEdit(video)}><i className="bi bi-pencil"></i></Button>
                                  <Button variant="link" size="sm" title="Delete" className="text-danger" onClick={() => handleDelete(video.id)}><i className="bi bi-trash"></i></Button>
                                </div>
                            </td>
                        </tr>
                    ))
                ) : (
                    <tr>
                        <td colSpan={8} className="text-center py-5">
                          <i className={`bi ${
                            contentSubTab === 'videos' ? 'bi-camera-video' : 
                            contentSubTab === 'shorts' ? 'bi-film' : 
                            'bi-postcard'
                          } fs-1 text-muted d-block mb-3`}></i>
                          <p className="text-muted">
                            {contentSubTab === 'videos' ? "You haven't uploaded any videos yet." :
                             contentSubTab === 'shorts' ? "You haven't uploaded any shorts yet." :
                             "You haven't created any posts yet."}
                          </p>
                          <Button variant="primary" onClick={() => setShowUploadModal(true)}>
                            Upload Your First {contentTypeLabel}
                          </Button>
                        </td>
                    </tr>
                )}
            </tbody>
        </Table>
      </Card>
    );
  }

  function renderAnalyticsTab() {
    if (!selectedVideo) {
      return (
        <Card className="text-center py-5">
          <Card.Body>
            <i className="bi bi-graph-up fs-1 text-muted d-block mb-3"></i>
            <h5 className="text-muted mb-3">Select a video to view its analytics</h5>
            <p className="text-secondary">
              Click on any video from your content to see detailed performance metrics, audience insights, and engagement data.
            </p>
            <Button 
              variant="primary" 
              onClick={() => setActiveTab('content')}
              className="mt-3"
            >
              <i className="bi bi-folder-fill me-2"></i>
              Go to Content
            </Button>
          </Card.Body>
        </Card>
      );
    }

    // Use the new comprehensive analytics dashboard
    return (
      <div className="analytics-tab-content">
        <div className="analytics-video-selector mb-4">
          <Card>
            <Card.Body className="p-3">
              <Row className="align-items-center">
                <Col md={8}>
                  <div className="d-flex align-items-center gap-3">
                    <img 
                      src={selectedVideo.thumbnail_url} 
                      alt={selectedVideo.title}
                      className="rounded"
                      style={{ width: '120px', height: '68px', objectFit: 'cover' }}
                    />
                    <div>
                      <h6 className="mb-1">{selectedVideo.title}</h6>
                      <small className="text-muted">
                        {formatDuration(selectedVideo.duration)} • {formatFileSize(selectedVideo.file_size)}
                        {selectedVideo.is_short && <Badge bg="info" className="ms-2">Short</Badge>}
                      </small>
                    </div>
                  </div>
                </Col>
                <Col md={4} className="text-end">
                  <Button 
                    variant="outline-secondary" 
                    size="sm"
                    onClick={() => setSelectedVideo(null)}
                  >
                    <i className="bi bi-x-circle me-1"></i>
                    Clear Selection
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </div>

        <VideoAnalyticsDashboard 
          videoId={selectedVideo.id}
          title={selectedVideo.title}
          duration={selectedVideo.duration}
          publishedDate={selectedVideo.created_at}
        />
      </div>
    );
  }

  function renderCommentsTab() {
    return (
      <Card>
        <Card.Body>
          <div className="text-center py-5">
            <i className="bi bi-chat-dots fs-1 text-muted d-block mb-3"></i>
            <h5>Comments Management</h5>
            <p className="text-muted">View and moderate comments on your videos</p>
            <p className="text-muted"><i>Coming soon: Real-time comment moderation, filtering, and analytics</i></p>
          </div>
        </Card.Body>
      </Card>
    );
  }

  function renderHistoryTab() {
    return (
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0"><i className="bi bi-clock-history me-2"></i>Watch History</h5>
          <Button variant="outline-danger" size="sm">
            <i className="bi bi-trash me-1"></i>Clear All History
          </Button>
        </Card.Header>
        <Card.Body>
          {libraryLoading ? (
            <Spinner message="Loading history..." />
          ) : watchHistory.length > 0 ? (
            <Row>
              {watchHistory.map((video) => (
                <Col md={6} lg={4} key={video.id} className="mb-4">
                  <div className="video-card-library" onClick={() => navigate(`/watch/${video.id}`)} style={{ cursor: 'pointer' }}>
                    <div className="position-relative">
                      <img src={video.thumbnail_url} alt={video.title} className="w-100" style={{ borderRadius: '8px' }} />
                      <div className="position-absolute bottom-0 end-0 m-2">
                        <Badge bg="dark">{formatDuration(video.duration)}</Badge>
                      </div>
                      {video.watch_duration && (
                        <div className="position-absolute bottom-0 start-0 w-100">
                          <div className="progress" style={{ height: '4px', borderRadius: '0 0 8px 8px' }}>
                            <div 
                              className="progress-bar bg-danger" 
                              style={{ width: `${(video.watch_duration / video.duration) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="mt-2">
                      <h6 className="mb-1">{video.title}</h6>
                      <small className="text-muted">
                        {video.views?.toLocaleString()} views
                        {video.completed && <Badge bg="success" className="ms-2">Completed</Badge>}
                      </small>
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
          ) : (
            <div className="text-center py-5">
              <i className="bi bi-clock-history fs-1 text-muted d-block mb-3"></i>
              <p className="text-muted">No watch history yet</p>
            </div>
          )}
        </Card.Body>
      </Card>
    );
  }

  function renderWatchLaterTab() {
    return (
      <Card>
        <Card.Header>
          <h5 className="mb-0"><i className="bi bi-bookmark me-2"></i>Watch Later</h5>
        </Card.Header>
        <Card.Body>
          {libraryLoading ? (
            <Spinner message="Loading watch later..." />
          ) : watchLater.length > 0 ? (
            <Row>
              {watchLater.map((video) => (
                <Col md={6} lg={4} key={video.id} className="mb-4">
                  <div className="video-card-library">
                    <div className="position-relative">
                      <img 
                        src={video.thumbnail_url} 
                        alt={video.title} 
                        className="w-100" 
                        style={{ borderRadius: '8px', cursor: 'pointer' }}
                        onClick={() => navigate(`/watch/${video.id}`)}
                      />
                      <div className="position-absolute bottom-0 end-0 m-2">
                        <Badge bg="dark">{formatDuration(video.duration)}</Badge>
                      </div>
                      <div className="position-absolute top-0 end-0 m-2">
                        <Button 
                          variant="light" 
                          size="sm" 
                          className="rounded-circle"
                          title="Remove from Watch Later"
                        >
                          <i className="bi bi-x"></i>
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2">
                      <h6 className="mb-1">{video.title}</h6>
                      <small className="text-muted">
                        Added {video.added_at && new Date(video.added_at).toLocaleDateString()}
                      </small>
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
          ) : (
            <div className="text-center py-5">
              <i className="bi bi-bookmark fs-1 text-muted d-block mb-3"></i>
              <p className="text-muted">No videos saved to watch later</p>
            </div>
          )}
        </Card.Body>
      </Card>
    );
  }

  function renderLikedVideosTab() {
    return (
      <Card>
        <Card.Header>
          <h5 className="mb-0"><i className="bi bi-hand-thumbs-up me-2"></i>Liked Videos</h5>
        </Card.Header>
        <Card.Body>
          {libraryLoading ? (
            <Spinner message="Loading liked videos..." />
          ) : likedVideos.length > 0 ? (
            <Row>
              {likedVideos.map((video) => (
                <Col md={6} lg={4} key={video.id} className="mb-4">
                  <div className="video-card-library">
                    <div className="position-relative">
                      <img 
                        src={video.thumbnail_url} 
                        alt={video.title} 
                        className="w-100" 
                        style={{ borderRadius: '8px', cursor: 'pointer' }}
                        onClick={() => navigate(`/watch/${video.id}`)}
                      />
                      <div className="position-absolute bottom-0 end-0 m-2">
                        <Badge bg="dark">{formatDuration(video.duration)}</Badge>
                      </div>
                      <div className="position-absolute top-0 end-0 m-2">
                        <Button 
                          variant="danger" 
                          size="sm" 
                          className="rounded-circle"
                          title="Unlike"
                        >
                          <i className="bi bi-hand-thumbs-up-fill"></i>
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2">
                      <h6 className="mb-1">{video.title}</h6>
                      <small className="text-muted">
                        <i className="bi bi-eye me-1"></i>
                        {video.views?.toLocaleString()} views
                        <span className="mx-2">•</span>
                        <i className="bi bi-hand-thumbs-up me-1"></i>
                        {video.likes?.toLocaleString()}
                      </small>
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
          ) : (
            <div className="text-center py-5">
              <i className="bi bi-hand-thumbs-up fs-1 text-muted d-block mb-3"></i>
              <p className="text-muted">No liked videos yet</p>
            </div>
          )}
        </Card.Body>
      </Card>
    );
  }

  function renderDownloadedTab() {
    return (
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0"><i className="bi bi-download me-2"></i>Downloaded Videos</h5>
          <Badge bg="info">{downloadedVideos.length} videos</Badge>
        </Card.Header>
        <Card.Body>
          {libraryLoading ? (
            <Spinner message="Loading downloads..." />
          ) : downloadedVideos.length > 0 ? (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Video</th>
                  <th>Quality</th>
                  <th>File Size</th>
                  <th>Downloaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {downloadedVideos.map((video) => (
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
                          <small className="text-muted">{formatDuration(video.duration)}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge bg="primary">{video.quality}</Badge>
                    </td>
                    <td>{video.file_size ? formatFileSize(video.file_size) : 'N/A'}</td>
                    <td>
                      <small>{video.downloaded_at && new Date(video.downloaded_at).toLocaleDateString()}</small>
                    </td>
                    <td>
                      <Button variant="outline-danger" size="sm" title="Remove Download">
                        <i className="bi bi-trash"></i>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="text-center py-5">
              <i className="bi bi-download fs-1 text-muted d-block mb-3"></i>
              <p className="text-muted">No downloaded videos</p>
              <small className="text-muted">Videos you download will appear here for offline viewing</small>
            </div>
          )}
        </Card.Body>
      </Card>
    );
  }

  function renderSettingsTab() {
    return (
      <Row>
        <Col lg={8}>
          <Card className="mb-4">
            <Card.Body>
              <h5 className="mb-4"><i className="bi bi-gear me-2"></i>Channel Settings</h5>
              
              <Form.Group className="mb-4">
                <Form.Label>Default Upload Settings</Form.Label>
                <Form.Select>
                  <option>Public</option>
                  <option>Unlisted</option>
                  <option>Private</option>
                </Form.Select>
                <Form.Text className="text-muted">
                  Choose the default visibility for newly uploaded videos
                </Form.Text>
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Label>Default Category</Form.Label>
                <Form.Select>
                  <option>Entertainment</option>
                  <option>Education</option>
                  <option>Gaming</option>
                  <option>Music</option>
                  <option>Technology</option>
                  <option>Sports</option>
                  <option>News</option>
                  <option>Other</option>
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Check 
                  type="switch"
                  label="Enable comments by default"
                  defaultChecked
                />
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Check 
                  type="switch"
                  label="Allow video embedding"
                  defaultChecked
                />
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Check 
                  type="switch"
                  label="Show like/dislike counts"
                  defaultChecked
                />
              </Form.Group>

              <Button variant="primary">
                <i className="bi bi-check-lg me-2"></i>
                Save Settings
              </Button>
            </Card.Body>
          </Card>
        </Col>
        <Col lg={4}>
          <Card>
            <Card.Body>
              <h6><i className="bi bi-info-circle me-2"></i>Studio Settings</h6>
              <p className="small text-muted">
                Configure your default upload settings and channel preferences here.
                These settings will apply to all future uploads unless changed individually.
              </p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    );
  }
};

export default StudioPage;
