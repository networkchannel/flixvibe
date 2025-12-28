import { useState, useEffect, useRef, useMemo } from 'react';
import { Clock, Crown, Sparkles, ArrowRight, Gift } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export const WatchTimeIndicator = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const intervalRef = useRef(null);
  const [showModal, setShowModal] = useState(false);

  // Calculate initial seconds from user data
  const initialSeconds = useMemo(() => {
    if (!isAuthenticated || !user || user.subscription !== 'decouverte') {
      return null;
    }
    const minutes = user.remaining_minutes ?? 240;
    return minutes * 60;
  }, [isAuthenticated, user]);

  const [remainingSeconds, setRemainingSeconds] = useState(initialSeconds);

  // Update remaining seconds when initial value changes
  useEffect(() => {
    setRemainingSeconds(initialSeconds);
  }, [initialSeconds]);

  // Set up countdown timer
  useEffect(() => {
    if (remainingSeconds === null || remainingSeconds <= 0) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // Start countdown
    intervalRef.current = setInterval(() => {
      setRemainingSeconds(prevSeconds => {
        if (prevSeconds <= 1) {
          setShowModal(true); // Show modal when time is up
          return 0;
        }
        return prevSeconds - 1;
      });
    }, 1000);

    // Cleanup on unmount or dependency change
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [remainingSeconds]);

  // Don't show for non-discovery users or when no time remaining
  if (remainingSeconds === null || remainingSeconds <= 0) {
    return null;
  }

  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  return (
    <>
      {/* Desktop Version - Full with text */}
      <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/30">
        <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
        <span className="text-xs font-medium text-[#7C3AED] tabular-nums">
          {hours}h{minutes.toString().padStart(2, '0')}
        </span>
      </div>
      
      {/* Mobile Version - Ultra compact (just icon + hours) */}
      <div className="flex md:hidden items-center gap-1 px-2 py-1.5 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/30">
        <Clock className="w-3 h-3 text-[#7C3AED]" />
        <span className="text-xs font-medium text-[#7C3AED] tabular-nums">
          {hours}h
        </span>
      </div>

      {/* Time Expired Modal */}
      {showModal && remainingSeconds === 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-gradient-to-br from-[#141414] via-[#0a0a14] to-[#050505] border border-[#7C3AED]/30 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-8 relative animate-in zoom-in-95">
            {/* Decorative gradient */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#7C3AED] to-[#2563EB]" />
            <div className="absolute inset-0 bg-gradient-to-br from-[#7C3AED]/10 to-[#2563EB]/10 rounded-2xl"></div>
            
            <div className="relative">
              {/* Icon */}
              <div className="flex justify-center mb-6">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-[#7C3AED] to-[#2563EB] rounded-full blur-2xl opacity-50"></div>
                  <div className="relative bg-gradient-to-br from-[#7C3AED] to-[#2563EB] p-4 rounded-full">
                    <Clock className="w-12 h-12 text-white" />
                  </div>
                </div>
              </div>

              {/* Title */}
              <h2 className="text-2xl sm:text-3xl font-black text-white text-center mb-3">
                Temps quotidien écoulé !
              </h2>

              {/* Description */}
              <p className="text-[#94A3B8] text-center mb-6 text-sm sm:text-base">
                Vos <span className="font-semibold text-white">4 heures</span> de visionnage quotidien sont terminées. 
                Passez à l'offre <span className="font-bold text-[#7C3AED]">Cinéphile</span> pour un visionnage illimité !
              </p>

              {/* Benefits */}
              <div className="bg-white/5 rounded-xl p-4 mb-6 space-y-3 border border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center flex-shrink-0">
                    <Crown className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">Visionnage Illimité</p>
                    <p className="text-[#94A3B8] text-xs">Plus de limite de temps</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">Qualité 4K Ultra HD</p>
                    <p className="text-[#94A3B8] text-xs">Et bien plus encore... </p>
                  </div>
                </div>
              </div>

              {/* Referral Option */}
              <div className="bg-gradient-to-r from-[#F59E0B]/20 to-[#EF4444]/20 rounded-xl p-4 mb-6 border border-[#F59E0B]/30">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#F59E0B] to-[#EF4444] flex items-center justify-center flex-shrink-0">
                    <Gift className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-semibold text-sm mb-1">
                      Gagnez +30 minutes par parrainage !
                    </p>
                    <p className="text-[#94A3B8] text-xs mb-2">
                      Invitez vos amis et augmentez votre temps de visionnage quotidien
                    </p>
                    {user?.bonus_minutes > 0 && (
                      <p className="text-[#F59E0B] text-xs font-semibold">
                        ✨ Vous avez déjà gagné {user.bonus_minutes} minutes bonus !
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setShowModal(false);
                    navigate('/subscriptions');
                  }}
                  className="w-full bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:shadow-[0_0_40px_rgba(124,58,237,0.5)] text-white font-bold py-3 sm:py-4 rounded-xl transition-all hover:scale-105 flex items-center justify-center gap-2"
                  data-testid="watch-time-upgrade-button"
                >
                  <Crown className="w-5 h-5" />
                  Passer à Cinéphile
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  onClick={() => {
                    setShowModal(false);
                    navigate('/referral');
                  }}
                  className="w-full bg-gradient-to-r from-[#F59E0B] to-[#EF4444] hover:shadow-[0_0_20px_rgba(245,158,11,0.4)] text-white font-semibold py-3 rounded-xl transition-all hover:scale-105 flex items-center justify-center gap-2"
                  data-testid="watch-time-referral-button"
                >
                  <Gift className="w-5 h-5" />
                  Parrainer des amis
                </button>

                <button
                  onClick={() => setShowModal(false)}
                  className="w-full bg-white/10 hover:bg-white/20 text-white font-semibold py-3 rounded-xl transition-all border border-white/10"
                  data-testid="watch-time-close-button"
                >
                  Revenir demain
                </button>
              </div>

              {/* Info */}
              <div className="mt-6 text-center">
                <p className="text-xs text-[#64748B]">
                  Votre quota se renouvelle chaque jour à minuit
                </p>
                <p className="text-xs text-[#7C3AED] font-semibold mt-1">
                  Cinéphile à partir de 2,99€/mois
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};