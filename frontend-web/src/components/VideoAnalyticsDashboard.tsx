import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Dropdown, Badge, ProgressBar, Alert } from 'react-bootstrap';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import api from '../services/api';
import './VideoAnalyticsDashboard.css';

interface VideoAnalytics {
  videoId: string;
  views: number;
  likes: number;
  dislikes: number;
  comments: number;
  shares: number;
  watchTime: number; // Total minutes watched
  avgWatchTime: number; // Average minutes per view
  engagementRate: number; // Percentage
  clickThroughRate: number; // Percentage
  retentionRate: number; // Percentage
  subscribers: number; // Gained from this video
  trafficSources: {
    direct: number;
    suggested: number;
    search: number;
    external: number;
    playlist: number;
  };
  demographics: {
    age: { [key: string]: number };
    gender: { [key: string]: number };
    location: { [key: string]: number };
  };
  deviceTypes: {
    desktop: number;
    mobile: number;
    tablet: number;
    tv: number;
  };
  peakViewingTimes: {
    hour: number;
    views: number;
  }[];
  viewsOverTime: {
    date: string;
    views: number;
    watchTime: number;
  }[];
  retentionCurve: {
    percentage: number;
    retention: number;
  }[];
  revenueEstimate?: number;
}

interface VideoAnalyticsDashboardProps {
  videoId: string;
  title: string;
  duration: number;
  publishedDate: string;
}

