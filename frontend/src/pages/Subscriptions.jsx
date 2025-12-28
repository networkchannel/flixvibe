import { Check, Star, Zap, Crown, Gift, Sparkles, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import { toast } from 'sonner';

const PLANS = [
  {
    id: 'decouverte',
    name: 'Découverte',
    price: 0,
    priceDisplay: 'Gratuit',
    icon: Star,
    color: 'from-gray-600 to-gray-700',
    popular: false,
    features: [
      { text: '1 écran simultané', included: true },
      { text: 'Tous les films', included: true },
      { text: '1er épisode des séries', included: true },
      { text: 'Qualité 720p', included: true },
      { text: 'Visionnage illimité', included: false },
      { text: 'Téléchargement hors-ligne', included: false },
      { text: 'Regarder Ensemble', included: false },
      { text: 'Accès Avant-Première', included: false },
      { text: 'Qualité 4K Ultra HD', included: false },
      { text: 'TV Live', included: false },
      { text: 'Recommandation IA', included: false },
    ]
  },
  {
    id: 'cinephile',
    name: 'Cinéphile',
    price: 2.99,
    priceDisplay: '2,99€',
    period: '/mois',
    icon: Zap,
    color: 'from-[#7C3AED] to-[#2563EB]',
    popular: true,
    features: [
      { text: "Tout les avantages Découverte", included: true },
      { text: '2 écrans simultanés', included: true },
      { text: 'Tous les films & séries', included: true },
      { text: 'Qualité Full HD 1080p', included: true },
      { text: 'Visionnage illimité', included: true },
      { text: 'Téléchargement hors-ligne', included: true },
      { text: 'Regarder Ensemble', included: false },
      { text: 'Accès Avant-Première', included: false },
      { text: 'Qualité 4K Ultra HD', included: false },
      { text: 'TV Live', included: false },
      { text: 'Recommandation IA', included: false },
    ]
  },
  {
    id: 'premium',
    name: 'Premium VIP',
    price: 4.99,
    priceDisplay: '4,99€',
    period: '/mois',
    icon: Crown,
    color: 'from-[#F59E0B] to-[#EF4444]',
    popular: false,
    features: [
      { text: "Tout les avantages Découverte & Cinéphile", included: true },
      { text: '4 écrans simultanés', included: true },
      { text: 'Tous les films & séries', included: true },
      { text: 'Qualité 4K Ultra HD', included: true },
      { text: 'Visionnage illimité', included: true },
      { text: 'Regarder Ensemble', included: true },
      { text: 'Accès Avant-Première', included: true },
      { text: 'Téléchargement hors-ligne', included: true },
      { text: 'TV Live', included: true },
      { text: 'Support prioritaire', included: true },
      { text: 'Recommandation IA', included: true }
    ]
  }
];

export const Subscriptions = () => {
  const { user } = useAuth();
  const currentPlan = user?.subscription || 'decouverte';
  const [currentSlide, setCurrentSlide] = useState(0);

  // Filter plans based on current subscription
  const getVisiblePlans = () => {
    if (currentPlan === 'premium') {
      // Premium users only see their current plan
      return PLANS.filter(plan => plan.id === 'premium');
    } else if (currentPlan === 'cinephile') {
      // Cinephile users see their plan and upgrades
      return PLANS.filter(plan => plan.id === 'cinephile' || plan.id === 'premium');
    }
    // Free users see all plans
    return PLANS;
  };

  const visiblePlans = getVisiblePlans();
  const isPremium = currentPlan === 'premium';

  const handleSubscribe = async (planId) => {
    if (planId === 'decouverte') return;
    
    // Show Discord popup instead of payment
    const planName = PLANS.find(p => p.id === planId)?.name || 'Premium';
    
    toast(
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Crown className="w-5 h-5 text-[#7C3AED]" />
          <span className="font-bold text-white">Abonnement {planName}</span>
        </div>
        <p className="text-sm text-[#94A3B8]">
          Pour souscrire à cet abonnement, rejoignez notre Discord et contactez un administrateur !
        </p>
        <button
          onClick={() => {
            window.open('https://discord.gg/xYctRs48Re', '_blank');
            toast.dismiss();
          }}
          className="w-full py-2.5 px-4 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-white font-semibold transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
          </svg>
          Rejoindre le Discord
        </button>
      </div>,
      {
        duration: 10000,
        style: {
          background: '#1a1a1a',
          border: '1px solid rgba(124, 58, 237, 0.3)',
          borderRadius: '12px',
          padding: '16px',
        }
      }
    );
  };

  const handleChristmasOffer = () => {
    window.location.href = 'https://payment.flixvibe.com/christmas-offer';
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % visiblePlans.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + visiblePlans.length) % visiblePlans.length);
  };

  return (
    <main className="min-h-screen bg-[#050505] pt-24 sm:pt-28 md:pt-32 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-10">
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-3">
            Choisissez votre <span className="bg-gradient-to-r from-[#7C3AED] to-[#2563EB] bg-clip-text text-transparent">abonnement</span>
          </h1>
          <p className="text-sm sm:text-base text-[#94A3B8] max-w-xl mx-auto">
            Profitez de milliers de films et séries en illimité. Changez ou annulez à tout moment.
          </p>
        </div>

        {/* Christmas Offer Banner - Only show if not premium */}
        {!isPremium && (
          <div className="mb-8 p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-red-600/20 via-green-600/20 to-red-600/20 border border-red-500/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#F59E0B]/20 rounded-full blur-3xl" />
            <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-red-500 to-green-500 flex items-center justify-center flex-shrink-0">
                  <Gift className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    🎄 Offre Spéciale Noël
                    <Sparkles className="w-5 h-5 text-[#F59E0B]" />
                  </h3>
                  <p className="text-sm sm:text-base text-[#94A3B8]">
                    Premium VIP <span className="text-white font-bold">À VIE</span> pour seulement <span className="text-[#F59E0B] font-black text-lg sm:text-xl">50€</span>
                  </p>
                </div>
              </div>
              <button
                onClick={handleChristmasOffer}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-red-500 to-green-500 text-white font-bold hover:shadow-[0_0_30px_rgba(239,68,68,0.4)] transition-all hover:scale-105 whitespace-nowrap text-sm sm:text-base"
              >
                🎁 En profiter maintenant
              </button>
            </div>
          </div>
        )}

        {/* Premium User Message */}
        {isPremium && (
          <div className="mb-8 p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-[#F59E0B]/20 to-[#EF4444]/20 border border-[#F59E0B]/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#F59E0B]/20 rounded-full blur-3xl" />
            <div className="relative flex flex-col sm:flex-row items-center justify-center gap-4 text-center">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EF4444] flex items-center justify-center flex-shrink-0">
                <Crown className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white flex flex-wrap items-center justify-center gap-2">
                  👑 Vous êtes Premium VIP
                  <Sparkles className="w-5 h-5 text-[#F59E0B]" />
                </h3>
                <p className="text-sm sm:text-base text-[#94A3B8]">
                  Profitez de tous les avantages exclusifs de votre abonnement !
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Plans Grid - Desktop */}
        <div className="hidden md:grid md:grid-cols-3 gap-6">
          {visiblePlans.map((plan) => {
            const Icon = plan.icon;
            const isCurrentPlan = currentPlan === plan.id;

            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl overflow-hidden transition-all duration-300 hover:scale-[1.02] ${plan.popular ? 'ring-2 ring-[#7C3AED]' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white text-sm font-bold py-2 text-center">
                    LE PLUS POPULAIRE
                  </div>
                )}

                <div className={`h-full bg-[#141414] border border-white/10 p-6 ${plan.popular ? 'pt-12' : ''}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${plan.color}`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                  </div>

                  <div className="mb-6">
                    <span className="text-4xl font-black text-white">{plan.priceDisplay}</span>
                    {plan.period && <span className="text-[#94A3B8] ml-1">{plan.period}</span>}
                  </div>

                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-3">
                        {feature.included ? (
                          <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <X className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                        )}
                        <span className={`text-sm ${feature.included ? 'text-[#CBD5E1]' : 'text-[#64748B] line-through'}`}>
                          {feature.text}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={isCurrentPlan}
                    className={`w-full py-3 rounded-xl font-semibold transition-all ${
                      isCurrentPlan
                        ? 'bg-green-500/20 text-green-400 cursor-default'
                        : plan.popular
                        ? 'bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white hover:shadow-[0_0_30px_rgba(124,58,237,0.4)] disabled:opacity-50 disabled:cursor-not-allowed'
                        : 'bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed'
                    }`}
                  >
                    {isCurrentPlan ? 'Abonnement actuel' : plan.price === 0 ? 'Continuer gratuitement' : "S'abonner"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Plans Carousel - Mobile */}
        <div className="md:hidden relative">
          <div className="overflow-hidden">
            <div 
              className="flex transition-transform duration-300 ease-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {visiblePlans.map((plan) => {
                const Icon = plan.icon;
                const isCurrentPlan = currentPlan === plan.id;

                return (
                  <div
                    key={plan.id}
                    className="w-full flex-shrink-0 px-4"
                  >
                    <div className={`relative rounded-2xl overflow-hidden ${plan.popular ? 'ring-2 ring-[#7C3AED]' : ''}`}>
                      {plan.popular && (
                        <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white text-xs sm:text-sm font-bold py-2 text-center z-10">
                          LE PLUS POPULAIRE
                        </div>
                      )}

                      <div className={`h-full bg-[#141414] border border-white/10 p-5 sm:p-6 ${plan.popular ? 'pt-12' : ''}`}>
                        <div className="flex items-center gap-3 mb-4">
                          <div className={`p-2.5 sm:p-3 rounded-xl bg-gradient-to-br ${plan.color}`}>
                            <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                          </div>
                          <h3 className="text-lg sm:text-xl font-bold text-white">{plan.name}</h3>
                        </div>

                        <div className="mb-5 sm:mb-6">
                          <span className="text-3xl sm:text-4xl font-black text-white">{plan.priceDisplay}</span>
                          {plan.period && <span className="text-[#94A3B8] ml-1 text-sm">{plan.period}</span>}
                        </div>

                        <ul className="space-y-2.5 sm:space-y-3 mb-6 sm:mb-8 max-h-[280px] overflow-y-auto">
                          {plan.features.map((feature, i) => (
                            <li key={i} className="flex items-start gap-2.5 sm:gap-3">
                              {feature.included ? (
                                <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-500 flex-shrink-0 mt-0.5" />
                              ) : (
                                <X className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 flex-shrink-0 mt-0.5" />
                              )}
                              <span className={`text-xs sm:text-sm ${feature.included ? 'text-[#CBD5E1]' : 'text-[#64748B] line-through'}`}>
                                {feature.text}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <button
                          onClick={() => handleSubscribe(plan.id)}
                          disabled={isCurrentPlan}
                          className={`w-full py-3 rounded-xl font-semibold transition-all text-sm sm:text-base ${
                            isCurrentPlan
                              ? 'bg-green-500/20 text-green-400 cursor-default'
                              : plan.popular
                              ? 'bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white hover:shadow-[0_0_30px_rgba(124,58,237,0.4)] disabled:opacity-50 disabled:cursor-not-allowed'
                              : 'bg-white/10 text-white hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed'
                          }`}
                        >
                          {isCurrentPlan ? 'Abonnement actuel' : plan.price === 0 ? 'Continuer gratuitement' : "S'abonner"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 z-20 p-2 rounded-full bg-[#141414] border border-white/10 text-white hover:bg-white/10 transition-colors"
            aria-label="Plan précédent"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 z-20 p-2 rounded-full bg-[#141414] border border-white/10 text-white hover:bg-white/10 transition-colors"
            aria-label="Plan suivant"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Dots Indicator */}
          <div className="flex justify-center gap-2 mt-6">
            {visiblePlans.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentSlide ? 'bg-[#7C3AED] w-8' : 'bg-white/30'
                }`}
                aria-label={`Aller au plan ${index + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="mt-8 sm:mt-10 text-center">
          <p className="text-[#94A3B8] text-xs sm:text-sm">
            Tous les prix incluent la TVA. Vous pouvez annuler à tout moment.
          </p>
        </div>
      </div>
    </main>
  );
};
