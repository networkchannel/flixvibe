import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Plus, Star, Check, Tv, Clock, Info, Lock, Shield } from 'lucide-react';
import { watchlistApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export const ContentCard = ({ item, onWatchlistChange }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [loading, setLoading] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const isSeries = item.type === 'series';
  const detailPath = isSeries ? `/series/${item.id}` : `/movie/${item.id}`;
  const isLockedMature = item.is_locked_mature || false;

  // Use poster in landscape format (will crop), fallback to backdrop
  const imageUrl = item.poster || item.backdrop;
  const logoUrl = item.logo; // Logo if available

  const handleWatchlistToggle = async (e) => {
    e.stopPropagation();
    
    // Empêcher l'ajout à la liste si le contenu est verrouillé
    if (isLockedMature) {
      toast.error(item.lock_reason || "Ce contenu n'est pas accessible");
      return;
    }
    
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setLoading(true);
    try {
      if (inWatchlist) {
        await watchlistApi.remove(item.id, item.type);
        setInWatchlist(false);
        toast.success('Retiré de votre liste');
        onWatchlistChange?.();
      } else {
        await watchlistApi.add(item.id, item.type);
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

  const handleCardClick = () => {
    if (isLockedMature) {
      toast.error(item.lock_reason || "Ce contenu n'est pas accessible");
      return;
    }
    navigate(detailPath);
  };

  return (
    <div
      data-testid={`content-card-${item.id}`}
      className={`relative group cursor-pointer rounded-xl overflow-hidden bg-[#141414] border border-white/5 transition-all duration-300 hover:scale-[1.02] hover:z-20 aspect-video ${
        isLockedMature ? 'hover:border-red-500/50 hover:shadow-[0_10px_40px_rgba(239,68,68,0.2)]' : 'hover:border-[#7C3AED]/50 hover:shadow-[0_10px_40px_rgba(124,58,237,0.2)]'
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleCardClick}
    >
      {/* Image - Landscape format with poster cropped or backdrop */}
      <img
        src={imageUrl}
        alt={item.title}
        className={`w-full h-full object-cover transition-all duration-500 ${
          isLockedMature ? 'blur-sm group-hover:blur-md' : 'group-hover:scale-105'
        }`}
        loading="lazy"
      />

      {/* Mature Content Lock Overlay */}
      {isLockedMature && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
          <div className="text-center px-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/20 border-2 border-red-500 mb-4">
              <Lock className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-white font-bold text-lg mb-2">{item.title}</h3>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/20 border border-red-500/50 mb-3">
              <Shield className="w-4 h-4 text-red-400" />
              <span className="text-red-400 text-sm font-semibold">Contenu 18+</span>
            </div>
            <p className="text-[#94A3B8] text-sm max-w-xs mx-auto">
              Ce contenu est disponible mais vous n'y avez pas accès.
            </p>
            <p className="text-[#64748B] text-xs mt-2">
              Activez le contenu mature dans votre profil
            </p>
          </div>
        </div>
      )}

      {/* Gradient Overlay - Only visible on hover for unlocked content */}
      {!isLockedMature && (
        <div className={`absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/40 transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`} />
      )}

      {/* Content Info - Only visible on hover for unlocked content */}
      {!isLockedMature && (
        <div className={`absolute inset-0 p-3 sm:p-4 flex flex-col justify-between transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
          {/* Top Badges */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isSeries && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#7C3AED] backdrop-blur-sm">
                  <Tv className="w-3 h-3 text-white" />
                  <span className="text-xs font-bold text-white">Série</span>
                </div>
              )}
              {item.is_avant_premiere && (
                <div className="px-2 py-1 rounded-md bg-[#F59E0B] text-black text-xs font-bold">
                  Avant-Première
                </div>
              )}
            </div>
            {item.rating && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-black/70 backdrop-blur-sm">
                <Star className="w-3 h-3 text-[#F59E0B] fill-current" />
                <span className="text-xs font-bold text-white">{item.rating}</span>
              </div>
            )}
          </div>

          {/* Bottom Info */}
          <div>
            <h3 className="font-bold text-white text-sm sm:text-base mb-2 line-clamp-2">
              {item.title}
            </h3>
            
            <div className="flex items-center gap-2 text-xs text-[#94A3B8] mb-2">
              <span className="font-mono">{item.year}</span>
              {item.duration && (
                <>
                  <span className="w-1 h-1 rounded-full bg-[#94A3B8]" />
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {item.duration}
                  </span>
                </>
              )}
              {item.seasons_count && (
                <>
                  <span className="w-1 h-1 rounded-full bg-[#94A3B8]" />
                  <span>{item.seasons_count} saison{item.seasons_count > 1 ? 's' : ''}</span>
                </>
              )}
            </div>

            {/* Genres */}
            <p className="text-xs text-[#94A3B8] line-clamp-2 mb-3">
              {item.genres?.slice(0, 3).join(' • ')}
            </p>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(detailPath);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-white text-black font-semibold text-sm hover:bg-white/90 transition-colors"
              >
                <Play className="w-4 h-4 fill-black" />
                <span>Lecture</span>
              </button>
              <button
                onClick={handleWatchlistToggle}
                disabled={loading}
                className={`p-2 rounded-lg transition-all ${inWatchlist ? 'bg-[#7C3AED] text-white' : 'bg-white/20 text-white hover:bg-white/30'}`}
              >
                {inWatchlist ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(detailPath);
                }}
                className="p-2 rounded-lg bg-white/20 text-white hover:bg-white/30 transition-all"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
