import React, { useState, useEffect, useRef } from 'react';
import { Button, Dropdown } from 'react-bootstrap';
import styles from './CustomVideoControls.module.css';

interface CustomVideoControlsProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isPlaying: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  onPlayPause: () => void;
  onVolumeChange: (volume: number) => void;
  onSeek: (time: number) => void;
  onToggleFullscreen: () => void;
  controlsVisible: boolean;
  isSeeking: boolean;
  onSeekingChange: (isSeeking: boolean) => void;
  isTheaterMode?: boolean;
  onToggleTheaterMode?: () => void;
  onTogglePiP?: () => void;
  isPiPSupported?: boolean;
}

const CustomVideoControls: React.FC<CustomVideoControlsProps> = ({
    videoRef,
    isPlaying,
    volume,
    currentTime,
    duration,
    onPlayPause,
    onVolumeChange,
    onSeek,
    onToggleFullscreen,
    controlsVisible,
    isSeeking,
    onSeekingChange,
    isTheaterMode = false,
    onToggleTheaterMode,
    onTogglePiP,
    isPiPSupported = false
}) => {
  const [buffered, setBuffered] = useState(0);
  const [wasPlaying, setWasPlaying] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [quality, setQuality] = useState<string>('auto');
  const [availableQualities, setAvailableQualities] = useState<string[]>(['auto']);
  const [videoHeight, setVideoHeight] = useState<number>(0);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  
  // Thumbnail preview states
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState<number>(0);
  
  const progressBarRef = useRef<HTMLDivElement>(null);
  const keyboardTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      const video = videoRef.current;
      if (!video) return;

      // Don't trigger shortcuts if user is typing in an input
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      switch(e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          onPlayPause();
          break;
        case 'arrowleft':
          e.preventDefault();
          onSeek(Math.max(currentTime - 5, 0));
          break;
        case 'arrowright':
          e.preventDefault();
          onSeek(Math.min(currentTime + 5, duration));
          break;
        case 'j':
          e.preventDefault();
          onSeek(Math.max(currentTime - 10, 0));
          break;
        case 'l':
          e.preventDefault();
          onSeek(Math.min(currentTime + 10, duration));
          break;
        case 'arrowup':
          e.preventDefault();
          onVolumeChange(Math.min(volume + 0.1, 1));
          break;
        case 'arrowdown':
          e.preventDefault();
          onVolumeChange(Math.max(volume - 0.1, 0));
          break;
        case 'm':
          e.preventDefault();
          onVolumeChange(volume > 0 ? 0 : 1);
          break;
        case 'f':
          e.preventDefault();
          onToggleFullscreen();
          break;
        case 't':
          e.preventDefault();
          onToggleTheaterMode?.();
          break;
        case 'i':
          e.preventDefault();
          onTogglePiP?.();
          break;
        case '0':
        case 'home':
          e.preventDefault();
          onSeek(0);
          break;
        case 'end':
          e.preventDefault();
          onSeek(duration - 1);
          break;
        case '>':
          e.preventDefault();
          handlePlaybackRateChange(Math.min(playbackRate + 0.25, 2));
          break;
        case '<':
          e.preventDefault();
          handlePlaybackRateChange(Math.max(playbackRate - 0.25, 0.25));
          break;
        case '?':
          e.preventDefault();
          setShowKeyboardShortcuts(prev => !prev);
          break;
        default:
          // Number keys 1-9 for seeking to percentage
          if (e.key >= '1' && e.key <= '9') {
            e.preventDefault();
            const percent = parseInt(e.key) / 10;
            onSeek(duration * percent);
          }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [videoRef, currentTime, duration, volume, playbackRate, onPlayPause, onSeek, onVolumeChange, onToggleFullscreen, onToggleTheaterMode, onTogglePiP]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateBuffer = () => {
      if (video.buffered.length > 0) {
        const bufferedEnd = video.buffered.end(video.buffered.length - 1);
        const bufferedPercent = (bufferedEnd / video.duration) * 100;
        setBuffered(bufferedPercent);
      }
    };

    const updateVideoQuality = () => {
      const height = video.videoHeight;
      setVideoHeight(height);
      
      const qualities = ['auto'];
      if (height >= 2160) qualities.push('2160p', '1440p', '1080p', '720p', '480p', '360p');
      else if (height >= 1440) qualities.push('1440p', '1080p', '720p', '480p', '360p');
      else if (height >= 1080) qualities.push('1080p', '720p', '480p', '360p');
      else if (height >= 720) qualities.push('720p', '480p', '360p');
      else if (height >= 480) qualities.push('480p', '360p');
      else if (height >= 360) qualities.push('360p');
      
      setAvailableQualities(qualities);
    };

    video.addEventListener('progress', updateBuffer);
    video.addEventListener('loadedmetadata', updateVideoQuality);
    
    return () => {
      video.removeEventListener('progress', updateBuffer);
      video.removeEventListener('loadedmetadata', updateVideoQuality);
    };
  }, [videoRef, duration]);

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (progressBarRef.current) {
      const rect = progressBarRef.current.getBoundingClientRect();
      const seekTime = Math.min(Math.max(((e.clientX - rect.left) / rect.width) * duration, 0), duration);
      onSeek(seekTime);
    }
  };

  const handleProgressMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (progressBarRef.current) {
      const rect = progressBarRef.current.getBoundingClientRect();
      const position = e.clientX - rect.left;
      const percent = position / rect.width;
      const time = Math.min(Math.max(percent * duration, 0), duration);
      setHoverTime(time);
      setHoverPosition(position);
    }
  };

  const handleProgressMouseLeave = () => {
    setHoverTime(null);
  };

  const handleProgressMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    onSeekingChange(true);
    setWasPlaying(isPlaying);
    if (isPlaying) {
      onPlayPause();
    }
    if (progressBarRef.current) {
      const rect = progressBarRef.current.getBoundingClientRect();
      const seekTime = Math.min(Math.max(((e.clientX - rect.left) / rect.width) * duration, 0), duration);
      onSeek(seekTime);
    }
  };

  const handleHandleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onSeekingChange(true);
    setWasPlaying(isPlaying);
    if (isPlaying) {
      onPlayPause();
    }
  };

  useEffect(() => {
    if (!isSeeking) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (progressBarRef.current) {
        const rect = progressBarRef.current.getBoundingClientRect();
        const rawProgress = (e.clientX - rect.left) / rect.width;
        const clampedProgress = Math.min(Math.max(rawProgress, 0), 1);
        const seekTime = clampedProgress * duration;
        onSeek(seekTime);
      }
    };

    const handleGlobalMouseUp = () => {
      onSeekingChange(false);
      if (wasPlaying) {
        onPlayPause();
      }
    };

    document.addEventListener('mousemove', handleGlobalMouseMove);
    document.addEventListener('mouseup', handleGlobalMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isSeeking, duration, onSeek, wasPlaying, onPlayPause, onSeekingChange]);

  const handlePlaybackRateChange = (rate: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
      setPlaybackRate(rate);
    }
  };

  const handleQualityChange = (selectedQuality: string) => {
    setQuality(selectedQuality);
  };

  const playedPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`${styles.controlsContainer} ${controlsVisible ? styles.visible : ''}`}>
      <div 
        ref={progressBarRef}
        className={styles.progressBarContainer}
        onClick={handleProgressClick}
        onMouseDown={handleProgressMouseDown}
        onMouseMove={handleProgressMouseMove}
        onMouseLeave={handleProgressMouseLeave}
      >
        <div className={styles.bufferedBar} style={{ width: `${buffered}%` }} />
        <div className={styles.progressBar} style={{ width: `${playedPercent}%` }} />
        <div 
          className={styles.progressHandle} 
          style={{ left: `${playedPercent}%` }} 
          onMouseDown={handleHandleMouseDown}
        />
        
        {/* Thumbnail preview tooltip */}
        {hoverTime !== null && (
          <div 
            className={styles.thumbnailPreview}
            style={{ left: `${hoverPosition}px` }}
          >
            <div className={styles.thumbnailTime}>
              {formatTime(hoverTime)}
            </div>
          </div>
        )}
      </div>

      <div className={styles.controlsRow}>
        <div className={styles.leftControls}>
          <Button onClick={onPlayPause} className={styles.controlButton} title={isPlaying ? 'Pause (k)' : 'Play (k)'}>
            <i className={`bi ${isPlaying ? 'bi-pause-fill' : 'bi-play-fill'}`}></i>
          </Button>
          
          <div 
            className={styles.volumeContainer}
            onMouseEnter={() => setShowVolumeSlider(true)}
            onMouseLeave={() => setShowVolumeSlider(false)}
          >
            <Button 
              onClick={() => onVolumeChange(volume > 0 ? 0 : 1)} 
              className={styles.controlButton}
              title={volume > 0 ? 'Mute (m)' : 'Unmute (m)'}
            >
              <i className={`bi ${
                volume > 0.5 ? 'bi-volume-up-fill' : 
                volume > 0 ? 'bi-volume-down-fill' : 
                'bi-volume-mute-fill'
              }`}></i>
            </Button>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className={`${styles.volumeSlider} ${showVolumeSlider ? styles.visible : ''}`}
            />
          </div>
          
          <span className={styles.timeDisplay}>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        <div className={styles.rightControls}>
          {isPiPSupported && (
            <Button 
              onClick={onTogglePiP} 
              className={styles.controlButton} 
              title="Picture-in-Picture (i)"
            >
              <i className="bi bi-pip"></i>
            </Button>
          )}

          {onToggleTheaterMode && (
            <Button 
              onClick={onToggleTheaterMode} 
              className={styles.controlButton} 
              title={`${isTheaterMode ? 'Exit' : 'Enter'} Theater Mode (t)`}
            >
              <i className={`bi ${isTheaterMode ? 'bi-arrows-angle-contract' : 'bi-arrows-angle-expand'}`}></i>
            </Button>
          )}

          <Dropdown align="end" drop="up" className={styles.settingsDropdown}>
            <Dropdown.Toggle as="div" className={styles.controlButton} title="Settings">
              <i className="bi bi-gear-fill"></i>
            </Dropdown.Toggle>

            <Dropdown.Menu className={styles.settingsMenu}>
              <Dropdown.Header>Playback Speed</Dropdown.Header>
              {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(rate => (
                <Dropdown.Item
                  key={rate}
                  onClick={() => handlePlaybackRateChange(rate)}
                  className={playbackRate === rate ? styles.activeItem : ''}
                >
                  {rate === 1 ? 'Normal' : `${rate}x`}
                  {playbackRate === rate && <i className="bi bi-check2 ms-2"></i>}
                </Dropdown.Item>
              ))}
              
              <Dropdown.Divider />
              
              <Dropdown.Header>
                Quality
                {videoHeight > 0 && <span className={styles.sourceInfo}> (Source: {videoHeight}p)</span>}
              </Dropdown.Header>
              {availableQualities.map(q => (
                <Dropdown.Item
                  key={q}
                  onClick={() => handleQualityChange(q)}
                  className={quality === q ? styles.activeItem : ''}
                >
                  {q === 'auto' ? 'Auto' : q}
                  {quality === q && <i className="bi bi-check2 ms-2"></i>}
                </Dropdown.Item>
              ))}
              
              <Dropdown.Divider />
              
              <Dropdown.Item onClick={() => setShowKeyboardShortcuts(true)}>
                <i className="bi bi-keyboard me-2"></i>
                Keyboard Shortcuts (?)
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>

          <Button onClick={onToggleFullscreen} className={styles.controlButton} title="Fullscreen (f)">
            <i className="bi bi-fullscreen"></i>
          </Button>
        </div>
      </div>

      {/* Keyboard Shortcuts Modal */}
      {showKeyboardShortcuts && (
        <div className={styles.shortcutsOverlay} onClick={() => setShowKeyboardShortcuts(false)}>
          <div className={styles.shortcutsModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.shortcutsHeader}>
              <h3>Keyboard Shortcuts</h3>
              <button onClick={() => setShowKeyboardShortcuts(false)} className={styles.closeButton}>
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
            <div className={styles.shortcutsContent}>
              <div className={styles.shortcutSection}>
                <h4>Playback</h4>
                <div className={styles.shortcut}>
                  <kbd>Space</kbd> or <kbd>K</kbd>
                  <span>Play/Pause</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>←</kbd>
                  <span>Rewind 5 seconds</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>→</kbd>
                  <span>Forward 5 seconds</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>J</kbd>
                  <span>Rewind 10 seconds</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>L</kbd>
                  <span>Forward 10 seconds</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>0</kbd> or <kbd>Home</kbd>
                  <span>Go to start</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>End</kbd>
                  <span>Go to end</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>1-9</kbd>
                  <span>Jump to 10%-90%</span>
                </div>
              </div>
              
              <div className={styles.shortcutSection}>
                <h4>Volume</h4>
                <div className={styles.shortcut}>
                  <kbd>↑</kbd>
                  <span>Volume up</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>↓</kbd>
                  <span>Volume down</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>M</kbd>
                  <span>Mute/Unmute</span>
                </div>
              </div>
              
              <div className={styles.shortcutSection}>
                <h4>View</h4>
                <div className={styles.shortcut}>
                  <kbd>F</kbd>
                  <span>Fullscreen</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>T</kbd>
                  <span>Theater mode</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>I</kbd>
                  <span>Picture-in-Picture</span>
                </div>
              </div>
              
              <div className={styles.shortcutSection}>
                <h4>Speed</h4>
                <div className={styles.shortcut}>
                  <kbd>&gt;</kbd>
                  <span>Increase speed</span>
                </div>
                <div className={styles.shortcut}>
                  <kbd>&lt;</kbd>
                  <span>Decrease speed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


export default CustomVideoControls;
