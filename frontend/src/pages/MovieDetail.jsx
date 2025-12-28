import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Plus, Check, Star, Clock, Calendar, Users, ChevronLeft, X } from 'lucide-react';
import { moviesApi, watchlistApi, watchProgressApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { ContentCard } from '../components/ContentCard';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { VideoPlayer } from '../components/VideoPlayer';

export const MovieDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [similarMovies, setSimilarMovies] = useState([]);
  const [showPlayer, setShowPlayer] = useState(false);
  const [watchProgress, setWatchProgress] = useState({});

  useEffect(() => {
    const fetchMovie = async () => {
      setLoading(true);
      try {
        const response = await moviesApi.getById(id);
        setMovie(response.data);
        
        // Fetch similar movies
        if (response.data.genres?.length > 0) {
          const similarRes = await moviesApi.getByCategory(response.data.genres[0].toLowerCase());
          setSimilarMovies(similarRes.data.filter(m => m.id !== parseInt(id)).slice(0, 6));
        }

        if (isAuthenticated) {
          const watchlistRes = await watchlistApi.check(id);
          setInWatchlist(watchlistRes.data.in_watchlist);
          
          // Fetch watch progress
          try {
            const progressRes = await watchProgressApi.get(id, 'movie');
            setWatchProgress(progressRes.data);
          } catch (error) {
            // No progress yet
          }
        }
      } catch (error) {
        console.error('Failed to fetch movie:', error);
        navigate('/movies');
      } finally {
        setLoading(false);
      }
    };
    fetchMovie();
    window.scrollTo(0, 0);
  }, [id, isAuthenticated, navigate]);

  const saveProgress = async (currentTime, duration) => {
    if (!isAuthenticated) return;

    try {
      await watchProgressApi.save({
        content_id: parseInt(id),
        content_type: 'movie',
        progress_seconds: Math.floor(currentTime),
        duration_seconds: Math.floor(duration)
      });
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  };

  const handleWatchlistToggle = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      if (inWatchlist) {
        await watchlistApi.remove(movie.id, 'movie');
        setInWatchlist(false);
        toast.success('Retiré de votre liste');
      } else {
        await watchlistApi.add(movie.id, 'movie');
        setInWatchlist(true);
        toast.success('Ajouté à votre liste');
      }
    } catch (error) {
      toast.error('Une erreur est survenue');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!movie) return null;

  return (
    <main data-testid="movie-detail-page" className="min-h-screen bg-[#050505]">
      {/* Hero Section */}
      <section className="relative h-[50vh] sm:h-[60vh] md:h-[70vh] lg:h-[80vh]">
        <div className="absolute inset-0">
          <img
            src={movie.backdrop || movie.poster}
            alt={movie.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-[#050505]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-transparent to-transparent" />
        </div>

        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          data-testid="back-button"
          className="absolute top-20 sm:top-24 left-4 sm:left-6 md:left-12 z-20 flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-black/50 backdrop-blur-sm text-white text-sm hover:bg-black/70 transition-colors"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="hidden sm:inline">Retour</span>
        </button>

        {/* Content */}
        <div className="relative z-10 h-full flex items-end pb-8 sm:pb-12 md:pb-16 lg:pb-24 px-4 sm:px-6 md:px-12 lg:px-16 max-w-[1600px] mx-auto">
          <div className="flex flex-col md:flex-row gap-6 md:gap-12 items-start w-full">
            {/* Poster */}
            <div className="hidden md:block w-48 lg:w-64 xl:w-72 flex-shrink-0">
              <img
                src={movie.poster}
                alt={movie.title}
                className="w-full rounded-2xl shadow-2xl border border-white/10"
              />
            </div>

            {/* Info */}
            <div className="flex-1 max-w-2xl">
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                {movie.rating && (
                  <span className="flex items-center gap-1 px-2 sm:px-3 py-1 rounded-md bg-[#F59E0B]/20 text-[#F59E0B]">
                    <Star className="w-3 h-3 sm:w-4 sm:h-4 fill-current" />
                    <span className="font-bold text-sm">{movie.rating}</span>
                  </span>
                )}
                <span className="px-2 sm:px-3 py-1 rounded-md bg-[#7C3AED]/20 text-[#7C3AED] font-mono text-xs sm:text-sm">
                  {movie.year}
                </span>
                {movie.duration && (
                  <span className="px-2 sm:px-3 py-1 rounded-md bg-white/10 text-white font-mono text-xs sm:text-sm">
                    {movie.duration}
                  </span>
                )}
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black mb-3 sm:mb-4 leading-tight">
                {movie.title}
              </h1>

              {/* Genres */}
              <div className="flex flex-wrap gap-2 mb-4 sm:mb-6">
                {movie.genres?.map((genre) => (
                  <span
                    key={genre}
                    className="px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white/5 text-[#94A3B8] text-xs sm:text-sm border border-white/10"
                  >
                    {genre}
                  </span>
                ))}
              </div>

              {/* Description */}
              <p className="text-sm sm:text-base lg:text-lg text-[#CBD5E1] mb-6 sm:mb-8 line-clamp-3 sm:line-clamp-none">
                {movie.description}
              </p>

              {/* Buttons */}
              <div className="flex flex-wrap gap-3 sm:gap-4">
                <button
                  onClick={() => setShowPlayer(true)}
                  data-testid="play-movie-button"
                  className="flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-4 rounded-full bg-white text-black font-bold text-sm sm:text-lg hover:bg-white/90 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]"
                >
                  <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-black" />
                  Regarder
                </button>
                <button
                  onClick={handleWatchlistToggle}
                  data-testid="detail-watchlist-button"
                  className={`flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-4 rounded-full font-semibold text-sm sm:text-lg transition-all duration-300 hover:scale-105 ${
                    inWatchlist
                      ? 'bg-[#7C3AED] text-white hover:shadow-[0_0_30px_rgba(124,58,237,0.4)]'
                      : 'bg-white/10 text-white hover:bg-white/20 backdrop-blur-md border border-white/10'
                  }`}
                >
                  {inWatchlist ? <Check className="w-4 h-4 sm:w-5 sm:h-5" /> : <Plus className="w-4 h-4 sm:w-5 sm:h-5" />}
                  <span className="hidden sm:inline">{inWatchlist ? 'Dans ma liste' : 'Ma Liste'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Details Section */}
      <section className="py-8 sm:py-12 md:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12">
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
            {/* Cast */}
            {movie.cast?.length > 0 && (
              <div className="bg-white/5 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-white/5">
                <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                  <Users className="w-4 h-4 sm:w-5 sm:h-5 text-[#7C3AED]" />
                  <h3 className="text-base sm:text-lg font-semibold text-white">Distribution</h3>
                </div>
                <div className="space-y-1 sm:space-y-2">
                  {(Array.isArray(movie.cast) ? movie.cast : [movie.cast]).slice(0, 5).map((actor, i) => (
                    <p key={i} className="text-sm sm:text-base text-[#94A3B8]">{actor}</p>
                  ))}
                </div>
              </div>
            )}

            {/* Director */}
            {movie.director && (
              <div className="bg-white/5 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-white/5">
                <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-[#7C3AED]" />
                  <h3 className="text-base sm:text-lg font-semibold text-white">Réalisateur</h3>
                </div>
                <p className="text-sm sm:text-base text-[#94A3B8]">{movie.director}</p>
              </div>
            )}

            {/* Duration */}
            {movie.duration && (
              <div className="bg-white/5 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-white/5">
                <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-[#7C3AED]" />
                  <h3 className="text-base sm:text-lg font-semibold text-white">Durée</h3>
                </div>
                <p className="text-sm sm:text-base text-[#94A3B8]">{movie.duration}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Similar Movies */}
      {similarMovies.length > 0 && (
        <section className="py-8 sm:py-12 md:py-16">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12">
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-6 sm:mb-8">Titres similaires</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 md:gap-6">
              {similarMovies.map((m) => (
                <ContentCard key={m.id} item={m} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Video Player Modal */}
      <Dialog open={showPlayer} onOpenChange={setShowPlayer}>
        <DialogContent className="max-w-7xl w-[95vw] h-[90vh] p-0 bg-black border-white/10 overflow-hidden">
          <div className="relative w-full h-full bg-black">
            {movie.videos?.[0]?.video_url ? (
              <VideoPlayer
                src={movie.videos[0].video_url}
                poster={movie.backdrop}
                title={movie.title}
                onClose={() => setShowPlayer(false)}
                onSaveProgress={saveProgress}
                initialTime={watchProgress?.progress_seconds || 0}
                autoPlay={true}
              />
            ) : movie.trailer_url ? (
              <>
                <button
                  onClick={() => setShowPlayer(false)}
                  className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
                <iframe
                  src={movie.trailer_url}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center">
                <button
                  onClick={() => setShowPlayer(false)}
                  className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
                <img
                  src={movie.backdrop}
                  alt={movie.title}
                  className="w-full h-full object-cover opacity-50 absolute inset-0"
                />
                <div className="relative z-10 text-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#7C3AED] flex items-center justify-center mb-4 animate-pulse mx-auto">
                    <Play className="w-10 h-10 sm:w-12 sm:h-12 text-white fill-white ml-1" />
                  </div>
                  <p className="text-white text-lg sm:text-xl font-semibold">Lecture de {movie.title}</p>
                  <p className="text-[#94A3B8] mt-2 text-sm sm:text-base">Démo - Lecteur vidéo</p>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
};
