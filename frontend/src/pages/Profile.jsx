import { useNavigate } from 'react-router-dom';
import { User, Mail, Calendar, Heart, LogOut, Settings, Edit, Shield, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { profileApi } from '../lib/api';
import { toast } from 'sonner';
import { useState } from 'react';

export const Profile = () => {
  const { user, logout, isAuthenticated, activeProfile, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [updatingMature, setUpdatingMature] = useState(false);

  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  const handleLogout = () => {
    logout();
    toast.success('Déconnexion réussie');
    navigate('/');
  };

  const handleToggleMatureContent = async () => {
    if (!activeProfile) return;
    
    setUpdatingMature(true);
    try {
      const newValue = !activeProfile.allow_mature_content;
      await profileApi.updateProfile(activeProfile.id, {
        allow_mature_content: newValue
      });
      
      // Rafraîchir les données utilisateur
      await refreshUser();
      
      toast.success(
        newValue 
          ? 'Contenu mature activé pour ce profil' 
          : 'Contenu mature désactivé pour ce profil'
      );
    } catch (error) {
      console.error('Failed to update mature content setting:', error);
      toast.error('Échec de la mise à jour');
    } finally {
      setUpdatingMature(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const allowMatureContent = activeProfile?.allow_mature_content || false;
  const isKidsProfile = activeProfile?.is_kids || false;

  return (
    <main data-testid="profile-page" className="min-h-screen bg-[#050505] pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-6 md:px-12">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-black text-white mb-2">Mon Profil</h1>
          <p className="text-[#94A3B8]">Gérez vos informations personnelles</p>
        </div>

        {/* Profile Card */}
        <div className="glass-card rounded-3xl p-8 md:p-10 mb-8">
          <div className="flex flex-col md:flex-row items-center gap-8">
            {/* Avatar */}
            <div className="relative">
              <Avatar className="w-32 h-32 border-4 border-[#7C3AED]">
                <AvatarImage src={activeProfile?.avatar} alt={user?.username} />
                <AvatarFallback className="bg-gradient-to-br from-[#7C3AED] to-[#2563EB] text-white text-4xl font-bold">
                  {user?.username?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <button className="absolute bottom-0 right-0 p-2 rounded-full bg-[#7C3AED] text-white hover:bg-[#6D28D9] transition-colors">
                <Edit className="w-4 h-4" />
              </button>
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-2xl font-bold text-white mb-2">{activeProfile?.name || user?.username}</h2>
              <p className="text-[#94A3B8] mb-4">{user?.email}</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-4">
                <span className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 text-[#94A3B8] text-sm">
                  <Calendar className="w-4 h-4" />
                  Membre depuis {formatDate(user?.created_at)}
                </span>
                {isKidsProfile && (
                  <span className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#2563EB]/20 text-[#2563EB] text-sm font-semibold">
                    👶 Profil Enfant
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mature Content Settings */}
        {!isKidsProfile && (
          <div className="glass-card rounded-3xl p-8 mb-8">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-[#FF6B6B]/10">
                <Shield className="w-6 h-6 text-[#FF6B6B]" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">Contenu Mature</h3>
                <p className="text-[#94A3B8] mb-4 text-sm">
                  Contrôlez l'affichage du contenu pour adultes (18+). 
                  Lorsque désactivé, le contenu mature sera automatiquement masqué.
                </p>
                <button
                  onClick={handleToggleMatureContent}
                  disabled={updatingMature}
                  className={`flex items-center gap-3 px-6 py-3 rounded-xl font-semibold transition-all ${
                    allowMatureContent
                      ? 'bg-[#FF6B6B]/20 text-[#FF6B6B] border-2 border-[#FF6B6B]/50 hover:bg-[#FF6B6B]/30'
                      : 'bg-white/5 text-white border-2 border-white/10 hover:bg-white/10'
                  } ${updatingMature ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {allowMatureContent ? (
                    <>
                      <Eye className="w-5 h-5" />
                      Contenu mature ACTIVÉ
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-5 h-5" />
                      Contenu mature DÉSACTIVÉ
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <button
            onClick={() => navigate('/watchlist')}
            className="glass-card rounded-2xl p-6 flex items-center gap-4 hover:border-[#7C3AED]/50 transition-all group"
          >
            <div className="p-4 rounded-xl bg-[#7C3AED]/20 text-[#7C3AED] group-hover:bg-[#7C3AED] group-hover:text-white transition-all">
              <Heart className="w-6 h-6" />
            </div>
            <div className="text-left">
              <h3 className="text-lg font-semibold text-white">Ma Liste</h3>
              <p className="text-[#94A3B8] text-sm">Accéder à mes favoris</p>
            </div>
          </button>

          <button
            className="glass-card rounded-2xl p-6 flex items-center gap-4 hover:border-[#7C3AED]/50 transition-all group"
          >
            <div className="p-4 rounded-xl bg-[#2563EB]/20 text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white transition-all">
              <Settings className="w-6 h-6" />
            </div>
            <div className="text-left">
              <h3 className="text-lg font-semibold text-white">Paramètres</h3>
              <p className="text-[#94A3B8] text-sm">Gérer mes préférences</p>
            </div>
          </button>
        </div>

        {/* Account Info */}
        <div className="glass-card rounded-3xl p-8">
          <h3 className="text-xl font-bold text-white mb-6">Informations du compte</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
              <User className="w-5 h-5 text-[#7C3AED]" />
              <div>
                <p className="text-sm text-[#94A3B8]">Nom d'utilisateur</p>
                <p className="text-white font-medium">{user?.username}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
              <Mail className="w-5 h-5 text-[#7C3AED]" />
              <div>
                <p className="text-sm text-[#94A3B8]">Email</p>
                <p className="text-white font-medium">{user?.email}</p>
              </div>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            data-testid="logout-button"
            className="mt-8 w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-red-500/10 text-red-400 font-semibold hover:bg-red-500/20 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Se déconnecter
          </button>
        </div>
      </div>
    </main>
  );
};
