import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2 } from 'lucide-react';
import { watchlistApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ContentCard } from '../components/ContentCard';
import { toast } from 'sonner';

export const Watchlist = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  const fetchWatchlist = async () => {
    try {
      const response = await watchlistApi.get();
      setItems(response.data);
    } catch (error) {
      console.error('Failed to fetch watchlist:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchWatchlist();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const handleRemove = async (item) => {
    try {
      await watchlistApi.remove(item.id, item.type);
      setItems(items.filter(i => i.id !== item.id || i.type !== item.type));
      toast.success('Retiré de votre liste');
    } catch (error) {
      toast.error('Une erreur est survenue');
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-[#050505] pt-20 sm:pt-24 pb-16 flex items-center justify-center px-4">
        <div className="text-center">
          <Heart className="w-12 h-12 sm:w-16 sm:h-16 text-[#475569] mx-auto mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">Connectez-vous</h2>
          <p className="text-sm sm:text-base text-[#94A3B8] mb-6">Pour accéder à votre liste de favoris</p>
          <Link
            to="/login"
            className="inline-flex px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold hover:shadow-[0_0_25px_rgba(124,58,237,0.4)] transition-all"
          >
            Se connecter
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main data-testid="watchlist-page" className="min-h-screen bg-[#050505] pt-20 sm:pt-24 pb-16">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12">
        {/* Header */}
        <div className="mb-6 sm:mb-10">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-2">Ma Liste</h1>
          <p className="text-sm sm:text-base text-[#94A3B8]">
            {items.length} {items.length === 1 ? 'titre' : 'titres'} dans votre liste
          </p>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-white/10 rounded-lg sm:rounded-xl animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 sm:py-20">
            <Heart className="w-12 h-12 sm:w-16 sm:h-16 text-[#475569] mx-auto mb-4" />
            <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">Votre liste est vide</h3>
            <p className="text-sm sm:text-base text-[#94A3B8] mb-6">Ajoutez des films et séries pour les retrouver ici</p>
            <Link
              to="/movies"
              className="inline-flex px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold hover:shadow-[0_0_25px_rgba(124,58,237,0.4)] transition-all"
            >
              Explorer le catalogue
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
            {items.map((item, index) => (
              <div
                key={`${item.type}-${item.id}`}
                className="relative group animate-in fade-in duration-500"
                style={{ animationDelay: `${Math.min(index * 50, 500)}ms` }}
              >
                <ContentCard item={item} onWatchlistChange={fetchWatchlist} />
                <button
                  onClick={() => handleRemove(item)}
                  data-testid={`remove-${item.id}`}
                  className="absolute top-2 left-2 sm:top-3 sm:left-3 p-1.5 sm:p-2 rounded-full bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 z-10"
                >
                  <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
