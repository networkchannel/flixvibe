import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Tv, X, Save, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import { Dialog, DialogContent } from '../../components/ui/dialog';
import { toast } from 'sonner';
import api from '../../lib/api';

export const AdminSeries = () => {
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingSeries, setEditingSeries] = useState(null);
  const [expandedSeries, setExpandedSeries] = useState(null);
  const [formData, setFormData] = useState({
    title: '', description: '', poster_url: '', backdrop_url: '', 
    trailer_url: '', release_date: '', genres: ''
  });

  const token = localStorage.getItem('flixvibe_admin_token');

  const fetchSeries = async () => {
    try {
      const response = await api.get('/series');
      setSeries(response.data);
    } catch (error) {
      console.error('Failed to fetch series:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSeries(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        genres: formData.genres.split(',').map(g => g.trim()).filter(Boolean)
      };

      if (editingSeries) {
        await api.put(`/admin/series/${editingSeries.id}`, data, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Série modifiée');
      } else {
        await api.post('/admin/series', data, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Série ajoutée');
      }
      setShowModal(false);
      setEditingSeries(null);
      resetForm();
      fetchSeries();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette série ?')) return;
    try {
      await api.delete(`/admin/series/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Série supprimée');
      fetchSeries();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const toggleMatureStatus = async (series) => {
    try {
      const newStatus = !series.is_mature;
      await api.put(`/admin/series/${series.id}/mature`, 
        { is_mature: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(newStatus ? 'Série marquée comme mature 🔞' : 'Série marquée comme tout public ✅');
      fetchSeries();
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const openEdit = (s) => {
    setEditingSeries(s);
    setFormData({
      title: s.title || '',
      description: s.description || '',
      poster_url: s.poster || '',
      backdrop_url: s.backdrop || '',
      trailer_url: s.trailer_url || '',
      release_date: s.year ? `${s.year}-01-01` : '',
      genres: s.genres?.join(', ') || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({ title: '', description: '', poster_url: '', backdrop_url: '', trailer_url: '', release_date: '', genres: '' });
  };

  const filteredSeries = series.filter(s => s.title?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Séries</h1>
          <p className="text-[#94A3B8]">{series.length} séries</p>
        </div>
        <button
          onClick={() => { resetForm(); setEditingSeries(null); setShowModal(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" /> Ajouter une série
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
        <input
          type="text"
          placeholder="Rechercher une série..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#141414] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-[#475569] focus:border-purple-500/50 focus:outline-none"
        />
      </div>

      {/* Series List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-white/10 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSeries.map((s) => (
            <div key={s.id} className="bg-[#141414] rounded-xl border border-white/5 overflow-hidden">
              <div className="flex items-center gap-4 p-4">
                <div className="relative">
                  <img src={s.backdrop || s.poster} alt={s.title} className="w-32 h-20 object-cover rounded-lg" />
                  {s.is_mature && (
                    <div className="absolute -top-1 -right-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-xs font-bold">
                      🔞
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white truncate">{s.title}</h3>
                    {s.is_mature && (
                      <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs font-semibold">
                        Mature
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#94A3B8]">{s.year} • {s.seasons_count} saison{s.seasons_count > 1 ? 's' : ''} • {s.episodes_count} épisodes</p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => toggleMatureStatus(s)} 
                    className={`p-2 rounded-lg ${s.is_mature ? 'bg-green-500/20 hover:bg-green-500/30 text-green-400' : 'bg-red-500/20 hover:bg-red-500/30 text-red-400'}`}
                    title={s.is_mature ? 'Retirer le statut mature' : 'Marquer comme mature'}
                  >
                    {s.is_mature ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button onClick={() => openEdit(s)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(s.id)} className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => setExpandedSeries(expandedSeries === s.id ? null : s.id)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white">
                    {expandedSeries === s.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              {/* Episodes */}
              {expandedSeries === s.id && s.seasons && (
                <div className="px-4 pb-4 border-t border-white/5 pt-4">
                  {s.seasons.map((season) => (
                    <div key={season.season_number} className="mb-4 last:mb-0">
                      <h4 className="text-sm font-semibold text-[#94A3B8] mb-2">Saison {season.season_number}</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {season.episodes?.slice(0, 8).map((ep) => (
                          <div key={ep.id} className="p-2 rounded-lg bg-white/5 text-xs">
                            <span className="text-white">E{ep.episode_number}:</span>
                            <span className="text-[#94A3B8] ml-1 truncate">{ep.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-2xl bg-[#141414] border-white/10 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white">{editingSeries ? 'Modifier la série' : 'Ajouter une série'}</h2>
            <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-white/10"><X className="w-5 h-5 text-[#94A3B8]" /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm text-[#94A3B8] mb-1">Titre</label>
                <input type="text" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" required />
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-[#94A3B8] mb-1">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows={3} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-[#94A3B8] mb-1">URL Poster</label>
                <input type="url" value={formData.poster_url} onChange={(e) => setFormData({...formData, poster_url: e.target.value})} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-[#94A3B8] mb-1">URL Backdrop</label>
                <input type="url" value={formData.backdrop_url} onChange={(e) => setFormData({...formData, backdrop_url: e.target.value})} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-[#94A3B8] mb-1">Genres (virgule)</label>
                <input type="text" value={formData.genres} onChange={(e) => setFormData({...formData, genres: e.target.value})} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-[#94A3B8] mb-1">Année</label>
                <input type="date" value={formData.release_date} onChange={(e) => setFormData({...formData, release_date: e.target.value})} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white hover:bg-white/5">Annuler</button>
              <button type="submit" className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold flex items-center justify-center gap-2"><Save className="w-5 h-5" />{editingSeries ? 'Modifier' : 'Ajouter'}</button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
