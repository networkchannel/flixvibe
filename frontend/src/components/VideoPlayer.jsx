import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  SkipBack, SkipForward, Settings, X, Repeat, PictureInPicture,
  Rewind, FastForward, Loader2
} from 'lucide-react';

export const VideoPlayer = ({ 
  src, 
  poster, 
  title,
  onClose,
  onTimeUpdate,
  initialTime = 0,
  autoPlay = true,
  subtitles = [] // Array of {src, label, language}
}) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressBarRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [loop, setLoop] = useState(false);
  const [skipIndicator, setSkipIndicator] = useState(null); // 'forward' or 'backward'
  const [volumeIndicator, setVolumeIndicator] = useState(null);
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPosition, setHoverPosition] = useState(0);
  const controlsTimeoutRef = useRef(null);
  const lastTapRef = useRef(0);
  const tapTimeoutRef = useRef(null);

  const playbackSpeeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  // Initialize video
  useEffect(() => {
    const video = videoRef.current;
    if (video && initialTime > 0) {
      video.currentTime = initialTime;
    }
    if (autoPlay && video) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    }
  }, [initialTime, autoPlay]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      const video = videoRef.current;
      if (!video) return;

      switch(e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          handlePlayPause();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          skip(-5);
          showSkipIndicator('backward');
          break;
        case 'ArrowRight':
          e.preventDefault();
          skip(5);
          showSkipIndicator('forward');
          break;
        case 'ArrowUp':
          e.preventDefault();
          changeVolume(0.1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          changeVolume(-0.1);
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'm':
          e.preventDefault();
          toggleMute();
          break;
        case 'j':
          e.preventDefault();
          skip(-10);
          showSkipIndicator('backward');
          break;
        case 'l':
          e.preventDefault();
          skip(10);
          showSkipIndicator('forward');
          break;
        case '<':
        case ',':
          e.preventDefault();
          changeSpeed(-0.25);
          break;
        case '>':
        case '.':
          e.preventDefault();
          changeSpeed(0.25);
          break;
        default:
          // Number keys 0-9 to jump to percentage
          if (e.key >= '0' && e.key <= '9') {
            e.preventDefault();
            const percent = e.key === '0' ? 0 : parseInt(e.key) * 10;
            video.currentTime = (duration * percent) / 100;
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [duration, isPlaying, volume, isMuted]);

  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handlePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;
    
    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    onTimeUpdate?.(video.currentTime);
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setDuration(video.duration);
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newTime = Math.max(0, Math.min(duration, percent * duration));
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleProgressHover = (e) => {
    const rect = progressBarRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const percent = (e.clientX - rect.left) / rect.width;
    const time = Math.max(0, Math.min(duration, percent * duration));
    setHoverTime(time);
    setHoverPosition(e.clientX - rect.left);
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    videoRef.current.volume = newVolume;
    setIsMuted(newVolume === 0);
  };

  const changeVolume = (delta) => {
    const newVolume = Math.max(0, Math.min(1, volume + delta));
    setVolume(newVolume);
    videoRef.current.volume = newVolume;
    setIsMuted(newVolume === 0);
    showVolumeIndicator(Math.round(newVolume * 100));
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (isMuted) {
      video.volume = volume || 0.5;
      setVolume(volume || 0.5);
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video) return;
    
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch (err) {
      console.error('PiP error:', err);
    }
  };

  const skip = (seconds) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(duration, video.currentTime + seconds));
  };

  const changeSpeed = (delta) => {
    const newSpeed = Math.max(0.25, Math.min(2, playbackRate + delta));
    setPlaybackRate(newSpeed);
    videoRef.current.playbackRate = newSpeed;
  };

  const showSkipIndicator = (direction) => {
    setSkipIndicator(direction);
    setTimeout(() => setSkipIndicator(null), 600);
  };

  const showVolumeIndicator = (vol) => {
    setVolumeIndicator(vol);
    setTimeout(() => setVolumeIndicator(null), 1000);
  };

  const handleMouseMove = () => {
    setShowControls(true);
    clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  // Double tap to skip (mobile-like)
  const handleVideoClick = (e) => {
    const now = Date.now();
    const timeSinceLastTap = now - lastTapRef.current;
    
    if (timeSinceLastTap < 300 && timeSinceLastTap > 0) {
      // Double tap detected
      const rect = videoRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const videoWidth = rect.width;
      
      if (clickX < videoWidth / 3) {
        // Left third - skip backward
        skip(-10);
        showSkipIndicator('backward');
      } else if (clickX > (videoWidth * 2) / 3) {
        // Right third - skip forward
        skip(10);
        showSkipIndicator('forward');
      } else {
        // Middle - play/pause
        handlePlayPause();
      }
      
      clearTimeout(tapTimeoutRef.current);
      lastTapRef.current = 0;
    } else {
      // First tap
      lastTapRef.current = now;
      tapTimeoutRef.current = setTimeout(() => {
        // Single tap after delay - play/pause
        handlePlayPause();
        lastTapRef.current = 0;
      }, 300);
    }
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full bg-black group overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      {/* Video */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        loop={loop}
        className="w-full h-full object-contain"
        onClick={handleVideoClick}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onCanPlay={() => setIsBuffering(false)}
      >
        {subtitles.map((sub, idx) => (
          <track
            key={idx}
            kind="subtitles"
            src={sub.src}
            srcLang={sub.language}
            label={sub.label}
            default={idx === 0}
          />
        ))}
      </video>

      {/* Buffering Indicator */}
      <AnimatePresence>
        {isBuffering && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm"
          >
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-16 h-16 text-[#7C3AED] animate-spin" />
              <p className="text-white text-sm font-medium">Chargement...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Skip Indicators */}
      <AnimatePresence>
        {skipIndicator && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className={`absolute top-1/2 -translate-y-1/2 ${
              skipIndicator === 'forward' ? 'right-12' : 'left-12'
            } pointer-events-none`}
          >
            <div className="flex flex-col items-center gap-2 bg-black/70 backdrop-blur-md rounded-2xl p-6">
              {skipIndicator === 'forward' ? (
                <FastForward className="w-12 h-12 text-white" />
              ) : (
                <Rewind className="w-12 h-12 text-white" />
              )}
              <span className="text-white font-semibold text-lg">
                {skipIndicator === 'forward' ? '+10s' : '-10s'}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Volume Indicator */}
      <AnimatePresence>
        {volumeIndicator !== null && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute top-8 left-1/2 -translate-x-1/2 pointer-events-none"
          >
            <div className="bg-black/80 backdrop-blur-md rounded-full px-6 py-3 flex items-center gap-3">
              {volumeIndicator === 0 ? (
                <VolumeX className="w-5 h-5 text-white" />
              ) : (
                <Volume2 className="w-5 h-5 text-white" />
              )}
              <span className="text-white font-semibold">{volumeIndicator}%</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Play Button */}
      <AnimatePresence>
        {!isPlaying && !isBuffering && (
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePlayPause}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#7C3AED]/90 backdrop-blur-sm flex items-center justify-center hover:bg-[#7C3AED] transition-all shadow-2xl shadow-[#7C3AED]/50"
            >
              <Play className="w-12 h-12 sm:w-14 sm:h-14 text-white fill-white ml-2" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls Overlay */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: showControls ? 1 : 0 }}
        className={`absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/60 transition-opacity duration-300 ${
          showControls ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* Top Bar */}
        <div className="absolute top-0 left-0 right-0 p-4 sm:p-6 flex items-center justify-between">
          <motion.h2 
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="text-white font-bold text-lg sm:text-xl truncate pr-4"
          >
            {title}
          </motion.h2>
          {onClose && (
            <motion.button 
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose} 
              className="p-2 sm:p-2.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition-colors"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </motion.button>
          )}
        </div>

        {/* Bottom Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 space-y-3 sm:space-y-4">
          {/* Progress Bar */}
          <div className="relative">
            <div 
              ref={progressBarRef}
              className="relative h-2 bg-white/20 rounded-full cursor-pointer group/progress backdrop-blur-sm overflow-visible"
              onClick={handleSeek}
              onMouseMove={handleProgressHover}
              onMouseLeave={() => setHoverTime(null)}
            >
              {/* Buffered */}
              <div 
                className="absolute left-0 top-0 h-full bg-white/30 rounded-full"
                style={{ width: `${progress}%` }}
              />
              
              {/* Progress */}
              <motion.div 
                className="absolute left-0 top-0 h-full bg-gradient-to-r from-[#7C3AED] to-[#A78BFA] rounded-full"
                style={{ width: `${progress}%` }}
                layoutId="progress"
              />
              
              {/* Hover preview */}
              {hoverTime !== null && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute bottom-full mb-2 -translate-x-1/2 pointer-events-none"
                  style={{ left: hoverPosition }}
                >
                  <div className="bg-black/90 backdrop-blur-md px-3 py-1.5 rounded-lg text-white text-xs font-semibold whitespace-nowrap">
                    {formatTime(hoverTime)}
                  </div>
                </motion.div>
              )}
              
              {/* Scrubber */}
              <motion.div 
                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg opacity-0 group-hover/progress:opacity-100 transition-opacity"
                style={{ left: `calc(${progress}% - 8px)` }}
                whileHover={{ scale: 1.2 }}
              />
            </div>
          </div>

          {/* Controls Row */}
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-1 sm:gap-3">
              {/* Play/Pause */}
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={handlePlayPause} 
                className="p-2 sm:p-2.5 hover:bg-white/10 rounded-full transition-colors backdrop-blur-sm"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                ) : (
                  <Play className="w-5 h-5 sm:w-6 sm:h-6 text-white fill-white" />
                )}
              </motion.button>

              {/* Skip Backward */}
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {skip(-10); showSkipIndicator('backward');}} 
                className="p-2 hover:bg-white/10 rounded-full transition-colors hidden sm:block"
              >
                <SkipBack className="w-5 h-5 text-white" />
              </motion.button>

              {/* Skip Forward */}
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {skip(10); showSkipIndicator('forward');}} 
                className="p-2 hover:bg-white/10 rounded-full transition-colors hidden sm:block"
              >
                <SkipForward className="w-5 h-5 text-white" />
              </motion.button>

              {/* Volume */}
              <div className="flex items-center gap-2 group/volume">
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={toggleMute} 
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-5 h-5 text-white" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-white" />
                  )}
                </motion.button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-0 sm:w-20 group-hover/volume:w-20 transition-all duration-300 accent-[#7C3AED] hidden sm:block"
                />
              </div>

              {/* Time */}
              <span className="text-white text-xs sm:text-sm font-mono hidden sm:block">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              {/* Loop */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setLoop(!loop)}
                className={`p-2 hover:bg-white/10 rounded-full transition-colors hidden sm:block ${
                  loop ? 'text-[#7C3AED]' : 'text-white'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </motion.button>

              {/* Speed Menu */}
              <div className="relative">
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {setShowSpeedMenu(!showSpeedMenu); setShowSettings(false);}}
                  className="px-3 py-1.5 hover:bg-white/10 rounded-full transition-colors text-white text-xs sm:text-sm font-semibold hidden sm:block"
                >
                  {playbackRate}x
                </motion.button>
                <AnimatePresence>
                  {showSpeedMenu && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute bottom-full right-0 mb-2 p-2 bg-black/95 backdrop-blur-md rounded-xl border border-white/10 min-w-[100px] shadow-xl"
                    >
                      <p className="text-xs text-[#94A3B8] mb-2 px-2 font-semibold">Vitesse</p>
                      {playbackSpeeds.map((speed) => (
                        <motion.button
                          key={speed}
                          whileHover={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
                          onClick={() => { 
                            setPlaybackRate(speed); 
                            videoRef.current.playbackRate = speed;
                            setShowSpeedMenu(false); 
                          }}
                          className={`block w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                            playbackRate === speed 
                              ? 'text-[#7C3AED] bg-[#7C3AED]/10' 
                              : 'text-white'
                          }`}
                        >
                          {speed}x {speed === 1 && '(Normal)'}
                        </motion.button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* PiP */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={togglePiP}
                className="p-2 hover:bg-white/10 rounded-full transition-colors hidden sm:block"
              >
                <PictureInPicture className="w-4 h-4 text-white" />
              </motion.button>

              {/* Fullscreen */}
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleFullscreen} 
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                ) : (
                  <Maximize className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                )}
              </motion.button>
            </div>
          </div>
        </div>

        {/* Keyboard shortcuts hint */}
        {!isPlaying && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            className="absolute bottom-24 left-1/2 -translate-x-1/2 pointer-events-none hidden sm:block"
          >
            <div className="bg-black/60 backdrop-blur-sm px-4 py-2 rounded-full text-white/70 text-xs">
              Espace: Lecture | ← →: Avancer/Reculer | F: Plein écran | M: Muet
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};
