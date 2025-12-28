import { useState } from 'react';
import { Plus, Edit2, Trash2, Check, X, User } from 'lucide-react';
import { Dialog, DialogContent } from './ui/dialog';

const AVATAR_OPTIONS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Luna',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Max',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Bella',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Oscar',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Mia',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Leo',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Chloe',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Robot1',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Robot2',
  'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Happy',
  'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Cool',
];

export const ProfileSelector = ({ profiles, onSelectProfile, onCreateProfile, onDeleteProfile, onEditProfile }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_OPTIONS[0]);
  const [isKids, setIsKids] = useState(false);

  const handleCreate = () => {
    if (newProfileName.trim()) {
      onCreateProfile({
        name: newProfileName.trim(),
        avatar: selectedAvatar,
        is_kids: isKids
      });
      setNewProfileName('');
      setSelectedAvatar(AVATAR_OPTIONS[0]);
      setIsKids(false);
      setShowCreateModal(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center px-4 py-8">
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2">Qui regarde ?</h1>
      <p className="text-[#94A3B8] mb-8 sm:mb-12">Sélectionnez votre profil</p>

      {/* Profiles Grid */}
      <div className="flex flex-wrap justify-center gap-4 sm:gap-6 md:gap-8 mb-8 sm:mb-12 max-w-3xl">
        {profiles.map((profile) => (
          <div key={profile.id} className="relative group">
            <button
              onClick={() => !isEditing && onSelectProfile(profile)}
              className={`flex flex-col items-center transition-all ${isEditing ? 'cursor-default' : 'hover:scale-105'}`}
            >
              <div className={`relative w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-lg overflow-hidden border-2 transition-colors ${
                isEditing ? 'border-white/20' : 'border-transparent hover:border-white'
              }`}>
                <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover bg-[#141414]" />
                {profile.is_kids && (
                  <div className="absolute bottom-0 left-0 right-0 bg-[#F59E0B] text-black text-xs font-bold py-0.5 text-center">
                    KIDS
                  </div>
                )}
              </div>
              <span className="mt-2 sm:mt-3 text-sm sm:text-base text-[#94A3B8] group-hover:text-white transition-colors">
                {profile.name}
              </span>
            </button>

            {/* Edit/Delete Buttons */}
            {isEditing && (
              <div className="absolute -top-2 -right-2 flex gap-1">
                <button
                  onClick={() => onDeleteProfile(profile.id)}
                  className="p-1.5 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Add Profile Button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex flex-col items-center group"
        >
          <div className="w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-lg border-2 border-dashed border-[#475569] flex items-center justify-center hover:border-white transition-colors bg-white/5">
            <Plus className="w-10 h-10 sm:w-12 sm:h-12 text-[#475569] group-hover:text-white transition-colors" />
          </div>
          <span className="mt-2 sm:mt-3 text-sm sm:text-base text-[#94A3B8] group-hover:text-white transition-colors">
            Ajouter
          </span>
        </button>
      </div>

      {/* Edit Profiles Button */}
      <button
        onClick={() => setIsEditing(!isEditing)}
        className={`px-6 py-2.5 rounded-lg border transition-colors ${
          isEditing 
            ? 'bg-white text-black border-white' 
            : 'border-[#475569] text-[#94A3B8] hover:border-white hover:text-white'
        }`}
      >
        {isEditing ? 'Terminé' : 'Gérer les profils'}
      </button>

      {/* Create Profile Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-md bg-[#141414] border-white/10">
          <h2 className="text-xl font-bold text-white mb-6">Créer un profil</h2>
          
          {/* Name Input */}
          <div className="mb-6">
            <label className="block text-sm text-[#94A3B8] mb-2">Nom du profil</label>
            <input
              type="text"
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              placeholder="Entrez un nom"
              className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-3 text-white placeholder:text-[#475569] focus:border-[#7C3AED]/50 focus:outline-none"
            />
          </div>

          {/* Avatar Selection */}
          <div className="mb-6">
            <label className="block text-sm text-[#94A3B8] mb-3">Avatar</label>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_OPTIONS.map((avatar, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedAvatar(avatar)}
                  className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                    selectedAvatar === avatar ? 'border-[#7C3AED] scale-110' : 'border-transparent hover:border-white/50'
                  }`}
                >
                  <img src={avatar} alt="" className="w-full h-full bg-[#1a1a1a]" />
                </button>
              ))}
            </div>
          </div>

          {/* Kids Toggle */}
          <div className="flex items-center justify-between mb-8 p-4 bg-white/5 rounded-lg">
            <div>
              <p className="text-white font-medium">Profil Enfant</p>
              <p className="text-sm text-[#94A3B8]">Contenu adapté aux enfants</p>
            </div>
            <button
              onClick={() => setIsKids(!isKids)}
              className={`w-12 h-7 rounded-full transition-colors ${isKids ? 'bg-[#7C3AED]' : 'bg-[#475569]'}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white transition-transform ${isKids ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => setShowCreateModal(false)}
              className="flex-1 py-3 rounded-lg border border-white/10 text-white hover:bg-white/5 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleCreate}
              disabled={!newProfileName.trim()}
              className="flex-1 py-3 rounded-lg bg-[#7C3AED] text-white font-semibold hover:bg-[#6D28D9] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Créer
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
