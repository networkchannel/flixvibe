import { useState, useEffect } from 'react';
import { Hero } from '../components/Hero';
import { CategoryRow } from '../components/CategoryRow';
import { ContinueWatchingRow } from '../components/ContinueWatchingRow';
import { moviesApi, seriesApi, trendingApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, Trophy } from 'lucide-react';

export const Home = () => {
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [globalTrending, setGlobalTrending] = useState([]);
  const [weeklyTrending, setWeeklyTrending] = useState([]);
  const [series, setSeries] = useState([]);
  const [newReleases, setNewReleases] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const promises = [
          moviesApi.getByCategory('trending'),
          seriesApi.getAll({ limit: 15 }),
          moviesApi.getByCategory('new-releases'),
          moviesApi.getByCategory('top-rated'),
          trendingApi.getGlobal(15),
          trendingApi.getWeekly(15)
        ];

        const results = await Promise.all(promises);
        
        setTrendingMovies(results[0].data);
        setSeries(results[1].data);
        setNewReleases(results[2].data);
        setTopRated(results[3].data);
        setGlobalTrending(results[4].data);
        setWeeklyTrending(results[5].data);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      }
    };
    fetchData();
  }, [isAuthenticated]);

  return (
    <main data-testid="home-page" className="min-h-screen bg-[#050505]">
      <Hero />
      
      {/* Categories - All Landscape Format */}
      <div className="mt-0 sm:-mt-2 md:-mt-4 lg:-mt-8 relative z-10 space-y-2 pt-2 sm:pt-4 md:pt-6">
        {/* Continue Watching */}
        {isAuthenticated && <ContinueWatchingRow />}

        {/* Top Tendances de la semaine */}
        {weeklyTrending.length > 0 && (
          <CategoryRow 
            title={<span className="flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-[#FF6B6B]" />
              Top Tendances - 7 jours
            </span>}
            category="weekly-trending" 
            initialItems={weeklyTrending.slice(0, 12)} 
          />
        )}

        {/* Top Global (Plus vus) */}
        {globalTrending.length > 0 && (
          <CategoryRow 
            title={<span className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-[#FFD700]" />
              Plus Vus de Tous les Temps
            </span>}
            category="global-trending" 
            initialItems={globalTrending.slice(0, 12)} 
          />
        )}
        
        <CategoryRow 
          title="🔥 Tendances" 
          category="trending" 
          initialItems={trendingMovies.slice(0, 12)} 
        />
        
        {newReleases.length > 0 && (
          <CategoryRow 
            title="✨ Nouveautés" 
            category="new-releases" 
            initialItems={newReleases.slice(0, 12)}
          />
        )}
        
        {series.length > 0 && (
          <CategoryRow 
            title="📺 Séries populaires" 
            category="series" 
            contentType="series" 
            initialItems={series}
          />
        )}

        {topRated.length > 0 && (
          <CategoryRow 
            title="⭐ Les mieux notés" 
            category="top-rated" 
            initialItems={topRated.slice(0, 12)}
          />
        )}
        
        <CategoryRow title="💥 Action" category="action" />
        <CategoryRow title="🎭 Drame" category="drame" />
        <CategoryRow title="😂 Comédie" category="comédie" />
        <CategoryRow title="💘 Romance" category="romance" />
      </div>
    </main>
  );
};
