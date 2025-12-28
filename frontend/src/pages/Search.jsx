import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import { contentApi } from '../lib/api';
import { ContentCard } from '../components/ContentCard';

export const Search = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query) {
      const searchContent = async () => {
        setLoading(true);
        try {
          const response = await contentApi.search(query);
          setResults(response.data);
        } catch (error) {
          console.error('Search failed:', error);
        } finally {
          setLoading(false);
        }
      };
      searchContent();
    }
  }, [query]);

  return (
    <main data-testid="search-page" className="min-h-screen bg-[#050505] pt-20 sm:pt-24 pb-16">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12">
        {/* Header */}
        <div className="mb-6 sm:mb-10">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-2">
            Résultats pour "{query}"
          </h1>
          <p className="text-sm sm:text-base text-[#94A3B8]">
            {results.length} {results.length === 1 ? 'résultat trouvé' : 'résultats trouvés'}
          </p>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-white/10 rounded-lg sm:rounded-xl animate-pulse" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-16 sm:py-20">
            <SearchIcon className="w-12 h-12 sm:w-16 sm:h-16 text-[#475569] mx-auto mb-4" />
            <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">Aucun résultat</h3>
            <p className="text-sm sm:text-base text-[#94A3B8]">Essayez avec d'autres mots-clés</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
            {results.map((item, index) => (
              <div
                key={`${item.type}-${item.id}`}
                className="animate-in fade-in duration-500"
                style={{ animationDelay: `${Math.min(index * 50, 500)}ms` }}
              >
                <ContentCard item={item} />
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
