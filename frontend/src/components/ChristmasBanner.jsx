import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Gift, Sparkles } from 'lucide-react';

export const ChristmasBanner = () => {
  const [show, setShow] = useState(true);
  const navigate = useNavigate();

  if (!show) return null;

  return (
    <div className="bg-gradient-to-r from-red-600 via-red-500 to-green-600 text-white">
      <div className="max-w-[1600px] mx-auto px-4 py-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 justify-center">
          <Sparkles className="w-4 h-4 animate-pulse" />
          <span className="text-sm font-medium">
            🎄 <span className="font-bold">Offre Noël :</span> Premium VIP à vie pour seulement <span className="font-black">50€</span> !
          </span>
          <button
            onClick={() => navigate('/subscriptions')}
            className="px-3 py-1 rounded-full bg-white text-red-600 text-xs font-bold hover:bg-white/90 transition-colors"
          >
            En profiter
          </button>
        </div>
        <button onClick={() => setShow(false)} className="p-1 hover:bg-white/20 rounded">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
