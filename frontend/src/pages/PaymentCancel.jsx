import { useNavigate } from 'react-router-dom';
import { XCircle, ArrowLeft, CreditCard } from 'lucide-react';

export const PaymentCancel = () => {
  const navigate = useNavigate();

  const handleRetry = () => {
    // Clear any stored payment ID
    sessionStorage.removeItem('current_payment_id');
    navigate('/subscriptions');
  };

  return (
    <main className="min-h-screen bg-[#050505] pt-32 pb-16 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="bg-[#141414] border border-white/10 rounded-2xl p-8 text-center">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-full bg-[#64748B]/20 flex items-center justify-center">
              <XCircle className="w-10 h-10 text-[#64748B]" />
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-white mb-3">
            Paiement annulé
          </h2>
          <p className="text-[#94A3B8] mb-8">
            Votre paiement a été annulé. Aucun montant n'a été débité.
          </p>

          <div className="bg-[#0A0A0A] rounded-xl p-6 mb-8">
            <div className="flex items-start gap-4 text-left">
              <CreditCard className="w-6 h-6 text-[#7C3AED] flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-white font-semibold mb-2">Besoin d'aide ?</h3>
                <p className="text-sm text-[#94A3B8]">
                  Si vous rencontrez des difficultés avec le paiement, notre équipe support est là pour vous aider.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleRetry}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-semibold hover:shadow-[0_0_30px_rgba(124,58,237,0.4)] transition-all"
            >
              Réessayer le paiement
            </button>
            
            <button
              onClick={() => navigate('/')}
              className="w-full py-3 rounded-xl bg-white/10 text-white font-semibold hover:bg-white/20 transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              Retour à l'accueil
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
