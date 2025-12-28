import { useState, useEffect } from 'react';
import { X, Crown, Zap, Gift, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const SubscriptionPopup = () => {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Show popup after 30 seconds for free users
    const timer = setTimeout(() => {
      const hasSeenPopup = sessionStorage.getItem('flixvibe_popup_seen');
      if (!hasSeenPopup && (!user || user.subscription === 'decouverte')) {
        setShow(true);
      }
    }, 30000);

    return () => clearTimeout(timer);
  }, [user]);

  const handleClose = () => {
    setShow(false);
    setDismissed(true);
    sessionStorage.setItem('flixvibe_popup_seen', 'true');
  };

  const handleSubscribe = () => {
    handleClose();
    navigate('/subscriptions');
  };

  if (!show || dismissed) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="relative w-full max-w-lg max-h-[95vh] overflow-y-auto bg-gradient-to-br from-[#1a1a2e] to-[#16213e] rounded-2xl sm:rounded-3xl border border-white/10 shadow-2xl">
        {/* Christmas Ribbon */}
        <div className="absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 overflow-hidden">
          <div className="absolute top-3 right-[-30px] sm:top-4 sm:right-[-35px] w-[140px] sm:w-[170px] text-center py-0.5 sm:py-1 bg-gradient-to-r from-red-600 to-red-500 text-white text-[10px] sm:text-xs font-bold transform rotate-45 shadow-lg">
            🎄 NOËL 🎄
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-3 left-3 sm:top-4 sm:left-4 p-1.5 sm:p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors z-10"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
        </button>

        {/* Content */}
        <div className="p-4 pt-10 sm:p-8 sm:pt-12 text-center">
          {/* Icon */}
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6">
            <div className="absolute inset-0 bg-gradient-to-br from-[#7C3AED] to-[#F59E0B] rounded-xl sm:rounded-2xl animate-pulse" />
            <div className="relative w-full h-full bg-gradient-to-br from-[#7C3AED] to-[#F59E0B] rounded-xl sm:rounded-2xl flex items-center justify-center">
              <Crown className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
            </div>
            <Sparkles className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 w-5 h-5 sm:w-6 sm:h-6 text-[#F59E0B] animate-bounce" />
          </div>

          {/* Title */}
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-white mb-1.5 sm:mb-2 px-2">
            Offre Spéciale Noël 🎁
          </h2>
          <p className="text-sm sm:text-base text-[#94A3B8] mb-4 sm:mb-6 px-2">
            Profitez de l'abonnement Premium VIP à vie !
          </p>

          {/* Price */}
          <div className="bg-white/5 rounded-xl sm:rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 border border-[#F59E0B]/30">
            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="text-[#94A3B8] line-through text-base sm:text-lg">59,88€/an</span>
              <span className="px-2 py-0.5 sm:py-1 rounded-full bg-red-500 text-white text-[10px] sm:text-xs font-bold">-17%</span>
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-4xl sm:text-5xl font-black text-white">50</span>
              <span className="text-xl sm:text-2xl font-bold text-white">€</span>
              <span className="text-sm sm:text-base text-[#F59E0B] font-semibold ml-2">À VIE</span>
            </div>
            <p className="text-xs sm:text-sm text-[#94A3B8] mt-2">Paiement unique, accès illimité</p>
          </div>

          {/* Features */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4 sm:mb-6 text-left">
            {[
              '4 écrans simultanés',
              'Qualité 4K Ultra HD',
              'Tous les contenus',
              'Regarder Ensemble',
              'Avant-Premières',
              'Sans publicité'
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-[#CBD5E1]">
                <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F59E0B] flex-shrink-0" />
                <span className="leading-tight">{feature}</span>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <button
            onClick={handleSubscribe}
            className="w-full py-3 sm:py-4 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#EF4444] text-white font-bold text-base sm:text-lg hover:shadow-[0_0_40px_rgba(245,158,11,0.4)] transition-all hover:scale-[1.02] mb-2 sm:mb-3"
          >
            🎄 Profiter de l'offre
          </button>
          <button
            onClick={handleClose}
            className="w-full py-2.5 sm:py-3 rounded-xl border border-white/10 text-sm sm:text-base text-[#94A3B8] hover:bg-white/5 transition-colors"
          >
            Plus tard
          </button>

          {/* Timer */}
          <p className="mt-3 sm:mt-4 text-[10px] sm:text-xs text-[#F59E0B]">
            ⏰ Offre valable jusqu'au 31 décembre 2025
          </p>
        </div>
      </div>
    </div>
  );
};
