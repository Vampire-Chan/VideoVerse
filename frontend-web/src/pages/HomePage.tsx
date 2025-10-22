import React, { useEffect, useState, useMemo } from 'react';
import { Container, Row, Alert } from 'react-bootstrap';
import VideoCard from '../components/VideoCard';
import api from '../services/api';
import CategoryCarousel from '../components/CategoryCarousel';

interface Video {
  id: string;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url: string;
  uploader: string;
  uploader_avatar_url?: string;
  created_at: string;
  category?: string; // Add category field
  file_size: number;
  duration: number;
  views: number;
  engagement: number;
  likes: number;
  dislikes: number;
  visibility: string;
  restrictions: string;
  is_short?: boolean; // Add is_short field
}

const SHOW_DEMO_VIDEOS = false; // Set to false to fetch real videos

const HomePage: React.FC = () => {
  const [allVideos, setAllVideos] = useState<Video[]>([]);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true); // Add loading state

  useEffect(() => {
    const fetchVideos = async () => {
      setLoading(true); // Set loading to true when fetching starts
      if (SHOW_DEMO_VIDEOS) {
        setLoading(false); // Set loading to false after dummy data is set
        return;
      }

      // Fetch recommended videos using X-inspired algorithm
      try {
        const response = await api.get<Video[]>('/videos/recommended?limit=50');
        setAllVideos(response.data);
      } catch (err: any) {
        console.error('Error fetching recommended videos:', err);
        // Fallback to regular videos endpoint if recommendation fails
        try {
          const fallbackResponse = await api.get<Video[]>('/videos');
          setAllVideos(fallbackResponse.data);
        } catch (fallbackErr: any) {
          console.error('Error fetching fallback videos:', fallbackErr);
          setError(fallbackErr.response?.data?.message || 'Failed to load videos.');
        }
      } finally {
        setLoading(false); // Set loading to false after fetch attempt
      }
    };

    fetchVideos();
  }, []);

  const filteredVideos = useMemo(() => {
    // Filter out shorts - only show regular videos on homepage
    let videos = allVideos.filter(video => !video.is_short);
    
    if (selectedCategory === 'All') {
      return videos;
    }
    return videos.filter(video => video.category === selectedCategory);
  }, [allVideos, selectedCategory]);

  return (
    <Container className="mt-4 fade-in">
      <CategoryCarousel onSelectCategory={setSelectedCategory} />
      {error && <Alert variant="danger">{error}</Alert>}
      <Row className="mt-3">
        {filteredVideos.length > 0 ? (
          filteredVideos.map((video, index) => (
            <React.Fragment key={video.id}>
                <VideoCard
                  id={video.id}
                  title={video.title}
                  thumbnailUrl={video.thumbnail_url}
                  uploader={video.uploader}
                  views={video.views}
                  createdAt={video.created_at}
                  uploaderAvatarUrl={video.uploader_avatar_url}
                />
                {(index + 1) % 3 === 0 && index !== filteredVideos.length - 1 && (
                  <div className="w-100 my-4"><hr /></div>
                )} 
              </React.Fragment>
            ))
          ) : (
            <p>No videos available in this category. Upload one!</p>
          )}
        </Row>
    </Container>
  );
};

export default HomePage;

export {};