const VideoAnalyticsDashboard: React.FC<VideoAnalyticsDashboardProps> = ({
  videoId,
  title,
  duration,
  publishedDate
}) => {
  const [analytics, setAnalytics] = useState<VideoAnalytics | null>(null);
  const [period, setPeriod] = useState<'24h' | '7d' | '30d' | 'lifetime'>('7d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/studio/analytics/${videoId}?period=${period}`);
        setAnalytics(response.data);
      } catch (err: any) {
        console.error('Error fetching analytics:', err);
        setError(err.response?.data?.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [videoId, period]);

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading analytics...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="danger">
        <i className="bi bi-exclamation-triangle me-2"></i>
        {error}
      </Alert>
    );
  }

  if (!analytics) return null;

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatWatchTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <div className="analytics-dashboard">
      {/* Header */}
      <div className="analytics-header">
        <div>
          <h2 className="analytics-title">{title}</h2>
          <p className="analytics-subtitle">
            Published {new Date(publishedDate).toLocaleDateString()} • {Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')} duration
          </p>
        </div>
        <Dropdown>
          <Dropdown.Toggle variant="outline-primary" id="period-dropdown">
            {period === '24h' ? 'Last 24 hours' : period === '7d' ? 'Last 7 days' : period === '30d' ? 'Last 30 days' : 'Lifetime'}
          </Dropdown.Toggle>
          <Dropdown.Menu>
            <Dropdown.Item onClick={() => setPeriod('24h')}>Last 24 hours</Dropdown.Item>
            <Dropdown.Item onClick={() => setPeriod('7d')}>Last 7 days</Dropdown.Item>
            <Dropdown.Item onClick={() => setPeriod('30d')}>Last 30 days</Dropdown.Item>
            <Dropdown.Item onClick={() => setPeriod('lifetime')}>Lifetime</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>

      {/* Key Metrics Cards */}
      <Row className="g-3 mb-4">
        <Col md={3} sm={6}>
          <Card className="metric-card">
            <Card.Body>
              <div className="metric-icon views">
                <i className="bi bi-eye-fill"></i>
              </div>
              <div className="metric-value">{formatNumber(analytics.views)}</div>
              <div className="metric-label">Views</div>
              <div className="metric-change positive">
                <i className="bi bi-arrow-up"></i> 12.5% vs prev period
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3} sm={6}>
          <Card className="metric-card">
            <Card.Body>
              <div className="metric-icon watch-time">
                <i className="bi bi-clock-fill"></i>
              </div>
              <div className="metric-value">{formatWatchTime(analytics.watchTime)}</div>
              <div className="metric-label">Watch Time</div>
              <div className="metric-change positive">
                <i className="bi bi-arrow-up"></i> 8.3% vs prev period
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3} sm={6}>
          <Card className="metric-card">
            <Card.Body>
              <div className="metric-icon engagement">
                <i className="bi bi-heart-fill"></i>
              </div>
              <div className="metric-value">{analytics.engagementRate}%</div>
              <div className="metric-label">Engagement Rate</div>
              <div className="metric-change positive">
                <i className="bi bi-arrow-up"></i> 2.1% vs prev period
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3} sm={6}>
          <Card className="metric-card">
            <Card.Body>
              <div className="metric-icon subscribers">
                <i className="bi bi-person-plus-fill"></i>
              </div>
              <div className="metric-value">+{analytics.subscribers}</div>
              <div className="metric-label">Subscribers</div>
              <div className="metric-change positive">
                <i className="bi bi-arrow-up"></i> 15.7% vs prev period
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Engagement Metrics */}
      <Row className="g-3 mb-4">
        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-bar-chart-fill me-2"></i>Engagement Breakdown</h5>
            </Card.Header>
            <Card.Body>
              <div className="engagement-stat">
                <div className="engagement-stat-header">
                  <span><i className="bi bi-hand-thumbs-up-fill text-primary"></i> Likes</span>
                  <span className="fw-bold">{formatNumber(analytics.likes)}</span>
                </div>
                <ProgressBar now={(analytics.likes / analytics.views) * 100} variant="primary" />
              </div>

              <div className="engagement-stat">
                <div className="engagement-stat-header">
                  <span><i className="bi bi-chat-dots-fill text-info"></i> Comments</span>
                  <span className="fw-bold">{formatNumber(analytics.comments)}</span>
                </div>
                <ProgressBar now={(analytics.comments / analytics.views) * 100} variant="info" />
              </div>

              <div className="engagement-stat">
                <div className="engagement-stat-header">
                  <span><i className="bi bi-share-fill text-success"></i> Shares</span>
                  <span className="fw-bold">{formatNumber(analytics.shares)}</span>
                </div>
                <ProgressBar now={(analytics.shares / analytics.views) * 100} variant="success" />
              </div>

              <div className="engagement-stat mb-0">
                <div className="engagement-stat-header">
                  <span><i className="bi bi-hand-thumbs-down-fill text-danger"></i> Dislikes</span>
                  <span className="fw-bold">{formatNumber(analytics.dislikes)}</span>
                </div>
                <ProgressBar now={(analytics.dislikes / analytics.views) * 100} variant="danger" />
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-graph-up me-2"></i>Performance Metrics</h5>
            </Card.Header>
            <Card.Body>
              <div className="performance-metric">
                <div className="performance-label">
                  <span>Average View Duration</span>
                  <Badge bg="primary">{formatWatchTime(analytics.avgWatchTime)}</Badge>
                </div>
                <div className="performance-bar">
                  <ProgressBar>
                    <ProgressBar variant="primary" now={(analytics.avgWatchTime / (duration / 60)) * 100} />
                  </ProgressBar>
                  <span className="performance-percentage">
                    {((analytics.avgWatchTime / (duration / 60)) * 100).toFixed(1)}% of video
                  </span>
                </div>
              </div>

              <div className="performance-metric">
                <div className="performance-label">
                  <span>Retention Rate</span>
                  <Badge bg="success">{analytics.retentionRate}%</Badge>
                </div>
                <div className="performance-bar">
                  <ProgressBar variant="success" now={analytics.retentionRate} />
                </div>
              </div>

              <div className="performance-metric mb-0">
                <div className="performance-label">
                  <span>Click-Through Rate</span>
                  <Badge bg="info">{analytics.clickThroughRate}%</Badge>
                </div>
                <div className="performance-bar">
                  <ProgressBar variant="info" now={analytics.clickThroughRate * 10} />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Traffic Sources & Demographics */}
      <Row className="g-3 mb-4">
        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-signpost-fill me-2"></i>Traffic Sources</h5>
            </Card.Header>
            <Card.Body>
              {Object.entries(analytics.trafficSources).map(([source, percentage]) => (
                <div key={source} className="traffic-source">
                  <div className="traffic-source-header">
                    <span className="traffic-source-name">
                      {source === 'direct' && <i className="bi bi-link-45deg"></i>}
                      {source === 'suggested' && <i className="bi bi-lightbulb"></i>}
                      {source === 'search' && <i className="bi bi-search"></i>}
                      {source === 'external' && <i className="bi bi-box-arrow-up-right"></i>}
                      {source === 'playlist' && <i className="bi bi-collection-play"></i>}
                      {' '}{source.charAt(0).toUpperCase() + source.slice(1)}
                    </span>
                    <span className="traffic-percentage">{percentage}%</span>
                  </div>
                  <ProgressBar 
                    now={percentage} 
                    variant={
                      source === 'suggested' ? 'primary' : 
                      source === 'search' ? 'info' : 
                      source === 'direct' ? 'success' : 'secondary'
                    }
                  />
                </div>
              ))}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-globe me-2"></i>Top Locations</h5>
            </Card.Header>
            <Card.Body>
              {Object.entries(analytics.demographics.location)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 5)
                .map(([location, percentage]) => (
                  <div key={location} className="location-stat">
                    <div className="location-header">
                      <span className="location-name">
                        <i className="bi bi-geo-alt-fill"></i> {location}
                      </span>
                      <span className="location-percentage">{percentage}%</span>
                    </div>
                    <ProgressBar now={percentage} variant="primary" />
                  </div>
                ))}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Views Over Time Chart */}
      <Row className="g-3 mb-4">
        <Col lg={12}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-graph-up-arrow me-2"></i>Views Over Time</h5>
            </Card.Header>
            <Card.Body>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={analytics.viewsOverTime}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d6efd" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#0d6efd" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#888"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="#888"
                    style={{ fontSize: '12px' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e1e1e', 
                      border: '1px solid #444',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="views" 
                    stroke="#0d6efd" 
                    fillOpacity={1} 
                    fill="url(#colorViews)"
                    name="Views"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Watch Time & Retention Curve */}
      <Row className="g-3 mb-4">
        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-clock-history me-2"></i>Watch Time Trends</h5>
            </Card.Header>
            <Card.Body>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analytics.viewsOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#888"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="#888"
                    style={{ fontSize: '12px' }}
                    label={{ value: 'Minutes', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e1e1e', 
                      border: '1px solid #444',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="watchTime" 
                    stroke="#17a2b8" 
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                    name="Watch Time (min)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-arrow-down-circle me-2"></i>Audience Retention</h5>
            </Card.Header>
            <Card.Body>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={analytics.retentionCurve}>
                  <defs>
                    <linearGradient id="colorRetention" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#28a745" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#28a745" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                  <XAxis 
                    dataKey="percentage" 
                    stroke="#888"
                    style={{ fontSize: '12px' }}
                    label={{ value: 'Video Progress (%)', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis 
                    stroke="#888"
                    style={{ fontSize: '12px' }}
                    label={{ value: 'Viewers (%)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e1e1e', 
                      border: '1px solid #444',
                      borderRadius: '8px'
                    }}
                    formatter={(value: number) => [`${value.toFixed(1)}%`, 'Retention']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="retention" 
                    stroke="#28a745" 
                    fillOpacity={1} 
                    fill="url(#colorRetention)"
                  />
                </AreaChart>
              </ResponsiveContainer>
              <div className="mt-3 text-center text-muted small">
                <i className="bi bi-info-circle me-1"></i>
                Shows what percentage of viewers are still watching at each point
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Peak Viewing Times */}
      <Row className="g-3 mb-4">
        <Col lg={12}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-hourglass-split me-2"></i>Peak Viewing Times (Hourly)</h5>
            </Card.Header>
            <Card.Body>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.peakViewingTimes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                  <XAxis 
                    dataKey="hour" 
                    stroke="#888"
                    style={{ fontSize: '12px' }}
                    label={{ value: 'Hour of Day', position: 'insideBottom', offset: -5 }}
                    tickFormatter={(hour) => `${hour}:00`}
                  />
                  <YAxis 
                    stroke="#888"
                    style={{ fontSize: '12px' }}
                    label={{ value: 'Views', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e1e1e', 
                      border: '1px solid #444',
                      borderRadius: '8px'
                    }}
                    labelFormatter={(hour) => `${hour}:00 - ${hour}:59`}
                  />
                  <Bar 
                    dataKey="views" 
                    fill="#6f42c1"
                    radius={[8, 8, 0, 0]}
                    name="Views"
                  />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-3 text-center text-muted small">
                <i className="bi bi-lightbulb me-1"></i>
                Best times to publish new content: 18:00 - 21:00 (Peak engagement)
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Traffic Sources & Device Types - Pie Charts */}
      <Row className="g-3 mb-4">
        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-diagram-3 me-2"></i>Traffic Sources Distribution</h5>
            </Card.Header>
            <Card.Body>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={Object.entries(analytics.trafficSources).map(([name, value]) => ({
                      name: name.charAt(0).toUpperCase() + name.slice(1),
                      value
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry: any) => `${entry.name}: ${(entry.percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {Object.keys(analytics.trafficSources).map((_, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={['#0d6efd', '#6610f2', '#6f42c1', '#d63384', '#fd7e14'][index % 5]} 
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e1e1e', 
                      border: '1px solid #444',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-phone-fill me-2"></i>Device Distribution</h5>
            </Card.Header>
            <Card.Body>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={Object.entries(analytics.deviceTypes).map(([name, value]) => ({
                      name: name.charAt(0).toUpperCase() + name.slice(1),
                      value
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry: any) => `${entry.name}: ${(entry.percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {Object.keys(analytics.deviceTypes).map((_, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={['#20c997', '#0dcaf0', '#ffc107', '#dc3545'][index % 4]} 
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e1e1e', 
                      border: '1px solid #444',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Device Types & Age Demographics */}
      <Row className="g-3 mb-4">
        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-device-ssd me-2"></i>Device Types</h5>
            </Card.Header>
            <Card.Body>
              <Row className="g-3">
                {Object.entries(analytics.deviceTypes).map(([device, percentage]) => (
                  <Col xs={6} key={device}>
                    <div className="device-card">
                      <div className="device-icon">
                        {device === 'desktop' && <i className="bi bi-display"></i>}
                        {device === 'mobile' && <i className="bi bi-phone"></i>}
                        {device === 'tablet' && <i className="bi bi-tablet"></i>}
                        {device === 'tv' && <i className="bi bi-tv"></i>}
                      </div>
                      <div className="device-percentage">{percentage}%</div>
                      <div className="device-label">{device.charAt(0).toUpperCase() + device.slice(1)}</div>
                    </div>
                  </Col>
                ))}
              </Row>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="analytics-card">
            <Card.Header>
              <h5><i className="bi bi-people-fill me-2"></i>Age Demographics</h5>
            </Card.Header>
            <Card.Body>
              {Object.entries(analytics.demographics.age).map(([age, percentage]) => (
                <div key={age} className="age-stat">
                  <div className="age-header">
                    <span className="age-range">{age}</span>
                    <span className="age-percentage">{percentage}%</span>
                  </div>
                  <ProgressBar 
                    now={percentage} 
                    variant={percentage > 25 ? 'primary' : percentage > 15 ? 'info' : 'secondary'}
                  />
                </div>
              ))}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Revenue Estimate */}
      {analytics.revenueEstimate && (
        <Row className="g-3">
          <Col>
            <Card className="analytics-card revenue-card">
              <Card.Body>
                <div className="revenue-content">
                  <div className="revenue-icon">
                    <i className="bi bi-currency-dollar"></i>
                  </div>
                  <div className="revenue-details">
                    <h3 className="revenue-amount">${analytics.revenueEstimate.toFixed(2)}</h3>
                    <p className="revenue-label">Estimated Revenue ({period})</p>
                    <p className="revenue-note">
                      <i className="bi bi-info-circle"></i> Based on current engagement and ad performance
                    </p>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default VideoAnalyticsDashboard;
