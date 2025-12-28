import { useState, useEffect } from 'react';
import { Copy, Check, Users, Gift, Clock, AlertTriangle, Award, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import api from '../lib/api';

export const Referral = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [referredUsers, setReferredUsers] = useState([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [statsRes, usersRes] = await Promise.all([
          api.get('/referral/stats'),
          api.get('/referral/referred-users')
        ]);
        setStats(statsRes.data);
        setReferredUsers(usersRes.data);
      } catch (error) {
        console.error('Failed to fetch referral data:', error);
        toast.error('Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const copyCode = () => {
    if (stats?.referral_code) {
      navigator.clipboard.writeText(stats.referral_code);
      setCopied(true);
      toast.success('Code copié !');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const copyLink = () => {
    if (stats?.referral_link) {
      navigator.clipboard.writeText(stats.referral_link);
      toast.success('Lien copié !');
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#050505] pt-20 sm:pt-24 pb-16">
        <div className="flex items-center justify-center h-96">
          <div className="w-16 h-16 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
        </div>
      </main>
    );
  }

  const validReferrals = referredUsers.filter(u => !u.is_suspicious).length;
  const suspiciousReferrals = referredUsers.filter(u => u.is_suspicious).length;

  return (
    <main className="min-h-screen bg-[#050505] pt-32 sm:pt-42 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center mb-10 sm:mb-12">
          <div className="relative inline-block mb-6">
            <div className="absolute inset-0 bg-gradient-to-br from-[#7C3AED] to-[#2563EB] rounded-2xl blur-2xl opacity-40 animate-pulse"></div>
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center">
              <Gift className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
            </div>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white mb-4 bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Programme de Parrainage
          </h1>
          <p className="text-base sm:text-lg text-[#94A3B8] max-w-2xl mx-auto leading-relaxed">
            Invitez vos amis sur FlixVibe et profitez ensemble de temps de visionnage supplémentaire !
          </p>
        </div>

        {/* Rewards Info Banner */}
        <div className="bg-gradient-to-r from-[#7C3AED]/20 via-[#2563EB]/20 to-[#7C3AED]/20 rounded-2xl p-6 sm:p-8 mb-8 border border-[#7C3AED]/30">
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center flex-shrink-0">
                <Award className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-white font-bold text-lg mb-1">Vous gagnez</h3>
                <p className="text-[#7C3AED] text-2xl font-black">+30 minutes</p>
                <p className="text-[#94A3B8] text-sm">par ami inscrit</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#EF4444] flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-white font-bold text-lg mb-1">Votre ami gagne</h3>
                <p className="text-[#F59E0B] text-2xl font-black">+10 minutes</p>
                <p className="text-[#94A3B8] text-sm">bonus de bienvenue</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid sm:grid-cols-3 gap-4 sm:gap-6 mb-10">
          <div className="bg-gradient-to-br from-[#141414] to-[#0a0a0a] rounded-2xl p-6 border border-white/5 hover:border-[#7C3AED]/30 transition-all">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-xl bg-[#7C3AED]/20">
                <Users className="w-6 h-6 text-[#7C3AED]" />
              </div>
              <span className="text-[#94A3B8] text-sm font-medium">Filleuls actifs</span>
            </div>
            <p className="text-4xl font-black text-white mb-1">{validReferrals}</p>
            {suspiciousReferrals > 0 && (
              <p className="text-xs text-orange-400 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {suspiciousReferrals} en attente de validation
              </p>
            )}
          </div>

          <div className="bg-gradient-to-br from-[#141414] to-[#0a0a0a] rounded-2xl p-6 border border-white/5 hover:border-green-500/30 transition-all">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-xl bg-green-500/20">
                <Clock className="w-6 h-6 text-green-500" />
              </div>
              <span className="text-[#94A3B8] text-sm font-medium">Temps gagné</span>
            </div>
            <p className="text-4xl font-black text-white">{stats?.bonus_minutes || 0}</p>
            <p className="text-xs text-green-400 font-semibold">minutes bonus</p>
          </div>

          <div className="bg-gradient-to-br from-[#141414] to-[#0a0a0a] rounded-2xl p-6 border border-white/5 hover:border-[#F59E0B]/30 transition-all">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-xl bg-[#F59E0B]/20">
                <Gift className="w-6 h-6 text-[#F59E0B]" />
              </div>
              <span className="text-[#94A3B8] text-sm font-medium">Par parrainage</span>
            </div>
            <p className="text-4xl font-black text-white">+30</p>
            <p className="text-xs text-[#F59E0B] font-semibold">minutes</p>
          </div>
        </div>

        {/* Referral Code Card */}
        <div className="bg-gradient-to-br from-[#7C3AED]/20 to-[#2563EB]/20 rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-[#7C3AED]/30 mb-8 shadow-2xl">
          <h2 className="text-xl font-bold text-white mb-2">Votre code de parrainage</h2>
          <p className="text-[#94A3B8] text-sm mb-6">Partagez ce code avec vos amis</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 bg-[#0A0A0A]/80 backdrop-blur-sm rounded-xl px-4 sm:px-6 py-5 flex items-center justify-between border border-white/10">
              <span className="text-2xl sm:text-3xl font-mono font-black text-white tracking-wider">
                {stats?.referral_code || '------'}
              </span>
              <button
                onClick={copyCode}
                className="p-3 rounded-lg bg-white/10 hover:bg-white/20 transition-all hover:scale-110"
                aria-label="Copier le code"
              >
                {copied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5 text-white" />}
              </button>
            </div>
            <button
              onClick={copyLink}
              className="px-6 py-5 bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-bold rounded-xl hover:shadow-[0_0_40px_rgba(124,58,237,0.5)] transition-all hover:scale-105 whitespace-nowrap"
            >
              📋 Copier le lien
            </button>
          </div>
        </div>

        {/* Referred Users List */}
        {referredUsers.length > 0 && (
          <div className="bg-[#141414] rounded-2xl p-6 sm:p-8 border border-white/5 mb-8">
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Users className="w-6 h-6 text-[#7C3AED]" />
              Vos filleuls ({referredUsers.length})
            </h2>
            <div className="space-y-3">
              {referredUsers.map((referredUser) => (
                <div 
                  key={referredUser.id}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                    referredUser.is_suspicious 
                      ? 'bg-orange-500/5 border-orange-500/20 hover:border-orange-500/40' 
                      : 'bg-white/5 border-white/10 hover:border-[#7C3AED]/30'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${
                      referredUser.is_suspicious 
                        ? 'bg-orange-500/20 text-orange-400' 
                        : 'bg-[#7C3AED]/20 text-[#7C3AED]'
                    }`}>
                      {referredUser.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-white font-semibold flex items-center gap-2">
                        {referredUser.username}
                        {referredUser.is_suspicious && (
                          <span 
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-orange-500/20 text-orange-400 text-xs font-medium cursor-help"
                            title={referredUser.suspicious_reason || "Activité suspecte détectée"}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            En attente
                          </span>
                        )}
                      </p>
                      <p className="text-[#64748B] text-sm">{referredUser.email}</p>
                      {referredUser.is_suspicious && referredUser.suspicious_reason && (
                        <p className="text-orange-400 text-xs mt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          {referredUser.suspicious_reason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#64748B]">
                      {new Date(referredUser.created_at).toLocaleDateString('fr-FR')}
                    </p>
                    {!referredUser.is_suspicious && (
                      <p className="text-green-400 text-sm font-semibold">+30 min ✓</p>
                    )}
                    {referredUser.referral_bonus_denied && (
                      <p className="text-orange-400 text-sm font-semibold">Bonus refusé</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* How it works */}
        <div className="bg-gradient-to-br from-[#141414] to-[#0a0a0a] rounded-2xl p-6 sm:p-8 border border-white/5">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Gift className="w-6 h-6 text-[#7C3AED]" />
            Comment ça marche ?
          </h2>
          <div className="space-y-5">
            {[
              { 
                step: 1, 
                text: 'Partagez votre code ou lien avec vos amis',
                icon: '🎁'
              },
              { 
                step: 2, 
                text: 'Ils s\'inscrivent gratuitement avec votre code',
                icon: '✍️'
              },
              { 
                step: 3, 
                text: 'Vous recevez +30 minutes, ils reçoivent +10 minutes !',
                icon: '🎉'
              }
            ].map((item) => (
              <div key={item.step} className="flex items-center gap-4 group">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center text-white font-black text-lg flex-shrink-0 group-hover:scale-110 transition-transform">
                  {item.step}
                </div>
                <div className="flex-1 flex items-center gap-3">
                  <p className="text-[#CBD5E1] text-base">{item.text}</p>
                  <span className="text-2xl">{item.icon}</span>
                </div>
              </div>
            ))}
          </div>
          
          {/* Important Notice */}
          <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
            <p className="text-blue-300 text-sm flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                <strong>Note importante :</strong> Pour garantir l'équité, notre système anti-fraude vérifie chaque inscription. 
                Les bonus ne sont accordés que pour les parrainages légitimes. Les tentatives de fraude (auto-parrainage, emails jetables, etc.) 
                seront détectées et le bonus sera refusé.
              </span>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};
