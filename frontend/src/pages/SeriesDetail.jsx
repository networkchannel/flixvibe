import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Plus, Check, Star, Clock, Calendar, Users, ChevronLeft, X, Volume2, VolumeX, Lock } from 'lucide-react';
import { seriesApi, watchlistApi, watchProgressApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { ContentCard } from '../components/ContentCard';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { VideoPlayer } from '../components/VideoPlayer';

export const SeriesDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [series, setSeries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [episodes, setEpisodes] = useState([]);
  const [showPlayer, setShowPlayer] = useState(false);
  const [currentEpisode, setCurrentEpisode] = useState(null);
  const [watchProgress, setWatchProgress] = useState({});

  useEffect(() => {
    const fetchSeries = async () => {
      setLoading(true);
      try {
        const response = await seriesApi.getById(id);
        setSeries(response.data);
        
        // Set episodes from first season
        if (response.data.seasons?.length > 0) {
          setEpisodes(response.data.seasons[0]?.episodes || []);
        }

        if (isAuthenticated) {
          const watchlistRes = await watchlistApi.check(id);
          setInWatchlist(watchlistRes.data.in_watchlist);
          
          // Fetch watch progress
          try {
            const progressRes = await watchProgressApi.get(id, 'series');
            setWatchProgress(progressRes.data);
          } catch (error) {
            // No progress yet
          }
        }
      } catch (error) {
        console.error('Failed to fetch series:', error);
        navigate('/series');
      } finally {
        setLoading(false);
      }
    };
    fetchSeries();
    window.scrollTo(0, 0);
  }, [id, isAuthenticated, navigate]);

  useEffect(() => {
    if (series?.seasons) {
      const season = series.seasons.find(s => s.season_number === selectedSeason);
      setEpisodes(season?.episodes || []);
    }
  }, [selectedSeason, series]);

  const handleWatchlistToggle = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      if (inWatchlist) {
        await watchlistApi.remove(series.id, 'series');
        setInWatchlist(false);
        toast.success('Retiré de votre liste');
      } else {
        await watchlistApi.add(series.id, 'series');
        setInWatchlist(true);
        toast.success('Ajouté à votre liste');
      }
    } catch (error) {
      toast.error('Une erreur est survenue');
    }
  };

  const playEpisode = (episode) => {
    // Check if episode is locked
    if (isEpisodeLocked(episode)) {
      if (!isAuthenticated) {
        toast.error('Cet épisode est réservé aux utilisateurs inscrits', {
          description: 'Inscrivez-vous gratuitement pour débloquer le 1er épisode de chaque série',
          action: {
            label: "S'inscrire",
            onClick: () => navigate('/register')
          }
        });
      } else {
        toast.error('Cet épisode est réservé aux abonnés Premium', {
          description: 'Passez à un abonnement payant pour débloquer tous les épisodes',
          action: {
            label: 'Voir les offres',
            onClick: () => navigate('/subscriptions')
          }
        });
      }
      return;
    }
    
    setCurrentEpisode(episode);
    setShowPlayer(true);
  };

  const isEpisodeLocked = (episode) => {
    // Non-authenticated users and free users (decouverte) can only watch first episode of season 1
    if (!isAuthenticated || user?.subscription === 'decouverte') {
      return !(selectedSeason === 1 && episode.episode_number === 1);
    }
    return false;
  };

  const saveProgress = async (currentTime, duration) => {
    if (!currentEpisode || !isAuthenticated) return;

    try {
      await watchProgressApi.save({
        content_id: parseInt(id),
        content_type: 'series',
        progress_seconds: Math.floor(currentTime),
        duration_seconds: Math.floor(duration),
        season_number: selectedSeason,
        episode_number: currentEpisode.episode_number
      });
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!series) return null;

  return (
    <main data-testid="series-detail-page" className="min-h-screen bg-[#050505]">
      {/* Hero Section */}
      <section className="relative h-[50vh] sm:h-[60vh] md:h-[70vh]">
        <div className="absolute inset-0">
          <img
            src={series.backdrop || series.poster}
            alt={series.title}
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
        <div className="relative z-10 h-full flex items-end pb-8 sm:pb-12 md:pb-16 px-4 sm:px-6 md:px-12 lg:px-16 max-w-[1600px] mx-auto">
          <div className="flex flex-col md:flex-row gap-6 md:gap-12 items-start w-full">
            {/* Poster */}
            <div className="hidden md:block w-48 lg:w-64 flex-shrink-0">
              <img
                src={series.poster}
                alt={series.title}
                className="w-full rounded-2xl shadow-2xl border border-white/10"
              />
            </div>

            {/* Info */}
            <div className="flex-1 max-w-2xl">
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                <span className="px-2 sm:px-3 py-1 rounded-md bg-[#7C3AED] text-white text-xs font-bold">Série</span>
                {series.rating && (
                  <span className="flex items-center gap-1 px-2 sm:px-3 py-1 rounded-md bg-[#F59E0B]/20 text-[#F59E0B]">
                    <Star className="w-3 h-3 sm:w-4 sm:h-4 fill-current" />
                    <span className="font-bold text-sm">{series.rating}</span>
                  </span>
                )}
                <span className="px-2 sm:px-3 py-1 rounded-md bg-white/10 text-white font-mono text-xs sm:text-sm">
                  {series.year}
                </span>
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black mb-3 sm:mb-4 leading-tight">
                {series.title}
              </h1>

              {/* Stats */}
              <div className="flex flex-wrap gap-3 sm:gap-4 mb-4 sm:mb-6 text-xs sm:text-sm text-[#94A3B8]">
                <span>{series.seasons_count} saison{series.seasons_count > 1 ? 's' : ''}</span>
                <span>•</span>
                <span>{series.episodes_count} épisodes</span>
              </div>

              {/* Genres */}
              <div className="flex flex-wrap gap-2 mb-4 sm:mb-6">
                {series.genres?.map((genre) => (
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
                {series.description}
              </p>

              {/* Buttons */}
              <div className="flex flex-wrap gap-3 sm:gap-4">
                {episodes.length > 0 && (
                  <button
                    onClick={() => playEpisode(episodes[0])}
                    data-testid="play-series-button"
                    className="flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-4 rounded-full bg-white text-black font-bold text-sm sm:text-lg hover:bg-white/90 transition-all duration-300 hover:scale-105"
                  >
                    <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-black" />
                    Regarder S1 E1
                  </button>
                )}
                <button
                  onClick={handleWatchlistToggle}
                  data-testid="detail-watchlist-button"
                  className={`flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-4 rounded-full font-semibold text-sm sm:text-lg transition-all duration-300 hover:scale-105 ${
                    inWatchlist
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-white/10 text-white hover:bg-white/20 border border-white/10'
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

      {/* Episodes Section */}
      <section className="py-8 sm:py-12 md:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12">
          {/* Season Tabs */}
          {series.seasons_count > 0 && (
            <div className="flex items-center gap-2 sm:gap-4 mb-6 sm:mb-8 overflow-x-auto pb-2">
              <h2 className="text-lg sm:text-xl font-bold text-white flex-shrink-0">Épisodes</h2>
              <div className="flex gap-2">
                {Array.from({ length: series.seasons_count }, (_, i) => i + 1).map((num) => (
                  <button
                    key={num}
                    onClick={() => setSelectedSeason(num)}
                    className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all flex-shrink-0 ${
                      selectedSeason === num
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-white/5 text-[#94A3B8] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Saison {num}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Episodes List */}
          <div className="space-y-3 sm:space-y-4">
            {episodes.map((episode) => {
              const locked = isEpisodeLocked(episode);
              return (
                <div
                  key={episode.id}
                  onClick={() => playEpisode(episode)}
                  className={`flex flex-col sm:flex-row gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl bg-white/5 border border-white/5 transition-all group ${
                    locked ? 'cursor-not-allowed opacity-60' : 'hover:bg-white/10 cursor-pointer'
                  }`}
                >
                  {/* Thumbnail */}
                  <div className="relative w-full sm:w-48 md:w-56 flex-shrink-0 aspect-video rounded-lg overflow-hidden">
                    <img
                      src={episode.thumbnail_url || series.backdrop}
                      alt={episode.title}
                      className={`w-full h-full object-cover transition-transform duration-300 ${
                        !locked && 'group-hover:scale-105'
                      }`}
                    />
                    {locked ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                        <div className="flex flex-col items-center gap-2">
                          <Lock className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
                          <span className="text-white text-xs font-semibold">Premium</span>
                        </div>
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="w-10 h-10 sm:w-12 sm:h-12 text-white fill-white" />
                      </div>
                    )}
                    {episode.duration_minutes && (
                      <span className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/70 text-white text-xs font-mono">
                        {episode.duration_minutes}m
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1 sm:mb-2">
                      <h3 className="font-semibold text-white text-sm sm:text-base flex items-center gap-2">
                        {episode.episode_number}. {episode.title}
                        {locked && <Lock className="w-4 h-4 text-[#7C3AED]" />}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-[#94A3B8] line-clamp-2">
                      {episode.description}
                    </p>
                  </div>
                </div>
              );
            })}

            {episodes.length === 0 && (
              <div className="text-center py-12 sm:py-16">
                <p className="text-[#94A3B8]">Aucun épisode disponible pour cette saison</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Video Player Modal */}
      <Dialog open={showPlayer} onOpenChange={setShowPlayer}>
        <DialogContent className="max-w-7xl w-[95vw] h-[90vh] p-0 bg-black border-white/10 overflow-hidden">
          <div className="relative w-full h-full bg-black">
            {currentEpisode?.videos?.[0]?.video_url ? (
              <VideoPlayer
                src={currentEpisode.videos[0].video_url}
                poster={currentEpisode?.thumbnail_url || series.backdrop}
                title={`${series.title} - S${selectedSeason}E${currentEpisode.episode_number} - ${currentEpisode.title}`}
                onClose={() => setShowPlayer(false)}
                onSaveProgress={saveProgress}
                initialTime={watchProgress?.season_number === selectedSeason && watchProgress?.episode_number === currentEpisode.episode_number ? watchProgress.progress_seconds : 0}
                autoPlay={true}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center">
                <button
                  onClick={() => setShowPlayer(false)}
                  className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
                <img
                  src={currentEpisode?.thumbnail_url || series.backdrop}
                  alt={currentEpisode?.title}
                  className="w-full h-full object-cover opacity-50 absolute inset-0"
                />
                <div className="relative z-10 text-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#7C3AED] flex items-center justify-center mb-4 animate-pulse mx-auto">
                    <Play className="w-10 h-10 sm:w-12 sm:h-12 text-white fill-white ml-1" />
                  </div>
                  <p className="text-white text-lg sm:text-xl font-semibold">{currentEpisode?.title}</p>
                  <p className="text-[#94A3B8] mt-2 text-sm sm:text-base">Lecture en cours...</p>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
};
