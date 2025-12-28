import { useState } from 'react';
import { Save, Shield, Key, Bell, Palette } from 'lucide-react';
import { toast } from 'sonner';

export const AdminSettings = () => {
  const [settings, setSettings] = useState({
    siteName: 'FlixVibe',
    siteDescription: 'La meilleure plateforme de streaming',
    maintenanceMode: false,
    registrationEnabled: true,
    trialDuration: 10,
    referralBonus: 30
  });

  const handleSave = () => {
    toast.success('Paramètres sauvegardés');
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Paramètres</h1>
        <p className="text-[#94A3B8]">Configuration générale</p>
      </div>

      <div className="space-y-6">
        {/* General Settings */}
        <div className="bg-[#141414] rounded-2xl border border-white/5 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Palette className="w-5 h-5 text-blue-400" />
            </div>
            <h2 className="text-lg font-semibold text-white">Général</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-[#94A3B8] mb-2">Nom du site</label>
              <input
                type="text"
                value={settings.siteName}
                onChange={(e) => setSettings({...settings, siteName: e.target.value})}
                className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-3 text-white"
              />
            </div>
            <div>
              <label className="block text-sm text-[#94A3B8] mb-2">Description</label>
              <textarea
                value={settings.siteDescription}
                onChange={(e) => setSettings({...settings, siteDescription: e.target.value})}
                rows={3}
                className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-3 text-white"
              />
            </div>
          </div>
        </div>

        {/* Access Settings */}
        <div className="bg-[#141414] rounded-2xl border border-white/5 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-green-500/20">
              <Shield className="w-5 h-5 text-green-400" />
            </div>
            <h2 className="text-lg font-semibold text-white">Accès</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5">
              <div>
                <p className="text-white font-medium">Mode maintenance</p>
                <p className="text-sm text-[#94A3B8]">Désactive l'accès au site</p>
              </div>
              <button
                onClick={() => setSettings({...settings, maintenanceMode: !settings.maintenanceMode})}
                className={`w-12 h-7 rounded-full transition-colors ${settings.maintenanceMode ? 'bg-red-500' : 'bg-[#475569]'}`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${settings.maintenanceMode ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5">
              <div>
                <p className="text-white font-medium">Inscriptions actives</p>
                <p className="text-sm text-[#94A3B8]">Autoriser les nouvelles inscriptions</p>
              </div>
              <button
                onClick={() => setSettings({...settings, registrationEnabled: !settings.registrationEnabled})}
                className={`w-12 h-7 rounded-full transition-colors ${settings.registrationEnabled ? 'bg-green-500' : 'bg-[#475569]'}`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${settings.registrationEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Trial & Referral */}
        <div className="bg-[#141414] rounded-2xl border border-white/5 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-[#7C3AED]/20">
              <Key className="w-5 h-5 text-[#7C3AED]" />
            </div>
            <h2 className="text-lg font-semibold text-white">Essai & Parrainage</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[#94A3B8] mb-2">Durée d'essai (minutes)</label>
              <input
                type="number"
                value={settings.trialDuration}
                onChange={(e) => setSettings({...settings, trialDuration: parseInt(e.target.value)})}
                className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-3 text-white"
              />
            </div>
            <div>
              <label className="block text-sm text-[#94A3B8] mb-2">Bonus parrainage (minutes)</label>
              <input
                type="number"
                value={settings.referralBonus}
                onChange={(e) => setSettings({...settings, referralBonus: parseInt(e.target.value)})}
                className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg px-4 py-3 text-white"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-semibold flex items-center justify-center gap-2 hover:shadow-[0_0_30px_rgba(124,58,237,0.4)] transition-all"
        >
          <Save className="w-5 h-5" />
          Sauvegarder les paramètres
        </button>
      </div>
    </div>
  );
};
