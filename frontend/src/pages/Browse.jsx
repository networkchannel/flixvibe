import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MovieCard } from '../components/MovieCard';
import { moviesApi } from '../lib/api';
import { CATEGORIES } from '../data/movies';
import { Filter, Grid, List, SlidersHorizontal } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

export const Browse = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || 'all');
  const [sortBy, setSortBy] = useState('rating');
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    const fetchMovies = async () => {
      setLoading(true);
      try {
        let response;
        if (activeCategory === 'all') {
          response = await moviesApi.getAll();
        } else {
          response = await moviesApi.getByCategory(activeCategory);
        }
        
        let sortedMovies = [...response.data];
        if (sortBy === 'rating') {
          sortedMovies.sort((a, b) => b.rating - a.rating);
        } else if (sortBy === 'year') {
          sortedMovies.sort((a, b) => b.year - a.year);
        } else if (sortBy === 'title') {
          sortedMovies.sort((a, b) => a.title.localeCompare(b.title));
        }
        
        setMovies(sortedMovies);
      } catch (error) {
        console.error('Failed to fetch movies:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchMovies();
  }, [activeCategory, sortBy]);

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    if (category === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', category);
    }
    setSearchParams(searchParams);
  };

  return (
    <main data-testid="browse-page" className="min-h-screen bg-[#050505] pt-24 pb-16">
      <div className="max-w-[1600px] mx-auto px-6 md:px-12">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-black text-white mb-2">Explorer</h1>
          <p className="text-[#94A3B8]">Découvrez notre catalogue de films et séries</p>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-col lg:flex-row gap-6 mb-10">
          {/* Categories */}
          <div className="flex-1">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleCategoryChange('all')}
                data-testid="category-all"
                className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
                  activeCategory === 'all'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white shadow-[0_0_20px_rgba(124,58,237,0.3)]'
                    : 'bg-[#141414] text-[#94A3B8] border border-white/10 hover:border-[#7C3AED]/50 hover:text-white'
                }`}
              >
                Tout
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
                  data-testid={`category-${cat.id}`}
                  className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
                    activeCategory === cat.id
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white shadow-[0_0_20px_rgba(124,58,237,0.3)]'
                      : 'bg-[#141414] text-[#94A3B8] border border-white/10 hover:border-[#7C3AED]/50 hover:text-white'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Sort & View */}
          <div className="flex items-center gap-4">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger data-testid="sort-select" className="w-40 bg-[#141414] border-white/10 text-white">
                <SlidersHorizontal className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#141414] border-white/10">
                <SelectItem value="rating">Note</SelectItem>
                <SelectItem value="year">Année</SelectItem>
                <SelectItem value="title">Titre</SelectItem>
              </SelectContent>
            </Select>

            <div className="hidden md:flex items-center gap-1 bg-[#141414] rounded-lg p-1 border border-white/10">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'grid' ? 'bg-[#7C3AED] text-white' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'list' ? 'bg-[#7C3AED] text-white' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-[#94A3B8] text-sm">
            <span className="text-white font-semibold">{movies.length}</span> résultats
          </p>
        </div>

        {/* Movies Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="aspect-[2/3] skeleton rounded-xl" />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <div className="text-center py-20">
            <Filter className="w-16 h-16 text-[#475569] mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">Aucun résultat</h3>
            <p className="text-[#94A3B8]">Essayez de modifier vos filtres</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {movies.map((movie, index) => (
              <div
                key={movie.id}
                className="animate-fadeIn"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <MovieCard movie={movie} />
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
