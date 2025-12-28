import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Clock, UserPlus, LogIn, X, AlertCircle } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';

const GuestTimer = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [timeLeft, setTimeLeft] = useState(null);
  const [isExpired, setIsExpired] = useState(false);
  
  // Track notifications sent to avoid duplicates
  const notificationsSent = useRef({
    min9: false,
    min5: false,
    min1: false
  });

  useEffect(() => {
    // If user is logged in, don't show timer
    if (user) {
      // Don't remove the timestamp - keep it for when they log out
      return;
    }

    // Initialize guest session timestamp ONLY if it doesn't exist
    let sessionStart = localStorage.getItem('guestSessionStart');
    if (!sessionStart) {
      const now = Date.now();
      localStorage.setItem('guestSessionStart', now.toString());
      sessionStart = now.toString();
    }

    // Update timer every second
    const interval = setInterval(() => {
      const startTime = localStorage.getItem('guestSessionStart');
      if (!startTime) return;

      const start = parseInt(startTime, 10);
      const now = Date.now();
      const elapsedSeconds = Math.floor((now - start) / 1000);
      const totalSeconds = 10 * 60; // 10 minutes
      const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);

      setTimeLeft(remainingSeconds);

      // Notification à 9 minutes restantes (1 minute écoulée)
      if (remainingSeconds <= 540 && remainingSeconds > 539 && !notificationsSent.current.min9) {
        notificationsSent.current.min9 = true;
        toast.info('⏱️ Plus que 9 minutes restantes', {
          description: 'Inscrivez-vous gratuitement pour profiter de 4h/jour !',
          duration: 5000,
          action: {
            label: 'S\'inscrire',
            onClick: () => navigate('/register')
          }
        });
      }

      // Notification à 5 minutes restantes
      if (remainingSeconds <= 300 && remainingSeconds > 299 && !notificationsSent.current.min5) {
        notificationsSent.current.min5 = true;
        toast.warning('⚠️ Plus que 5 minutes restantes', {
          description: 'Créez votre compte gratuit maintenant !',
          duration: 6000,
          action: {
            label: 'S\'inscrire',
            onClick: () => navigate('/register')
          }
        });
      }

      // Notification à 1 minute restante
      if (remainingSeconds <= 60 && remainingSeconds > 59 && !notificationsSent.current.min1) {
        notificationsSent.current.min1 = true;
        toast.error('🚨 Dernière minute !', {
          description: 'Votre accès va expirer, inscrivez-vous vite !',
          duration: 8000,
          action: {
            label: 'S\'inscrire',
            onClick: () => navigate('/register')
          }
        });
      }

      // Expire at 0
      if (remainingSeconds === 0) {
        setIsExpired(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [user, navigate]);

  // Don't show anything if user is logged in
  if (user) return null;

  // Don't show if no time left data yet
  if (timeLeft === null) return null;

  // Check if on auth pages (login/register)
  const isOnAuthPage = location.pathname === '/login' || location.pathname === '/register';

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const getTimerColor = () => {
    if (timeLeft <= 60) return 'bg-red-500'; // Less than 1 minute
    if (timeLeft <= 180) return 'bg-orange-500'; // Less than 3 minutes
    return 'bg-blue-500';
  };

  const handleSignUp = () => {
    // Ne pas fermer le modal, juste naviguer
    navigate('/register');
  };

  const handleLogin = () => {
    // Ne pas fermer le modal, juste naviguer
    navigate('/login');
  };

  return (
    <>
      {/* Timer Badge - Small, discrete but visible - Clickable */}
      {!isExpired && !isOnAuthPage && (
        <button
          onClick={handleSignUp}
          className={`
            fixed z-[60]
            sm:top-20 sm:right-4
            bottom-20 right-3
            transition-all duration-300 ease-in-out
            hover:scale-110
            focus:outline-none focus:ring-2 focus:ring-white/50
            cursor-pointer
          `}
          title="Cliquez pour vous inscrire gratuitement"
        >
          <div className={`
            ${getTimerColor()} 
            text-white 
            px-3 py-2
            rounded-lg 
            shadow-lg 
            flex items-center gap-2
            backdrop-blur-sm 
            bg-opacity-90
            border border-white/10
            hover:bg-opacity-100
            hover:shadow-xl
          `}>
            <Clock className="w-4 h-4" />
            <span className="font-semibold text-sm tabular-nums">
              {minutes}:{seconds.toString().padStart(2, '0')}
            </span>
          </div>
        </button>
      )}

      {/* Expiration Modal - Cannot be bypassed - Hidden on auth pages */}
      {isExpired && !user && !isOnAuthPage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-95 backdrop-blur-md animate-in fade-in">
          <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-black border border-red-500/30 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-8 relative animate-in zoom-in-95">
            {/* Decorative elements */}
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-purple-500/10 rounded-2xl"></div>
            
            <div className="relative">
              {/* Icon */}
              <div className="flex justify-center mb-6">
                <div className="bg-red-500/20 p-4 rounded-full">
                  <Clock className="w-12 h-12 text-red-500" />
                </div>
              </div>

              {/* Title */}
              <h2 className="text-2xl font-bold text-white text-center mb-3">
                Temps écoulé !
              </h2>

              {/* Description */}
              <p className="text-gray-300 text-center mb-6">
                Votre période d'essai de <span className="font-semibold text-red-400">10 minutes</span> est terminée. 
                Inscrivez-vous gratuitement pour continuer à profiter de FlixVibe !
              </p>

              {/* Benefits */}
              <div className="bg-gray-800/50 rounded-lg p-4 mb-6 space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                  <span>Accès gratuit illimité aux films</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                  <span>Premier épisode de chaque série gratuit</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                  <span>4h de visionnage par jour</span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <button
                  onClick={handleSignUp}
                  className="w-full bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white font-semibold py-3 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 shadow-lg hover:shadow-red-500/50"
                  data-testid="guest-timer-signup-button"
                >
                  <UserPlus className="w-5 h-5" />
                  S'inscrire gratuitement
                </button>

                <button
                  onClick={handleLogin}
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
                  data-testid="guest-timer-login-button"
                >
                  <LogIn className="w-5 h-5" />
                  Se connecter
                </button>
              </div>

              {/* Fine print */}
              <p className="text-xs text-gray-500 text-center mt-4">
                L'inscription est 100% gratuite. Aucune carte bancaire requise.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GuestTimer;