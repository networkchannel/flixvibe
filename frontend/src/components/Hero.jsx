import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Plus, Info, Star, Check, Volume2, VolumeX } from 'lucide-react';
import { contentApi, watchlistApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export const Hero = () => {
  const [featured, setFeatured] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [featuredContent, setFeaturedContent] = useState([]);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showTrailer, setShowTrailer] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        // Get personalized/random featured content
        const response = await contentApi.getFeatured();
        const content = response.data;
        
        // Shuffle to ensure randomness
        const shuffled = [...content].sort(() => Math.random() - 0.5);
        
        setFeaturedContent(shuffled);
        if (shuffled.length > 0) {
          setFeatured(shuffled[0]);
        }
      } catch (error) {
        console.error('Failed to fetch featured:', error);
      }
    };
    fetchFeatured();
  }, [isAuthenticated]);

  useEffect(() => {
    if (featuredContent.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % featuredContent.length);
        setShowTrailer(false);
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [featuredContent]);

  useEffect(() => {
    if (featuredContent[currentIndex]) {
      setFeatured(featuredContent[currentIndex]);
      // Show trailer after 2 seconds if available
      if (featuredContent[currentIndex].trailer_url) {
        const timer = setTimeout(() => setShowTrailer(true), 2000);
        return () => clearTimeout(timer);
      }
    }
  }, [currentIndex, featuredContent]);

  useEffect(() => {
    const checkWatchlist = async () => {
      if (isAuthenticated && featured) {
        try {
          const response = await watchlistApi.check(featured.id);
          setInWatchlist(response.data.in_watchlist);
        } catch (error) {
          console.error('Failed to check watchlist:', error);
        }
      }
    };
    checkWatchlist();
  }, [featured, isAuthenticated]);

  const handleAddToWatchlist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      if (inWatchlist) {
        await watchlistApi.remove(featured.id, featured.type);
        setInWatchlist(false);
        toast.success('Retiré de votre liste');
      } else {
        await watchlistApi.add(featured.id, featured.type);
        setInWatchlist(true);
        toast.success('Ajouté à votre liste');
      }
    } catch (error) {
      toast.error('Une erreur est survenue');
    }
  };

  const handleNavigate = () => {
    const path = featured.type === 'series' ? `/series/${featured.id}` : `/movie/${featured.id}`;
    navigate(path);
  };

  if (!featured) {
    return (
      <div className="h-[60vh] sm:h-[70vh] lg:h-[85vh] bg-[#050505] flex items-center justify-center">
        <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <section data-testid="hero-section" className="relative h-[60vh] sm:h-[70vh] lg:h-[85vh] overflow-hidden">
      {/* Background - Image or Video */}
      <div className="absolute inset-0">
        {showTrailer && featured.trailer_url ? (
          <iframe
            src={`${featured.trailer_url}${featured.trailer_url.includes('?') ? '&' : '?'}autoplay=1&mute=${isMuted ? 1 : 0}&controls=0&showinfo=0&rel=0&loop=1`}
            className="w-full h-full object-cover scale-125"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            frameBorder="0"
          />
        ) : (
          <img
            src={featured.backdrop || featured.poster}
            alt={featured.title}
            className="w-full h-full object-cover transition-opacity duration-1000"
          />
        )}
        {/* Gradients */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/50 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-transparent to-transparent" />
      </div>

      {/* Mute Button for Trailer */}
      {showTrailer && featured.trailer_url && (
        <button
          onClick={() => setIsMuted(!isMuted)}
          className="absolute top-24 sm:top-28 right-4 sm:right-8 z-20 p-3 rounded-full bg-black/50 border border-white/20 hover:bg-black/70 transition-colors"
        >
          {isMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
        </button>
      )}

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col justify-end pb-12 sm:pb-16 md:pb-24 lg:pb-28 px-4 sm:px-6 md:px-12 lg:px-16 max-w-[1600px] mx-auto">
        <div className="max-w-xl lg:max-w-2xl">
          {/* Logo if available */}
          {featured.logo && (
            <img 
              src={featured.logo} 
              alt={featured.title}
              className="h-16 sm:h-20 md:h-24 lg:h-28 object-contain mb-4 drop-shadow-2xl"
            />
          )}

          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
            <span className="px-2 sm:px-3 py-1 rounded-md bg-[#7C3AED] text-white text-xs font-bold uppercase tracking-wider">
              {featured.type === 'series' ? 'Série' : 'Film'}
            </span>
            {featured.rating && (
              <span className="flex items-center gap-1 text-[#F59E0B]">
                <Star className="w-3 h-3 sm:w-4 sm:h-4 fill-current" />
                <span className="font-bold text-sm">{featured.rating}</span>
              </span>
            )}
            <span className="font-mono text-xs sm:text-sm text-[#94A3B8]">{featured.year}</span>
            {featured.duration && <span className="font-mono text-xs sm:text-sm text-[#94A3B8]">{featured.duration}</span>}
          </div>

          {/* Title - only if no logo */}
          {!featured.logo && (
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black mb-3 sm:mb-4 leading-tight tracking-tight">
              {featured.title}
            </h1>
          )}

          {/* Genres */}
          <div className="flex flex-wrap items-center gap-2 mb-3 sm:mb-4">
            {featured.genres?.slice(0, 3).map((genre, i) => (
              <span key={genre} className="text-xs sm:text-sm text-[#94A3B8]">
                {genre}{i < Math.min(2, featured.genres.length - 1) && ' •'}
              </span>
            ))}
          </div>

          {/* Description */}
          <p className="text-sm sm:text-base lg:text-lg text-[#CBD5E1] mb-5 sm:mb-6 line-clamp-2 sm:line-clamp-3 max-w-xl">
            {featured.description}
          </p>

          {/* Buttons */}
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <button
              data-testid="hero-play-button"
              onClick={handleNavigate}
              className="flex items-center gap-2 px-5 sm:px-7 py-2.5 sm:py-3 rounded-lg sm:rounded-xl bg-white text-black font-bold text-sm sm:text-base hover:bg-white/90 transition-all duration-300 hover:scale-105"
            >
              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-black" />
              <span>Lecture</span>
            </button>
            <button
              data-testid="hero-watchlist-button"
              onClick={handleAddToWatchlist}
              className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 hover:scale-105 ${
                inWatchlist
                  ? 'bg-[#7C3AED] text-white'
                  : 'bg-white/15 text-white hover:bg-white/25 backdrop-blur-sm'
              }`}
            >
              {inWatchlist ? <Check className="w-4 h-4 sm:w-5 sm:h-5" /> : <Plus className="w-4 h-4 sm:w-5 sm:h-5" />}
              <span className="hidden sm:inline">{inWatchlist ? 'Dans ma liste' : 'Ma Liste'}</span>
            </button>
            <button
              data-testid="hero-info-button"
              onClick={handleNavigate}
              className="flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg sm:rounded-xl bg-white/15 text-white font-semibold text-sm sm:text-base hover:bg-white/25 backdrop-blur-sm transition-all duration-300"
            >
              <Info className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Plus d'infos</span>
            </button>
          </div>
        </div>

        {/* Indicators */}
        {featuredContent.length > 1 && (
          <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 z-20">
            {featuredContent.map((_, index) => (
              <button
                key={index}
                onClick={() => { setCurrentIndex(index); setShowTrailer(false); }}
                className={`w-8 sm:w-12 h-1 rounded-full transition-all duration-300 ${
                  index === currentIndex ? 'bg-[#7C3AED]' : 'bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
