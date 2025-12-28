import { useAuth } from '../context/AuthContext';
import { AIRecommendationSearch } from '../components/AIRecommendationSearch';
import { PaywallMessage } from '../components/PaywallMessage';

export const AIRecommendation = () => {
  const { user, isAuthenticated } = useAuth();
  
  // Vérifier si l'utilisateur a un abonnement premium
  const isPremium = user?.subscription === 'premium';
  
  // Afficher le paywall si l'utilisateur n'est pas premium
  if (!isPremium) {
    return <PaywallMessage feature="Flixy l'IA" color="from-[#7C3AED] to-[#2563EB]" />;
  }
  
  return <AIRecommendationSearch />;
};