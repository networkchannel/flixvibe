import { useState, useEffect } from 'react';
import { Save, Edit2, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/api';

export const AdminSubscriptions = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [editData, setEditData] = useState({});

  const token = localStorage.getItem('flixvibe_admin_token');

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await api.get('/subscriptions/plans');
        setPlans(response.data);
      } catch (error) {
        console.error('Failed to fetch plans:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPlans();
  }, []);

  const handleEdit = (plan) => {
    setEditing(plan.id);
    setEditData({ ...plan });
  };

  const handleSave = async () => {
    try {
      await api.put(`/admin/subscriptions/${editing}`, editData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Plan mis à jour');
      setPlans(plans.map(p => p.id === editing ? editData : p));
      setEditing(null);
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Abonnements</h1>
        <p className="text-[#94A3B8]">Gérez les plans d'abonnement</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div key={plan.id} className="bg-[#141414] rounded-2xl border border-white/5 overflow-hidden">
            <div className={`p-4 bg-gradient-to-r ${plan.id === 'decouverte' ? 'from-gray-600 to-gray-700' : plan.id === 'cinephile' ? 'from-[#7C3AED] to-[#2563EB]' : 'from-[#F59E0B] to-[#EF4444]'}`}>
              <h3 className="text-xl font-bold text-white">{plan.name}</h3>
              <p className="text-white/80">{plan.price_display}</p>
            </div>
            
            <div className="p-4">
              {editing === plan.id ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1">Prix (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={editData.price}
                      onChange={(e) => setEditData({...editData, price: parseFloat(e.target.value)})}
                      className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1">Écrans</label>
                    <input
                      type="number"
                      value={editData.screens}
                      onChange={(e) => setEditData({...editData, screens: parseInt(e.target.value)})}
                      className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1">Qualité</label>
                    <select
                      value={editData.quality}
                      onChange={(e) => setEditData({...editData, quality: e.target.value})}
                      className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
                    >
                      <option value="720p">720p</option>
                      <option value="1080p">1080p</option>
                      <option value="4K">4K</option>
                    </select>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button onClick={() => setEditing(null)} className="flex-1 py-2 rounded-lg border border-white/10 text-white text-sm">Annuler</button>
                    <button onClick={handleSave} className="flex-1 py-2 rounded-lg bg-[#7C3AED] text-white text-sm flex items-center justify-center gap-1">
                      <Save className="w-4 h-4" /> Sauver
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-[#94A3B8]">Écrans</span>
                      <span className="text-white">{plan.screens}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#94A3B8]">Qualité</span>
                      <span className="text-white">{plan.quality}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#94A3B8]">Limite journalière</span>
                      <span className="text-white">{plan.daily_limit_minutes ? `${plan.daily_limit_minutes/60}h` : 'Illimité'}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleEdit(plan)}
                    className="w-full py-2 rounded-lg bg-white/10 text-white text-sm flex items-center justify-center gap-2 hover:bg-white/20 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" /> Modifier
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Christmas Offer Info */}
      <div className="mt-8 p-6 rounded-2xl bg-gradient-to-r from-red-500/20 to-green-500/20 border border-red-500/30">
        <h3 className="text-lg font-bold text-white mb-2">🎄 Offre de Noël Active</h3>
        <p className="text-[#94A3B8] mb-4">Premium VIP à vie pour 50€ - Valable jusqu'au 31 décembre 2025</p>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10">
            <DollarSign className="w-5 h-5 text-green-400" />
            <span className="text-white font-semibold">50€</span>
          </div>
          <span className="text-[#94A3B8]">Paiement unique</span>
        </div>
      </div>
    </div>
  );
};
