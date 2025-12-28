import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Plus, Star, Check } from 'lucide-react';
import { watchlistApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export const MovieCard = ({ movie, onWatchlistChange }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [loading, setLoading] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleWatchlistToggle = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setLoading(true);
    try {
      if (inWatchlist) {
        await watchlistApi.remove(movie.id);
        setInWatchlist(false);
        toast.success('Retiré de votre liste');
        onWatchlistChange?.();
      } else {
        await watchlistApi.add(movie.id);
        setInWatchlist(true);
        toast.success('Ajouté à votre liste');
        onWatchlistChange?.();
      }
    } catch (error) {
      if (error.response?.status === 400) {
        setInWatchlist(true);
      } else {
        toast.error('Une erreur est survenue');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-testid={`movie-card-${movie.id}`}
      className="movie-card relative group cursor-pointer rounded-xl overflow-hidden aspect-[2/3] bg-[#141414] border border-white/5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => navigate(`/movie/${movie.id}`)}
    >
      {/* Poster Image */}
      <img
        src={movie.poster_url || movie.poster}
        alt={movie.title}
        className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-110"
        loading="lazy"
      />

      {/* Subtle Overlay on Hover */}
      <div
        className={`absolute inset-0 bg-black/20 transition-opacity duration-300 ${
          isHovered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Hover Actions */}
      <div
        className={`absolute inset-0 flex items-center justify-center gap-2 transition-all duration-300 ${
          isHovered ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <button
          data-testid={`play-button-${movie.id}`}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/movie/${movie.id}`);
          }}
          className="flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white text-black font-semibold text-sm hover:bg-white/90 transition-all hover:scale-110 shadow-2xl"
        >
          <Play className="w-5 h-5 fill-black" />
          Lecture
        </button>
        <button
          data-testid={`watchlist-button-${movie.id}`}
          onClick={handleWatchlistToggle}
          disabled={loading}
          className={`p-3 rounded-full transition-all hover:scale-110 shadow-2xl ${
            inWatchlist
              ? 'bg-[#7C3AED] text-white'
              : 'bg-white/90 text-black hover:bg-white'
          }`}
        >
          {inWatchlist ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};
