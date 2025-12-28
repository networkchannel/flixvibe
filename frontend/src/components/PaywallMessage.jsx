import { Lock, Crown, Sparkles, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export const PaywallMessage = ({ feature = "cette fonctionnalité", color = "from-[#7C3AED] to-[#2563EB]" }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#050505] via-[#0a0a14] to-[#050505] pt-24 sm:pt-28 lg:pt-36 pb-12 sm:pb-16 flex items-center justify-center px-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl w-full"
      >
        {/* Animated Background */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-[#7C3AED]/10 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-[#F59E0B]/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
        </div>

        <div className="relative bg-[#141414] border border-white/10 rounded-2xl sm:rounded-3xl p-6 sm:p-8 lg:p-12 text-center overflow-hidden">
          {/* Decorative gradient */}
          <div className={`absolute top-0 left-0 right-0 h-1 sm:h-2 bg-gradient-to-r ${color}`} />
          
          {/* Lock Icon with Animation */}
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', duration: 0.8, delay: 0.2 }}
            className="relative inline-block mb-6 sm:mb-8"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${color} rounded-2xl sm:rounded-3xl blur-2xl sm:blur-3xl opacity-50`} />
            <div className={`relative w-20 h-20 sm:w-24 sm:h-24 lg:w-32 lg:h-32 rounded-2xl sm:rounded-3xl bg-gradient-to-br ${color} flex items-center justify-center mx-auto border border-white/20 shadow-2xl`}>
              <Lock className="w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16 text-white" />
            </div>
          </motion.div>

          {/* Title */}
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-black text-white mb-3 sm:mb-4 px-2"
          >
            Contenu <span className={`bg-gradient-to-r ${color} bg-clip-text text-transparent`}>Premium VIP</span>
          </motion.h1>

          {/* Description */}
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-[#94A3B8] text-sm sm:text-base lg:text-lg mb-6 sm:mb-8 max-w-lg mx-auto px-2"
          >
            Pour accéder à <span className="text-white font-semibold">{feature}</span>, vous devez être abonné à notre offre Premium VIP.
          </motion.p>

          {/* Features List */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-6 sm:mb-8 space-y-2 sm:space-y-3 text-left max-w-md mx-auto"
          >
            <div className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-lg sm:rounded-xl bg-white/5 border border-white/10">
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center flex-shrink-0`}>
                <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div>
                <p className="text-white font-semibold text-xs sm:text-sm">Qualité 4K Ultra HD</p>
                <p className="text-[#94A3B8] text-[10px] sm:text-xs">La meilleure qualité d'image</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-lg sm:rounded-xl bg-white/5 border border-white/10">
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center flex-shrink-0`}>
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div>
                <p className="text-white font-semibold text-xs sm:text-sm">Contenu Exclusif</p>
                <p className="text-[#94A3B8] text-[10px] sm:text-xs">TV Live + Watch Together + Flixy l'IA</p>
              </div>
            </div>
          </motion.div>

          {/* CTA Buttons */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center"
          >
            <button
              onClick={() => navigate('/subscriptions')}
              className={`group px-6 sm:px-8 py-3 sm:py-4 rounded-xl bg-gradient-to-r ${color} text-white text-sm sm:text-base font-bold hover:shadow-[0_0_40px_rgba(124,58,237,0.5)] transition-all hover:scale-105 flex items-center justify-center gap-2`}
            >
              <Crown className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Voir les offres Premium</span>
              <span className="sm:hidden">Offres Premium</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => navigate('/')}
              className="px-6 sm:px-8 py-3 sm:py-4 rounded-xl bg-white/10 text-white text-sm sm:text-base font-semibold hover:bg-white/20 transition-all border border-white/10"
            >
              Retour à l'accueil
            </button>
          </motion.div>

          {/* Small Print */}
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-[#64748B] text-xs sm:text-sm mt-6 sm:mt-8"
          >
            Premium VIP à partir de <span className="text-[#F59E0B] font-bold">4,99€/mois</span>
          </motion.p>
        </div>
      </motion.div>
    </div>
  );
};