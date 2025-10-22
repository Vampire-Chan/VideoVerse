
import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Alert, Card, Form, Badge, Button, ButtonGroup } from 'react-bootstrap';
import { useSearchParams, useNavigate } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import api from '../services/api';
import Spinner from '../components/Spinner';

interface Video {
  id: string;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url: string;
  uploader: string;
  created_at: string;
  views: number;
  uploader_avatar_url?: string;
  duration?: number;
  is_short?: boolean;
}

interface SearchFilters {
  dateRange: string;
  duration: string;
  sortBy: string;
  videoType: string;
}

const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const tag = searchParams.get('tag');
  const user = searchParams.get('user');
  
  const [videos, setVideos] = useState<Video[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [trendingTags, setTrendingTags] = useState<Array<{ name: string; count: number }>>([]);
  const [filters, setFilters] = useState<SearchFilters>({
    dateRange: 'any',
    duration: 'any',
    sortBy: 'relevance',
    videoType: 'all'
  });

  // Fetch trending hashtags
  useEffect(() => {
    const fetchTrendingTags = async () => {
      try {
        const response = await api.get('/hashtags/trending?limit=10');
        setTrendingTags(response.data);
      } catch (err) {
        console.error('Error fetching trending tags:', err);
      }
    };
    fetchTrendingTags();
  }, []);

  useEffect(() => {
    const fetchSearchResults = async () => {
      setLoading(true);
      
      // Determine search type
      let endpoint = '';
      let params: any = { ...filters };

      if (tag) {
        // Hashtag search
        endpoint = `/hashtags/${tag}/videos`;
      } else if (user) {
        // User videos search
        endpoint = `/users/${user}/videos`;
      } else if (query) {
        // Regular text search
        endpoint = `/videos/search`;
        params.q = query;
      } else {
        setVideos([]);
        setLoading(false);
        return;
      }

      try {
        const response = await api.get<Video[]>(endpoint, { params });
        let results = response.data;

        // Apply client-side filters
        if (filters.videoType === 'video') {
          results = results.filter(v => !v.is_short);
        } else if (filters.videoType === 'short') {
          results = results.filter(v => v.is_short);
        }

        if (filters.duration !== 'any' && results.length > 0) {
          results = results.filter(v => {
            if (!v.duration) return true;
            if (filters.duration === 'short') return v.duration < 240; // < 4 min
            if (filters.duration === 'medium') return v.duration >= 240 && v.duration <= 1200; // 4-20 min
            if (filters.duration === 'long') return v.duration > 1200; // > 20 min
            return true;
          });
        }

        if (filters.dateRange !== 'any') {
          const now = new Date();
          results = results.filter(v => {
            const videoDate = new Date(v.created_at);
            const diffHours = (now.getTime() - videoDate.getTime()) / (1000 * 60 * 60);
            
            if (filters.dateRange === 'hour') return diffHours <= 1;
            if (filters.dateRange === 'today') return diffHours <= 24;
            if (filters.dateRange === 'week') return diffHours <= 168; // 7 days
            if (filters.dateRange === 'month') return diffHours <= 720; // 30 days
            if (filters.dateRange === 'year') return diffHours <= 8760; // 365 days
            return true;
          });
        }

        // Apply sorting
        if (filters.sortBy === 'date') {
          results.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        } else if (filters.sortBy === 'views') {
          results.sort((a, b) => (b.views || 0) - (a.views || 0));
        }

        setVideos(results);
        setError('');
      } catch (err: any) {
        console.error('Error fetching search results:', err);
        setError(err.response?.data?.message || 'Failed to fetch search results.');
      } finally {
        setLoading(false);
      }
    };

    fetchSearchResults();
  }, [query, tag, user, filters]);

  const handleFilterChange = (key: keyof SearchFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleTagClick = (tagName: string) => {
    navigate(`/search?tag=${tagName}`);
  };

  const getSearchTitle = () => {
    if (tag) return `Videos tagged with #${tag}`;
    if (user) return `Videos by @${user}`;
    if (query) return `Search Results for "${query}"`;
    return 'Search';
  };

  const getResultCount = () => {
    return `${videos.length} ${videos.length === 1 ? 'result' : 'results'}`;
  };

  return (
    <Container className="mt-4">
      <Row>
        {/* Sidebar - Filters & Trending */}
        <Col lg={3} md={4} className="mb-4">
          <Card className="mb-3">
            <Card.Header>
              <h6 className="mb-0"><i className="bi bi-funnel me-2"></i>Filters</h6>
            </Card.Header>
            <Card.Body>
              <Form>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">Upload Date</Form.Label>
                  <Form.Select 
                    size="sm" 
                    value={filters.dateRange}
                    onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                  >
                    <option value="any">Any time</option>
                    <option value="hour">Last hour</option>
                    <option value="today">Today</option>
                    <option value="week">This week</option>
                    <option value="month">This month</option>
                    <option value="year">This year</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">Duration</Form.Label>
                  <Form.Select 
                    size="sm"
                    value={filters.duration}
                    onChange={(e) => handleFilterChange('duration', e.target.value)}
                  >
                    <option value="any">Any duration</option>
                    <option value="short">Short (&lt; 4 minutes)</option>
                    <option value="medium">Medium (4-20 minutes)</option>
                    <option value="long">Long (&gt; 20 minutes)</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">Type</Form.Label>
                  <Form.Select 
                    size="sm"
                    value={filters.videoType}
                    onChange={(e) => handleFilterChange('videoType', e.target.value)}
                  >
                    <option value="all">All</option>
                    <option value="video">Videos</option>
                    <option value="short">Shorts</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">Sort By</Form.Label>
                  <Form.Select 
                    size="sm"
                    value={filters.sortBy}
                    onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                  >
                    <option value="relevance">Relevance</option>
                    <option value="date">Upload date</option>
                    <option value="views">View count</option>
                  </Form.Select>
                </Form.Group>

                <Button 
                  variant="outline-secondary" 
                  size="sm" 
                  className="w-100"
                  onClick={() => setFilters({
                    dateRange: 'any',
                    duration: 'any',
                    sortBy: 'relevance',
                    videoType: 'all'
                  })}
                >
                  <i className="bi bi-arrow-clockwise me-1"></i>
                  Reset Filters
                </Button>
              </Form>
            </Card.Body>
          </Card>

          {/* Trending Hashtags */}
          {trendingTags.length > 0 && (
            <Card>
              <Card.Header>
                <h6 className="mb-0"><i className="bi bi-hash me-2"></i>Trending Hashtags</h6>
              </Card.Header>
              <Card.Body>
                <div className="d-flex flex-wrap gap-2">
                  {trendingTags.map((tag) => (
                    <Badge
                      key={tag.name}
                      bg="primary"
                      className="cursor-pointer"
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleTagClick(tag.name)}
                    >
                      #{tag.name} {tag.count}
                    </Badge>
                  ))}
                </div>
              </Card.Body>
            </Card>
          )}
        </Col>

        {/* Main Content - Search Results */}
        <Col lg={9} md={8}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h2 className="mb-1">{getSearchTitle()}</h2>
              {!loading && videos.length > 0 && (
                <p className="text-muted mb-0">{getResultCount()}</p>
              )}
            </div>
            
            {(tag || user || query) && (
              <ButtonGroup size="sm">
                <Button 
                  variant={filters.videoType === 'all' ? 'primary' : 'outline-primary'}
                  onClick={() => handleFilterChange('videoType', 'all')}
                >
                  All
                </Button>
                <Button 
                  variant={filters.videoType === 'video' ? 'primary' : 'outline-primary'}
                  onClick={() => handleFilterChange('videoType', 'video')}
                >
                  Videos
                </Button>
                <Button 
                  variant={filters.videoType === 'short' ? 'primary' : 'outline-primary'}
                  onClick={() => handleFilterChange('videoType', 'short')}
                >
                  Shorts
                </Button>
              </ButtonGroup>
            )}
          </div>

          {error && <Alert variant="danger">{error}</Alert>}
          
          {loading ? (
            <Spinner message="Searching videos..." />
          ) : (
            <Row className="mt-3">
              {videos.length > 0 ? (
                videos.map((video) => (
                  <VideoCard
                    key={video.id}
                    id={video.id}
                    title={video.title}
                    thumbnailUrl={video.thumbnail_url}
                    uploader={video.uploader}
                    views={video.views}
                    createdAt={video.created_at}
                    uploaderAvatarUrl={video.uploader_avatar_url}
                  />
                ))
              ) : ((tag || user || query) && !error ? (
                <Col>
                  <Alert variant="info">
                    <i className="bi bi-info-circle me-2"></i>
                    {tag && `No videos found with hashtag #${tag}`}
                    {user && `No videos found from @${user}`}
                    {query && `No videos found matching "${query}"`}
                  </Alert>
                </Col>
              ) : (
                <Col>
                  <Alert variant="secondary">
                    <i className="bi bi-search me-2"></i>
                    Enter a search query, click a hashtag, or search for a user to find videos.
                  </Alert>
                </Col>
              ))}
            </Row>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default SearchPage;
