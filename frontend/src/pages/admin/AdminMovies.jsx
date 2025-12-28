import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Film, X, Save, Eye, EyeOff } from 'lucide-react';
import { Dialog, DialogContent } from '../../components/ui/dialog';
import { toast } from 'sonner';
import api from '../../lib/api';

export const AdminMovies = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null);
  const [formData, setFormData] = useState({
    title: '', description: '', poster_url: '', backdrop_url: '', 
    trailer_url: '', release_date: '', duration_minutes: '', genres: ''
  });

  const token = localStorage.getItem('flixvibe_admin_token');

  const fetchMovies = async () => {
    try {
      const response = await api.get('/movies');
      setMovies(response.data);
    } catch (error) {
      console.error('Failed to fetch movies:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMovies(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        duration_minutes: parseInt(formData.duration_minutes) || 0,
        genres: formData.genres.split(',').map(g => g.trim()).filter(Boolean)
      };

      if (editingMovie) {
        await api.put(`/admin/movies/${editingMovie.id}`, data, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Film modifié');
      } else {
        await api.post('/admin/movies', data, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Film ajouté');
      }
      setShowModal(false);
      setEditingMovie(null);
      resetForm();
      fetchMovies();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce film ?')) return;
    try {
      await api.delete(`/admin/movies/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Film supprimé');
      fetchMovies();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const toggleMatureStatus = async (movie) => {
    try {
      const newStatus = !movie.is_mature;
      await api.put(`/admin/movies/${movie.id}/mature`, 
        { is_mature: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(newStatus ? 'Film marqué comme mature 🔞' : 'Film marqué comme tout public ✅');
      fetchMovies();
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const openEdit = (movie) => {
    setEditingMovie(movie);
    setFormData({
      title: movie.title || '',
      description: movie.description || '',
      poster_url: movie.poster || '',
      backdrop_url: movie.backdrop || '',
      trailer_url: movie.trailer_url || '',
      release_date: movie.year ? `${movie.year}-01-01` : '',
      duration_minutes: movie.duration_minutes || '',
      genres: movie.genres?.join(', ') || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({ title: '', description: '', poster_url: '', backdrop_url: '', trailer_url: '', release_date: '', duration_minutes: '', genres: '' });
  };

  const filteredMovies = movies.filter(m => m.title?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Films</h1>
          <p className="text-[#94A3B8]">{movies.length} films</p>
        </div>
        <button
          onClick={() => { resetForm(); setEditingMovie(null); setShowModal(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-500 to-orange-500 text-white font-semibold hover:shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" /> Ajouter un film
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
        <input
          type="text"
          placeholder="Rechercher un film..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#141414] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-[#475569] focus:border-red-500/50 focus:outline-none"
        />
      </div>

      {/* Movies Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-video bg-white/10 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMovies.map((movie) => (
            <div key={movie.id} className="bg-[#141414] rounded-xl overflow-hidden border border-white/5 group">
              <div className="relative aspect-video">
                <img src={movie.backdrop || movie.poster} alt={movie.title} className="w-full h-full object-cover" />
                {movie.is_mature && (
                  <div className="absolute top-2 right-2 px-3 py-1 rounded-full bg-red-600 text-white text-xs font-bold flex items-center gap-1">
                    🔞 Mature
                  </div>
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button 
                    onClick={() => toggleMatureStatus(movie)} 
                    className={`p-2 rounded-lg ${movie.is_mature ? 'bg-green-500/20 hover:bg-green-500/30 text-green-400' : 'bg-red-500/20 hover:bg-red-500/30 text-red-400'}`}
                    title={movie.is_mature ? 'Retirer le statut mature' : 'Marquer comme mature'}
                  >
                    {movie.is_mature ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                  <button onClick={() => openEdit(movie)} className="p-2 rounded-lg bg-white/20 hover:bg-white/30 text-white">
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button onClick={() => handleDelete(movie.id)} className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-white truncate">{movie.title}</h3>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[#94A3B8]">{movie.year} • {movie.duration}</p>
                  {movie.is_mature && (
                    <span className="text-xs text-red-400 font-semibold">🔞</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-2xl bg-[#141414] border-white/10 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white">{editingMovie ? 'Modifier le film' : 'Ajouter un film'}</h2>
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
                <label className="block text-sm text-[#94A3B8] mb-1">URL Trailer</label>
                <input type="url" value={formData.trailer_url} onChange={(e) => setFormData({...formData, trailer_url: e.target.value})} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-[#94A3B8] mb-1">Date de sortie</label>
                <input type="date" value={formData.release_date} onChange={(e) => setFormData({...formData, release_date: e.target.value})} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-[#94A3B8] mb-1">Durée (minutes)</label>
                <input type="number" value={formData.duration_minutes} onChange={(e) => setFormData({...formData, duration_minutes: e.target.value})} className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-[#94A3B8] mb-1">Genres (séparés par virgule)</label>
                <input type="text" value={formData.genres} onChange={(e) => setFormData({...formData, genres: e.target.value})} placeholder="Action, Drame" className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-2 text-white" />
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white hover:bg-white/5">Annuler</button>
              <button type="submit" className="flex-1 py-3 rounded-xl bg-gradient-to-r from-red-500 to-orange-500 text-white font-semibold flex items-center justify-center gap-2"><Save className="w-5 h-5" />{editingMovie ? 'Modifier' : 'Ajouter'}</button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
