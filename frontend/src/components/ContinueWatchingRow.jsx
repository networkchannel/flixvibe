import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Clock } from 'lucide-react';
import { watchProgressApi } from '../lib/api';
import { motion } from 'framer-motion';

export const ContinueWatchingRow = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchContinueWatching();
  }, []);

  const fetchContinueWatching = async () => {
    try {
      const response = await watchProgressApi.getContinueWatching();
      setItems(response.data);
    } catch (error) {
      console.error('Failed to fetch continue watching:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || items.length === 0) return null;

  const formatProgress = (progress) => {
    const percent = (progress.progress_seconds / progress.duration_seconds) * 100;
    return Math.round(percent);
  };

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const handleClick = (item) => {
    if (item.type === 'series') {
      navigate(`/series/${item.id}`);
    } else {
      navigate(`/movie/${item.id}`);
    }
  };

  return (
    <section className="py-8 px-4 sm:px-6 md:px-12 max-w-[1600px] mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Clock className="w-6 h-6 text-[#7C3AED]" />
        <h2 className="text-2xl font-bold text-white">Reprendre la lecture</h2>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {items.map((item) => (
          <motion.div
            key={`${item.type}-${item.id}`}
            onClick={() => handleClick(item)}
            whileHover={{ scale: 1.05 }}
            className="group cursor-pointer"
          >
            <div className="relative aspect-video rounded-lg overflow-hidden bg-white/5 mb-2">
              <img
                src={item.backdrop || item.poster}
                alt={item.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
              />
              
              {/* Progress Bar */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                <div
                  className="h-full bg-[#7C3AED]"
                  style={{ width: `${formatProgress(item.watch_progress)}%` }}
                />
              </div>

              {/* Play Overlay */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Play className="w-12 h-12 text-white fill-white" />
              </div>

              {/* Episode Info for Series */}
              {item.type === 'series' && item.watch_progress?.season_number && (
                <div className="absolute top-2 left-2 px-2 py-1 bg-black/70 backdrop-blur-sm rounded text-xs text-white font-semibold">
                  S{item.watch_progress.season_number} E{item.watch_progress.episode_number}
                </div>
              )}
            </div>

            <h3 className="text-sm font-semibold text-white line-clamp-2 mb-1">
              {item.title}
            </h3>
            <p className="text-xs text-[#94A3B8]">
              {formatProgress(item.watch_progress)}% regardé
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
};
