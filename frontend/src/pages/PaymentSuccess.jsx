import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Loader2, Crown, Zap } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export const PaymentSuccess = () => {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState('checking'); // checking, success, error
  const [paymentInfo, setPaymentInfo] = useState(null);

  useEffect(() => {
    const checkPaymentStatus = async () => {
      const paymentId = sessionStorage.getItem('current_payment_id');
      
      if (!paymentId) {
        setStatus('error');
        return;
      }

      try {
        const token = localStorage.getItem('flixvibe_token');
        const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
        
        // Poll payment status
        let attempts = 0;
        const maxAttempts = 20; // 20 attempts = 1 minute
        
        const pollStatus = async () => {
          try {
            const response = await axios.get(
              `${backendUrl}/api/payments/${paymentId}/status`,
              {
                headers: {
                  'Authorization': `Bearer ${token}`
                }
              }
            );
            
            const data = response.data;
            
            if (data.status === 'completed') {
              setPaymentInfo(data);
              setStatus('success');
              
              // Refresh user data
              await refreshUser();
              
              // Clear payment ID
              sessionStorage.removeItem('current_payment_id');
              
              // Redirect to home after 3 seconds
              setTimeout(() => {
                navigate('/');
              }, 3000);
            } else if (data.status === 'pending' && attempts < maxAttempts) {
              attempts++;
              setTimeout(pollStatus, 3000); // Check again in 3 seconds
            } else if (data.status === 'failed' || data.status === 'expired') {
              setStatus('error');
            } else {
              // Still pending after max attempts
              setStatus('error');
            }
          } catch (error) {
            console.error('Status check error:', error);
            if (attempts < maxAttempts) {
              attempts++;
              setTimeout(pollStatus, 3000);
            } else {
              setStatus('error');
            }
          }
        };
        
        pollStatus();
        
      } catch (error) {
        console.error('Payment check error:', error);
        setStatus('error');
      }
    };

    checkPaymentStatus();
  }, [navigate, refreshUser]);

  const getPlanIcon = (planId) => {
    if (planId === 'premium') return Crown;
    if (planId === 'cinephile') return Zap;
    return CheckCircle;
  };

  const getPlanColor = (planId) => {
    if (planId === 'premium') return 'from-[#F59E0B] to-[#EF4444]';
    if (planId === 'cinephile') return 'from-[#7C3AED] to-[#2563EB]';
    return 'from-green-500 to-emerald-500';
  };

  return (
    <main className="min-h-screen bg-[#050505] pt-32 pb-16 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        {status === 'checking' && (
          <div className="bg-[#141414] border border-white/10 rounded-2xl p-8 text-center">
            <div className="flex justify-center mb-6">
              <Loader2 className="w-16 h-16 text-[#7C3AED] animate-spin" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">
              Vérification du paiement...
            </h2>
            <p className="text-[#94A3B8]">
              Nous vérifions la confirmation de votre paiement. Cela peut prendre quelques secondes.
            </p>
          </div>
        )}

        {status === 'success' && paymentInfo && (
          <div className="bg-[#141414] border border-white/10 rounded-2xl p-8 text-center">
            <div className="flex justify-center mb-6">
              <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${getPlanColor(paymentInfo.plan_id)} flex items-center justify-center`}>
                {(() => {
                  const Icon = getPlanIcon(paymentInfo.plan_id);
                  return <Icon className="w-10 h-10 text-white" />;
                })()}
              </div>
            </div>
            
            <div className="mb-6">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-3xl font-black text-white mb-3">
                Paiement réussi ! 🎉
              </h2>
              <p className="text-[#94A3B8] mb-6">
                Votre abonnement a été activé avec succès.
              </p>
            </div>

            <div className="bg-[#0A0A0A] rounded-xl p-6 mb-6 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[#94A3B8]">Plan</span>
                <span className="text-white font-bold capitalize">{paymentInfo.plan_id}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#94A3B8]">Montant</span>
                <span className="text-white font-bold">{paymentInfo.amount_eur}€</span>
              </div>
              {paymentInfo.value_coin_received && (
                <div className="flex justify-between items-center">
                  <span className="text-[#94A3B8]">USDC reçu</span>
                  <span className="text-[#10B981] font-bold">{paymentInfo.value_coin_received} USDC</span>
                </div>
              )}
            </div>

            <p className="text-sm text-[#64748B] mb-6">
              Redirection automatique dans quelques secondes...
            </p>

            <button
              onClick={() => navigate('/')}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-semibold hover:shadow-[0_0_30px_rgba(124,58,237,0.4)] transition-all"
            >
              Commencer à regarder
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="bg-[#141414] border border-red-500/30 rounded-2xl p-8 text-center">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-red-500" />
              </div>
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-3">
              Problème de vérification
            </h2>
            <p className="text-[#94A3B8] mb-6">
              Nous n'avons pas pu vérifier votre paiement. Si vous avez effectué un paiement, ne vous inquiétez pas, 
              votre abonnement sera activé automatiquement dans quelques minutes.
            </p>

            <div className="space-y-3">
              <button
                onClick={() => window.location.reload()}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-semibold hover:shadow-[0_0_30px_rgba(124,58,237,0.4)] transition-all"
              >
                Vérifier à nouveau
              </button>
              
              <button
                onClick={() => navigate('/subscriptions')}
                className="w-full py-3 rounded-xl bg-white/10 text-white font-semibold hover:bg-white/20 transition-all"
              >
                Retour aux abonnements
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
