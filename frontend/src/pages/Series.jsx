import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ContentCard } from '../components/ContentCard';
import { seriesApi, trendingApi } from '../lib/api';
import { Filter, SlidersHorizontal, TrendingUp, Star, Sparkles, Tv, Wand2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import api from '../lib/api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

export const Series = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [series, setSeries] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeGenre, setActiveGenre] = useState(searchParams.get('genre') || 'all');
  const [sortBy, setSortBy] = useState('trending');
  const { user } = useAuth();
  
  // AI Recommendations
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [showAiResults, setShowAiResults] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState([]);

  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const response = await seriesApi.getGenres();
        setGenres(response.data);
      } catch (error) {
        console.error('Failed to fetch genres:', error);
      }
    };
    fetchGenres();
  }, []);

  useEffect(() => {
    const fetchSeries = async () => {
      setLoading(true);
      try {
        const params = activeGenre !== 'all' ? { genre: activeGenre } : {};
        const response = await seriesApi.getAll(params);
        
        let sortedSeries = [...response.data];
        if (sortBy === 'trending') {
          // Trier par popularité simulée (par ID pour l'instant)
          sortedSeries.sort((a, b) => (b.id || 0) - (a.id || 0));
        } else if (sortBy === 'rating') {
          sortedSeries.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        } else if (sortBy === 'year') {
          sortedSeries.sort((a, b) => (b.year || 0) - (a.year || 0));
        } else if (sortBy === 'title') {
          sortedSeries.sort((a, b) => a.title.localeCompare(b.title));
        }
        
        setSeries(sortedSeries);
      } catch (error) {
        console.error('Failed to fetch series:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSeries();
  }, [activeGenre, sortBy]);

  const handleGenreChange = (genre) => {
    setActiveGenre(genre);
    if (genre === 'all') {
      searchParams.delete('genre');
    } else {
      searchParams.set('genre', genre);
    }
    setSearchParams(searchParams);
  };

  const handleAiSearch = async (e) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    
    setAiLoading(true);
    try {
      const token = localStorage.getItem('flixvibe_token');
      const response = await api.post('/content/ai-recommend', {
        query: aiQuery,
        content_type: 'series'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setAiRecommendations(response.data.recommendations || []);
      setShowAiResults(true);
      toast.success(`${response.data.count} séries recommandées par l'IA ✨`);
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error(error.response.data.detail || 'Abonnement Cinéphile ou Premium requis pour l\'IA');
      } else {
        toast.error('Erreur lors de la recommandation IA');
      }
    } finally {
      setAiLoading(false);
    }
  };

  const clearAiResults = () => {
    setShowAiResults(false);
    setAiQuery('');
    setAiRecommendations([]);
  };

  return (
    <main data-testid="series-page" className="min-h-screen bg-[#050505] pt-4 sm:pt-6 pb-16">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB]">
              <Tv className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white bg-gradient-to-r from-white to-[#94A3B8] bg-clip-text text-transparent">
              Séries TV
            </h1>
          </div>
          <p className="text-base text-[#94A3B8]">
            Explorez <span className="text-white font-semibold">{series.length}</span> séries captivantes
          </p>
        </div>

        {/* AI Recommendation Search */}
        <div className="mb-8">
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-[#7C3AED] via-[#2563EB] to-[#7C3AED] rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity"></div>
            <div className="relative bg-gradient-to-r from-[#7C3AED]/10 to-[#2563EB]/10 border border-[#7C3AED]/30 rounded-2xl p-4 sm:p-6">
              <div className="flex items-start sm:items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex-shrink-0">
                  <Wand2 className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-white flex flex-wrap items-center gap-2">
                    Recommandation IA ✨
                    <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white text-xs font-semibold">
                      Cinéphile+
                    </span>
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-1">Décrivez ce que vous cherchez, l'IA vous recommande les meilleures séries</p>
                </div>
              </div>
              <form onSubmit={handleAiSearch} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="Ex: série policière sombre, comédie feel-good, thriller psychologique..."
                  className="flex-1 bg-[#0F0F0F] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-[#475569] focus:border-[#7C3AED]/50 focus:outline-none text-sm"
                  disabled={aiLoading}
                />
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={aiLoading || !aiQuery.trim()}
                    className="flex-1 sm:flex-initial px-6 py-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-semibold hover:shadow-lg hover:shadow-[#7C3AED]/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Analyse...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        <span>Recommander</span>
                      </>
                    )}
                  </button>
                  {showAiResults && (
                    <button
                      type="button"
                      onClick={clearAiResults}
                      className="px-4 py-3 rounded-xl bg-white/5 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                    >
                      Réinitialiser
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* AI Results */}
        {showAiResults && aiRecommendations.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#7C3AED]" />
                Recommandations IA pour "{aiQuery}"
              </h3>
              <span className="text-sm text-[#94A3B8]">{aiRecommendations.length} résultats</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
              {aiRecommendations.map((s) => (
                <ContentCard key={s.id} item={s} />
              ))}
            </div>
            <div className="border-t border-white/10 pt-8"></div>
          </div>
        )}

        {/* Filters Section - Improved Design */}
        <div className="mb-8 space-y-6">
          {/* Filter Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white/5">
                <Filter className="w-5 h-5 text-[#7C3AED]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Filtres</h2>
                <p className="text-xs text-[#64748B]">Personnalisez votre sélection</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-[#94A3B8] bg-white/5 px-4 py-2 rounded-lg border border-white/10">
                <TrendingUp className="w-4 h-4" />
                <span className="font-semibold">{series.length}</span>
                <span className="text-[#64748B] hidden xs:inline">résultats</span>
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-36 sm:w-48 bg-white/5 border-white/10 text-white text-sm hover:bg-white/10 transition-colors">
                  <SlidersHorizontal className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#141414] border-white/10">
                  <SelectItem value="trending">🔥 Tendances</SelectItem>
                  <SelectItem value="rating">⭐ Note</SelectItem>
                  <SelectItem value="year">📅 Année</SelectItem>
                  <SelectItem value="title">🔤 Titre</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Genres Dropdown - Clean Design */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <Select value={activeGenre} onValueChange={handleGenreChange}>
              <SelectTrigger className="w-full sm:w-64 bg-white/5 border-white/10 text-white hover:bg-white/10 transition-colors">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Tous les genres" />
              </SelectTrigger>
              <SelectContent className="bg-[#141414] border-white/10 max-h-[400px]">
                <SelectItem value="all">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>Toutes les séries</span>
                  </div>
                </SelectItem>
                {genres.map((genre) => (
                  <SelectItem key={genre} value={genre}>
                    {genre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {activeGenre !== 'all' && (
              <div className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white text-sm font-semibold text-center">
                {activeGenre}
              </div>
            )}
          </div>
        </div>

        {/* Series Grid - Modern Cards */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-gradient-to-b from-white/10 to-white/5 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : series.length === 0 ? (
          <div className="text-center py-32">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/5 mb-6">
              <Filter className="w-10 h-10 text-[#475569]" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">Aucune série trouvée</h3>
            <p className="text-[#94A3B8] text-lg">Essayez de modifier vos filtres</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {series.map((s) => (
              <ContentCard key={s.id} item={s} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
