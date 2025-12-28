import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tv, Play, Radio, Sparkles, Zap, Signal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { toast } from 'sonner';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { HLSPlayer } from '../components/HLSPlayer';
import { PaywallMessage } from '../components/PaywallMessage';
import { motion } from 'framer-motion';

export const TVLive = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [showPlayer, setShowPlayer] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Check if user has VIP access - Show paywall instead of redirecting
    if (user?.subscription !== 'premium') {
      setLoading(false);
      return;
    }

    const fetchChannels = async () => {
      try {
        const response = await api.get('/tv-live/channels');
        setChannels(response.data);
      } catch (error) {
        if (error.response?.status === 403) {
          toast.error('Accès refusé');
          navigate('/subscriptions');
        } else {
          toast.error('Erreur lors du chargement des chaînes');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchChannels();
  }, [isAuthenticated, user, navigate]);

  const handlePlayChannel = (channel) => {
    setSelectedChannel(channel);
    setShowPlayer(true);
  };

  const groupedChannels = channels.reduce((acc, channel) => {
    const category = channel.category || 'Autre';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(channel);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center pt-28 sm:pt-32">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
            <div className="absolute inset-0 w-20 h-20 rounded-full bg-[#3B82F6]/20 blur-xl" />
          </div>
          <p className="text-white font-medium">Chargement des chaînes...</p>
        </div>
      </div>
    );
  }

  // Show paywall if not premium
  if (isAuthenticated && user?.subscription !== 'premium') {
    return <PaywallMessage feature="la TV en direct" color="from-[#3B82F6] to-[#2563EB]" />;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#050505] via-[#0a0a14] to-[#050505] pt-28 sm:pt-32 lg:pt-36 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 relative"
        >
          {/* Animated Background */}
          <div className="absolute inset-0 -z-10">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#3B82F6]/10 rounded-full blur-[120px] animate-pulse" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#60A5FA]/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
          </div>

          <div className="flex flex-col items-center text-center gap-6">
            {/* Icon */}
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', duration: 0.8 }}
              className="relative"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-[#3B82F6] to-[#2563EB] rounded-2xl blur-2xl opacity-50" />
              <div className="relative p-6 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#2563EB] border border-[#60A5FA]/30 shadow-2xl shadow-[#3B82F6]/50">
                <Tv className="w-12 h-12 text-white" />
              </div>
            </motion.div>

            {/* Title */}
            <div>
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-4xl sm:text-6xl font-black text-white mb-3"
              >
                TV <span className="bg-gradient-to-r from-[#3B82F6] via-[#60A5FA] to-[#3B82F6] bg-clip-text text-transparent animate-gradient">Live</span>
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-[#94A3B8] text-base sm:text-lg flex items-center justify-center gap-2 flex-wrap"
              >
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/20 border border-red-500/30">
                  <Radio className="w-4 h-4 text-red-500 animate-pulse" />
                  <span className="text-red-500 font-bold text-sm">En direct</span>
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F59E0B]/20 border border-[#F59E0B]/30">
                  <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                  <span className="text-[#F59E0B] font-bold text-sm">Exclusif Premium VIP</span>
                </span>
              </motion.p>
            </div>

            {/* Stats */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex items-center gap-6 mt-4"
            >
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10">
                <Signal className="w-5 h-5 text-[#3B82F6]" />
                <div className="text-left">
                  <p className="text-white font-bold text-sm">{channels.length}</p>
                  <p className="text-[#94A3B8] text-xs">Chaîne{channels.length > 1 ? 's' : ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10">
                <Zap className="w-5 h-5 text-[#F59E0B]" />
                <div className="text-left">
                  <p className="text-white font-bold text-sm">HD</p>
                  <p className="text-[#94A3B8] text-xs">Qualité</p>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Channels Grid */}
        {Object.entries(groupedChannels).map(([category, categoryChannels], categoryIndex) => (
          <motion.div 
            key={category}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + categoryIndex * 0.1 }}
            className="mb-12"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="h-1 w-12 bg-gradient-to-r from-[#3B82F6] to-transparent rounded-full" />
              <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
                {category}
                <span className="text-sm font-normal text-[#94A3B8] px-3 py-1 rounded-full bg-white/5 border border-white/10">
                  {categoryChannels.length}
                </span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {categoryChannels.map((channel, index) => (
                <motion.div
                  key={channel.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + categoryIndex * 0.1 + index * 0.05 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  onClick={() => handlePlayChannel(channel)}
                  className="group relative aspect-video rounded-2xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 overflow-hidden cursor-pointer transition-all hover:border-[#3B82F6]/50 hover:shadow-[0_0_40px_rgba(59,130,246,0.3)]"
                >
                  {/* Background Gradient */}
                  <div className="absolute inset-0 bg-gradient-to-br from-[#3B82F6]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  {/* Channel Logo */}
                  <div className="absolute inset-0 flex items-center justify-center p-6">
                    <img
                      src={channel.logo}
                      alt={channel.name}
                      className="max-w-full max-h-full object-contain filter drop-shadow-2xl transition-transform group-hover:scale-110"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="hidden absolute inset-0 items-center justify-center">
                      <Tv className="w-16 h-16 text-[#94A3B8]" />
                    </div>
                  </div>

                  {/* Live Badge */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-500/50 z-10">
                    <div className="relative flex items-center">
                      <Radio className="w-3 h-3 animate-pulse" />
                      <span className="absolute w-3 h-3 rounded-full bg-white animate-ping opacity-30" />
                    </div>
                    <span>LIVE</span>
                  </div>

                  {/* Play Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                    <div className="relative">
                      <div className="absolute inset-0 bg-[#3B82F6] rounded-full blur-xl opacity-50" />
                      <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#2563EB] flex items-center justify-center shadow-2xl">
                        <Play className="w-8 h-8 text-white fill-white ml-1" />
                      </div>
                    </div>
                  </div>

                  {/* Channel Info */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black via-black/80 to-transparent transform translate-y-2 group-hover:translate-y-0 transition-transform">
                    <p className="text-white text-base font-bold mb-1">{channel.name}</p>
                    {channel.description && (
                      <p className="text-[#94A3B8] text-xs line-clamp-1">{channel.description}</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        ))}

        {/* Empty State */}
        {channels.length === 0 && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 bg-[#3B82F6]/20 rounded-full blur-3xl" />
              <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-white/10 to-white/5 border border-white/20 flex items-center justify-center mx-auto">
                <Tv className="w-12 h-12 text-[#94A3B8]" />
              </div>
            </div>
            <h3 className="text-white text-2xl font-bold mb-2">Aucune chaîne disponible</h3>
            <p className="text-[#94A3B8] text-base">Les chaînes seront bientôt disponibles</p>
          </motion.div>
        )}
      </div>

      {/* Video Player Modal */}
      <Dialog open={showPlayer} onOpenChange={setShowPlayer}>
        <DialogContent hideCloseButton className="max-w-7xl w-[95vw] h-[90vh] p-0 bg-black border-white/10 overflow-hidden">
          <div className="relative w-full h-full bg-black">
            {selectedChannel && (
              <HLSPlayer
                src={selectedChannel.stream_url}
                poster={selectedChannel.logo}
                title={selectedChannel.name}
                onClose={() => setShowPlayer(false)}
                autoPlay={true}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
};
