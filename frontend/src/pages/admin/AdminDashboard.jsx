import { useState, useEffect } from 'react';
import { Film, Tv, Users, CreditCard, TrendingUp, Eye, Clock, DollarSign } from 'lucide-react';
import api from '../../lib/api';

export const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('flixvibe_admin_token');
        const response = await api.get('/admin/stats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(response.data);
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const statCards = [
    { label: 'Films', value: stats?.total_movies || 0, icon: Film, color: 'from-blue-500 to-cyan-500' },
    { label: 'Séries', value: stats?.total_series || 0, icon: Tv, color: 'from-purple-500 to-pink-500' },
    { label: 'Utilisateurs', value: stats?.total_users || 0, icon: Users, color: 'from-green-500 to-emerald-500' },
    { label: 'En ligne', value: stats?.online_users || 0, icon: Eye, color: 'from-orange-500 to-red-500' },
  ];

  const subscriptionStats = [
    { label: 'Découverte (Gratuit)', value: stats?.subscriptions?.decouverte || 0, color: 'bg-gray-500' },
    { label: 'Cinéphile', value: stats?.subscriptions?.cinephile || 0, color: 'bg-[#7C3AED]' },
    { label: 'Premium VIP', value: stats?.subscriptions?.premium || 0, color: 'bg-[#F59E0B]' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-[#94A3B8]">Vue d'ensemble de FlixVibe</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-[#141414] rounded-2xl p-5 border border-white/5">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center mb-4`}>
              <stat.icon className="w-6 h-6 text-white" />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stat.value.toLocaleString()}</p>
            <p className="text-sm text-[#94A3B8]">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Subscriptions */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#141414] rounded-2xl p-6 border border-white/5">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#7C3AED]" />
            Répartition des abonnements
          </h2>
          <div className="space-y-4">
            {subscriptionStats.map((sub, i) => {
              const total = subscriptionStats.reduce((a, b) => a + b.value, 0) || 1;
              const percent = Math.round((sub.value / total) * 100);
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-[#94A3B8]">{sub.label}</span>
                    <span className="text-sm font-medium text-white">{sub.value} ({percent}%)</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className={`h-full ${sub.color} rounded-full transition-all`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#141414] rounded-2xl p-6 border border-white/5">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-500" />
            Statistiques rapides
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
              <span className="text-[#94A3B8]">Total contenus</span>
              <span className="text-white font-semibold">{(stats?.total_movies || 0) + (stats?.total_series || 0)}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
              <span className="text-[#94A3B8]">Revenus mensuels estimés</span>
              <span className="text-green-400 font-semibold">
                {((stats?.subscriptions?.cinephile || 0) * 1.99 + (stats?.subscriptions?.premium || 0) * 3.99).toFixed(2)}€
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
              <span className="text-[#94A3B8]">Taux de conversion</span>
              <span className="text-[#7C3AED] font-semibold">
                {stats?.total_users ? Math.round(((stats?.subscriptions?.cinephile || 0) + (stats?.subscriptions?.premium || 0)) / stats.total_users * 100) : 0}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
