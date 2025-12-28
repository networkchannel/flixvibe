import { useState, useEffect } from 'react';
import { Search, Edit2, Ban, CheckCircle, Crown, Zap, Star, Mail } from 'lucide-react';
import { Dialog, DialogContent } from '../../components/ui/dialog';
import { toast } from 'sonner';
import api from '../../lib/api';

export const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newSubscription, setNewSubscription] = useState('');

  const token = localStorage.getItem('flixvibe_admin_token');

  const fetchUsers = async () => {
    try {
      const response = await api.get('/admin/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleUpdateSubscription = async () => {
    if (!selectedUser || !newSubscription) return;
    try {
      await api.put(`/admin/users/${selectedUser.id}/subscription`, 
        { subscription: newSubscription },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Abonnement mis à jour');
      setShowModal(false);
      fetchUsers();
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleBanUser = async (userId, isBanned) => {
    const action = isBanned ? 'débannir' : 'bannir';
    if (!window.confirm(`Êtes-vous sûr de vouloir ${action} cet utilisateur ?`)) return;
    try {
      await api.put(`/admin/users/${userId}/ban`, 
        { banned: !isBanned },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Utilisateur ${isBanned ? 'débanni' : 'banni'}`);
      fetchUsers();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setNewSubscription(user.subscription || 'decouverte');
    setShowModal(true);
  };

  const getSubscriptionBadge = (sub) => {
    const badges = {
      decouverte: { icon: Star, color: 'bg-gray-500', label: 'Découverte' },
      cinephile: { icon: Zap, color: 'bg-[#7C3AED]', label: 'Cinéphile' },
      premium: { icon: Crown, color: 'bg-[#F59E0B]', label: 'Premium' }
    };
    const badge = badges[sub] || badges.decouverte;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${badge.color} text-white`}>
        <badge.icon className="w-3 h-3" />
        {badge.label}
      </span>
    );
  };

  const filteredUsers = users.filter(u => 
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Utilisateurs</h1>
        <p className="text-[#94A3B8]">{users.length} utilisateurs inscrits</p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
        <input
          type="text"
          placeholder="Rechercher par nom ou email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#141414] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-[#475569] focus:border-green-500/50 focus:outline-none"
        />
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-white/10 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="bg-[#141414] rounded-xl border border-white/5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[#94A3B8]">Utilisateur</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[#94A3B8]">Email</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[#94A3B8]">Abonnement</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-[#94A3B8]">Inscrit le</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-[#94A3B8]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className={`hover:bg-white/5 ${user.banned ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center text-white font-bold">
                          {user.username?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-white">{user.username}</p>
                          {user.banned && <span className="text-xs text-red-400">Banni</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">{user.email}</td>
                    <td className="px-4 py-3">{getSubscriptionBadge(user.subscription)}</td>
                    <td className="px-4 py-3 text-[#94A3B8] text-sm">
                      {new Date(user.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEditModal(user)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white" title="Modifier">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleBanUser(user.id, user.banned)} 
                          className={`p-2 rounded-lg ${user.banned ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'}`}
                          title={user.banned ? 'Débannir' : 'Bannir'}
                        >
                          {user.banned ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md bg-[#141414] border-white/10">
          <h2 className="text-xl font-bold text-white mb-6">Modifier l'abonnement</h2>
          {selectedUser && (
            <div>
              <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 mb-6">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center text-white font-bold text-lg">
                  {selectedUser.username?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-white">{selectedUser.username}</p>
                  <p className="text-sm text-[#94A3B8]">{selectedUser.email}</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                {['decouverte', 'cinephile', 'premium'].map((sub) => (
                  <label key={sub} className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all ${newSubscription === sub ? 'border-[#7C3AED] bg-[#7C3AED]/10' : 'border-white/10 hover:border-white/20'}`}>
                    <input type="radio" name="subscription" value={sub} checked={newSubscription === sub} onChange={(e) => setNewSubscription(e.target.value)} className="hidden" />
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${newSubscription === sub ? 'border-[#7C3AED]' : 'border-[#475569]'}`}>
                      {newSubscription === sub && <div className="w-3 h-3 rounded-full bg-[#7C3AED]" />}
                    </div>
                    <span className="text-white capitalize">{sub === 'decouverte' ? 'Découverte (Gratuit)' : sub === 'cinephile' ? 'Cinéphile (2,99€)' : 'Premium VIP (4,99€)'}</span>
                  </label>
                ))}
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowModal(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white hover:bg-white/5">Annuler</button>
                <button onClick={handleUpdateSubscription} className="flex-1 py-3 rounded-xl bg-[#7C3AED] text-white font-semibold hover:bg-[#6D28D9]">Enregistrer</button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
