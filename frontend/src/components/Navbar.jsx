import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { OnlineIndicator } from './OnlineIndicator';
import { WatchTimeIndicator } from './WatchTimeIndicator';
import { 
  Search, Menu, X, User, LogOut, Heart, Crown, Settings, 
  Film, Tv, Home, Gift, Users, Radio, Sparkles
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

export const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { isAuthenticated, user, logout, currentProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setSearchOpen(false);
    }
  };

  const navLinks = [
    { path: '/', label: 'Accueil', icon: Home },
    { path: '/movies', label: 'Films', icon: Film },
    { path: '/series', label: 'Séries', icon: Tv },
  ];

  const isPremium = user?.subscription === 'premium';

  return (
    <>
      <nav className={`relative z-40 transition-all duration-300 ${isScrolled ? 'bg-[#050505]/95 backdrop-blur-lg shadow-lg' : 'bg-[#0a0a0a]'}`}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#EC4899] flex items-center justify-center">
                <span className="text-white font-black text-sm">FV</span>
              </div>
              <span className="text-xl font-black text-white hidden sm:block">
                Flix<span className="text-[#7C3AED]">Vibe</span>
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                const LinkIcon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      location.pathname === link.path
                        ? 'bg-white/10 text-white'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <LinkIcon className="w-4 h-4" />
                    {link.label}
                  </Link>
                );
              })}
              {/* Show Watch Together and TV Live to all users */}
              <Link
                to="/watch-together"
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  location.pathname.startsWith('/watch-together')
                    ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                    : 'text-[#F59E0B] hover:bg-[#F59E0B]/10'
                }`}
              >
                <Users className="w-4 h-4" />
                Watch Together
              </Link>
              <Link
                to="/tv-live"
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  location.pathname === '/tv-live'
                    ? 'bg-[#3B82F6]/20 text-[#3B82F6]'
                    : 'text-[#3B82F6] hover:bg-[#3B82F6]/10'
                }`}
              >
                <Radio className="w-4 h-4" />
                TV Live
              </Link>
              {/* AI Recommendation - Available for all users */}
              <Link
                to="/ai-recommendation"
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  location.pathname === '/ai-recommendation'
                    ? 'bg-[#7C3AED]/20 text-[#7C3AED]'
                    : 'text-[#7C3AED] hover:bg-[#7C3AED]/10'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Flixy l'IA
              </Link>
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-2 sm:gap-3">
              <OnlineIndicator />
              <WatchTimeIndicator />

              {/* Search Button */}
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors"
              >
                <Search className="w-5 h-5" />
              </button>

              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 p-1 rounded-lg hover:bg-white/10 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center">
                        {currentProfile?.avatar ? (
                          <img src={currentProfile.avatar} alt="" className="w-full h-full rounded-lg object-cover" />
                        ) : (
                          <span className="text-white font-bold text-sm">
                            {(currentProfile?.name || user?.username || 'U').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 bg-[#141414] border-white/10">
                    <div className="px-3 py-2 border-b border-white/10">
                      <p className="text-sm font-medium text-white">{currentProfile?.name || user?.username}</p>
                      <p className="text-xs text-[#94A3B8]">{user?.email}</p>
                      {user?.subscription && (
                        <span className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          user.subscription === 'premium' ? 'bg-[#F59E0B]/20 text-[#F59E0B]' : 
                          user.subscription === 'cinephile' ? 'bg-[#7C3AED]/20 text-[#7C3AED]' : 
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                          <Crown className="w-3 h-3" />
                          {user.subscription === 'premium' ? 'Premium VIP' : 
                           user.subscription === 'cinephile' ? 'Cinéphile' : 'Découverte'}
                        </span>
                      )}
                    </div>
                    <DropdownMenuItem asChild>
                      <Link to="/profile" className="flex items-center gap-2 cursor-pointer">
                        <User className="w-4 h-4" /> Mon profil
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/watchlist" className="flex items-center gap-2 cursor-pointer">
                        <Heart className="w-4 h-4" /> Ma liste
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/referral" className="flex items-center gap-2 cursor-pointer">
                        <Gift className="w-4 h-4" /> Parrainage
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/subscriptions" className="flex items-center gap-2 cursor-pointer">
                        <Crown className="w-4 h-4" /> Abonnement
                      </Link>
                    </DropdownMenuItem>
                    {user?.is_admin && (
                      <>
                        <DropdownMenuSeparator className="bg-white/10" />
                        <DropdownMenuItem asChild>
                          <Link to="/admin/dashboard" className="flex items-center gap-2 cursor-pointer text-red-400">
                            <Settings className="w-4 h-4" /> Administration
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator className="bg-white/10" />
                    <DropdownMenuItem onClick={logout} className="text-red-400 cursor-pointer">
                      <LogOut className="w-4 h-4 mr-2" /> Déconnexion
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white text-sm font-semibold hover:shadow-[0_0_20px_rgba(124,58,237,0.4)] transition-all"
                >
                  Connexion
                </Link>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white md:hidden transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        {searchOpen && (
          <div className="absolute top-full left-0 right-0 bg-[#050505]/95 backdrop-blur-lg border-b border-white/10 p-4">
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher films, séries..."
                  className="w-full bg-[#141414] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-[#475569] focus:border-[#7C3AED]/50 focus:outline-none"
                  autoFocus
                />
              </div>
            </form>
          </div>
        )}

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="absolute top-full left-0 right-0 bg-[#050505]/95 backdrop-blur-lg border-b border-white/10 md:hidden">
            <div className="p-4 space-y-2">
              {navLinks.map((link) => {
                const LinkIcon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      location.pathname === link.path
                        ? 'bg-[#7C3AED]/20 text-white'
                        : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <LinkIcon className="w-5 h-5" />
                    {link.label}
                  </Link>
                );
              })}
              {/* Show Watch Together and TV Live to all users */}
              <Link
                to="/watch-together"
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#F59E0B] hover:bg-[#F59E0B]/10 transition-all"
              >
                <Users className="w-5 h-5" />
                Watch Together
              </Link>
              <Link
                to="/tv-live"
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[#3B82F6] hover:bg-[#3B82F6]/10 transition-all"
              >
                <Radio className="w-5 h-5" />
                TV Live
              </Link>
              {/* AI Recommendation - Mobile */}
              <Link
                to="/ai-recommendation"
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  location.pathname === '/ai-recommendation'
                    ? 'bg-[#7C3AED]/20 text-[#7C3AED]'
                    : 'text-[#7C3AED] hover:bg-[#7C3AED]/10'
                }`}
              >
                <Sparkles className="w-5 h-5" />
                Flixy l'IA
              </Link>
            </div>
          </div>
        )}
      </nav>
    </>
  );
};