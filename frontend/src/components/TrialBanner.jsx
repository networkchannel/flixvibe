import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const TrialBanner = () => {
  const { isAuthenticated, getTrialRemaining, isTrialExpired } = useAuth();
  const [remaining, setRemaining] = useState(10);
  const location = useLocation();

  // Check if on auth pages
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  useEffect(() => {
    if (isAuthenticated) return;

    const interval = setInterval(() => {
      setRemaining(getTrialRemaining());
    }, 1000);

    return () => clearInterval(interval);
  }, [isAuthenticated, getTrialRemaining]);

  // Don't show for authenticated users
  if (isAuthenticated) return null;

  // Hide countdown banner on auth pages or if expired
  if (isAuthPage || isTrialExpired()) return null;

  // Show trial remaining banner
  const minutes = Math.floor(remaining);
  const seconds = Math.floor((remaining - minutes) * 60);

  return (
    <div className="bg-gradient-to-r from-[#7C3AED]/90 to-[#2563EB]/90">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Clock className="w-4 h-4 text-white" />
          <span className="text-white text-sm">
            <span className="font-semibold">Mode découverte :</span> {minutes}:{seconds.toString().padStart(2, '0')} restantes
          </span>
        </div>
        <Link
          to="/register"
          className="px-4 py-1.5 rounded-full bg-white text-[#7C3AED] text-sm font-semibold hover:bg-white/90 transition-colors"
        >
          S'inscrire gratuitement
        </Link>
      </div>
    </div>
  );
};