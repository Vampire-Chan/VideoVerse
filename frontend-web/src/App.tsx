import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, useLocation, useParams } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import UploadPage from './pages/UploadPage';
import WatchPage from './pages/WatchPage';
import VideoNotFoundPage from './pages/VideoNotFoundPage'; // Import VideoNotFoundPage
import SearchPage from './pages/SearchPage';
import ProfilePage from './pages/ProfilePage';
import EditProfilePage from './pages/EditProfilePage'; // Import EditProfilePage
import TermsPage from './pages/TermsPage';
import CommunityGuidelinesPage from './pages/CommunityGuidelinesPage';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SearchModalProvider } from './context/SearchModalContext'; // Import SearchModalProvider
import StudioPage from './pages/StudioPage'; // Add missing import
import AdminPanel from './pages/AdminPanel'; // Import AdminPanel
import LoadingBar from './components/LoadingBar'; // Import LoadingBar
import NotFoundPage from './pages/NotFoundPage'; // Import NotFoundPage
import NotificationContainer from './components/NotificationContainer'; // Import NotificationContainer
import LiveNotifications from './components/LiveNotifications'; // Import LiveNotifications
import SettingsPage from './pages/SettingsPage'; // Import SettingsPage
import CommunityPage from './pages/CommunityPage'; // Import CommunityPage
import PlaylistPage from './pages/PlaylistPage'; // Import PlaylistPage
import TrendingPage from './pages/TrendingPage'; // Import TrendingPage
import ShortsPage from './pages/ShortsPage'; // Import ShortsPage
import ShortsGridPage from './pages/ShortsGridPage'; // Import ShortsGridPage
import HistoryPage from './pages/HistoryPage'; // Import HistoryPage
import WatchLaterPage from './pages/WatchLaterPage'; // Import WatchLaterPage
import LikedVideosPage from './pages/LikedVideosPage'; // Import LikedVideosPage
import DownloadsPage from './pages/DownloadsPage'; // Import DownloadsPage
import MusicPage from './pages/MusicPage'; // Import MusicPage
import GamingPage from './pages/GamingPage'; // Import GamingPage
import MoviesPage from './pages/MoviesPage'; // Import MoviesPage
import PodcastsPage from './pages/PodcastsPage'; // Import PodcastsPage
import MouseEffects from './components/MouseEffects'; // Import MouseEffects
import ContextMenu from './components/ContextMenu'; // Import ContextMenu

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SearchModalProvider> {/* Wrap with SearchModalProvider */}
          <Router>
            <AppContent />
          </Router>
        </SearchModalProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

function AppContent() {
  const { username } = useParams<{ username: string }>();
  const [isLoading, setIsLoading] = useState(false);
  const location = useLocation();

  // Show loading bar when route changes
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500); // Hide after 500ms

    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <>
      <LoadingBar isLoading={isLoading} />
      <div className="app-gradient-bg">
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/upload" element={<ProtectedRoute creatorOnly><UploadPage /></ProtectedRoute>} />
            <Route path="/studio" element={<ProtectedRoute><StudioPage /></ProtectedRoute>} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/watch/:id" element={<WatchPage />} />
            <Route path="/profile/:username" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/profile/:username/edit" element={<ProtectedRoute key={username}><EditProfilePage /></ProtectedRoute>} />
            <Route path="/video-not-found" element={<VideoNotFoundPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/community-guidelines" element={<CommunityGuidelinesPage />} />
            <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
            <Route path="/community" element={<ProtectedRoute><CommunityPage /></ProtectedRoute>} />
            <Route path="/playlist/:id" element={<ProtectedRoute><PlaylistPage /></ProtectedRoute>} />
            <Route path="/trending" element={<TrendingPage />} />
            <Route path="/shorts" element={<ShortsPage />} />
            <Route path="/shorts/browse" element={<ShortsGridPage />} />
            <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
            <Route path="/watch-later" element={<ProtectedRoute><WatchLaterPage /></ProtectedRoute>} />
            <Route path="/liked-videos" element={<ProtectedRoute><LikedVideosPage /></ProtectedRoute>} />
            <Route path="/downloads" element={<ProtectedRoute><DownloadsPage /></ProtectedRoute>} />
            <Route path="/music" element={<MusicPage />} />
            <Route path="/gaming" element={<GamingPage />} />
            <Route path="/movies" element={<MoviesPage />} />
            <Route path="/podcasts" element={<PodcastsPage />} />
            <Route path="/watching" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} /> {/* Alias for history */}
            <Route path="/admin" element={<ProtectedRoute adminOnly><AdminPanel /></ProtectedRoute>} />
            <Route path="*" element={<NotFoundPage />} /> {/* This is the new 404 route */}
          </Routes>
        </Layout>
      </div>
      <NotificationContainer />
      <MouseEffects />
      <ContextMenu />
    </>
  );
}

export default App;