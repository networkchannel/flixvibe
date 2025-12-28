import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Search, Loader2, MessageCircle, Film, Tv } from 'lucide-react';
import api from '../lib/api';
import { ContentCard } from './ContentCard';

const AI_PHRASES = [
  "Ça pourrait te convenir ! 🎬",
  "J'ai trouvé quelque chose pour toi ! ✨",
  "Regarde ce que j'ai déniché ! 🔍",
  "Ces films devraient te plaire ! 🎭",
  "Voici ce qui correspond à ta recherche ! 🎯",
  "J'ai des pépites pour toi ! 💎",
  "Parfait pour toi, non ? 🌟",
  "Je pense que tu vas adorer ! ❤️",
  "Excellent choix de recherche ! 👌",
  "Découvre ces merveilles ! 🎪"
];

export const AIRecommendationSearch = () => {
  const [query, setQuery] = useState('');
  const [contentType, setContentType] = useState('movie');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [aiPhrase, setAiPhrase] = useState('');
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setError('');
    setShowResults(false);

    try {
      const response = await api.post('/content/ai-recommend', {
        query: query.trim(),
        content_type: contentType
      });

      setResults(response.data.recommendations || []);
      
      // Choisir une phrase aléatoire
      const randomPhrase = AI_PHRASES[Math.floor(Math.random() * AI_PHRASES.length)];
      setAiPhrase(randomPhrase);
      
      // Petit délai pour l'animation
      setTimeout(() => {
        setShowResults(true);
      }, 1500);
      
    } catch (err) {
      console.error('AI Search error:', err);
      setError(err.response?.data?.detail || 'Erreur lors de la recherche');
    } finally {
      setTimeout(() => setSearching(false), 1500);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#050505] via-[#0a0a14] to-[#050505] pt-28 sm:pt-32 lg:pt-36 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Hero Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#7C3AED]/20 to-[#2563EB]/20 border border-[#7C3AED]/30 mb-6">
            <Sparkles className="w-4 h-4 text-[#7C3AED] animate-pulse" />
            <span className="text-[#7C3AED] font-semibold text-sm">Intelligence Artificielle Avancée</span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-4">
            <span className="bg-gradient-to-r from-[#7C3AED] via-[#A78BFA] to-[#7C3AED] bg-clip-text text-transparent animate-gradient">Flixy l'IA</span>
          </h1>
          
          <p className="text-[#94A3B8] text-base sm:text-lg max-w-2xl mx-auto">
            Décris ce que tu cherches, je comprends tes émotions et tes envies !
          </p>
        </motion.div>

        {/* Search Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="max-w-4xl mx-auto mb-12"
        >
          <form onSubmit={handleSearch} className="space-y-4">
            {/* Type Selection */}
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setContentType('movie')}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                  contentType === 'movie'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white shadow-lg shadow-[#7C3AED]/50'
                    : 'bg-white/10 text-[#94A3B8] hover:bg-white/20'
                }`}
              >
                <Film className="w-5 h-5" />
                Films
              </button>
              <button
                type="button"
                onClick={() => setContentType('series')}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                  contentType === 'series'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white shadow-lg shadow-[#7C3AED]/50'
                    : 'bg-white/10 text-[#94A3B8] hover:bg-white/20'
                }`}
              >
                <Tv className="w-5 h-5" />
                Séries
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-[#7C3AED]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ex: film qui parle d'une poupée maléfique ou montée d'adrénaline"
                className="w-full bg-[#141414] border-2 border-white/10 focus:border-[#7C3AED]/50 rounded-2xl pl-16 pr-6 py-5 text-white placeholder:text-[#475569] focus:outline-none text-lg transition-all"
              />
            </div>

            {/* Search Button */}
            <button
              type="submit"
              disabled={!query.trim() || searching}
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-bold text-lg hover:shadow-[0_0_40px_rgba(124,58,237,0.5)] transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-3"
            >
              {searching ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Recherche en cours...
                </>
              ) : (
                <>
                  <Sparkles className="w-6 h-6" />
                  Lancer la recherche IA
                </>
              )}
            </button>
          </form>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 text-center"
            >
              {error}
            </motion.div>
          )}
        </motion.div>

        {/* AI Character Animation */}
        <AnimatePresence>
          {searching && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex justify-center mb-12"
            >
              <div className="relative">
                {/* Character (Robot/AI Icon) */}
                <motion.div
                  animate={{
                    y: [0, -10, 0],
                    rotate: [0, 5, -5, 0]
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="relative w-32 h-32 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center shadow-2xl shadow-[#7C3AED]/50"
                >
                  <Sparkles className="w-16 h-16 text-white" />
                  
                  {/* Scanning Effect */}
                  <motion.div
                    animate={{
                      scale: [1, 1.5, 1],
                      opacity: [0.5, 0, 0.5]
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity
                    }}
                    className="absolute inset-0 rounded-full border-4 border-[#7C3AED]"
                  />
                </motion.div>

                {/* Searching Text */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 text-center"
                >
                  <p className="text-white font-semibold text-lg mb-2">Flixy analyse ta demande...</p>
                  <div className="flex justify-center gap-1">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{
                          scale: [1, 1.5, 1],
                          opacity: [0.3, 1, 0.3]
                        }}
                        transition={{
                          duration: 1,
                          repeat: Infinity,
                          delay: i * 0.2
                        }}
                        className="w-2 h-2 rounded-full bg-[#7C3AED]"
                      />
                    ))}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* AI Response with Speech Bubble */}
        <AnimatePresence>
          {showResults && results.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-12"
            >
              <div className="flex justify-center mb-8">
                <div className="relative max-w-2xl">
                  {/* AI Character Small */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -left-16 top-0 w-12 h-12 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center shadow-lg hidden sm:flex"
                  >
                    <Sparkles className="w-6 h-6 text-white" />
                  </motion.div>

                  {/* Speech Bubble */}
                  <motion.div
                    initial={{ scale: 0, x: -20 }}
                    animate={{ scale: 1, x: 0 }}
                    transition={{ type: "spring", duration: 0.6 }}
                    className="relative p-6 rounded-2xl bg-gradient-to-r from-[#7C3AED]/20 to-[#2563EB]/20 border-2 border-[#7C3AED]/30 backdrop-blur-sm"
                  >
                    {/* Bubble Arrow */}
                    <div className="absolute -left-3 top-6 w-6 h-6 bg-gradient-to-br from-[#7C3AED]/20 to-[#2563EB]/20 border-l-2 border-b-2 border-[#7C3AED]/30 rotate-45 hidden sm:block" />
                    
                    <div className="flex items-center gap-3">
                      <MessageCircle className="w-8 h-8 text-[#7C3AED] flex-shrink-0" />
                      <p className="text-white text-xl font-semibold">{aiPhrase}</p>
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* Results Count */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-center mb-8"
              >
                <p className="text-[#94A3B8] text-lg">
                  <span className="text-[#7C3AED] font-bold">{results.length}</span> résultat{results.length > 1 ? 's' : ''} trouvé{results.length > 1 ? 's' : ''}
                </p>
              </motion.div>

              {/* Results Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
                {results.map((item, index) => (
                  <motion.div
                    key={`${item.type}-${item.id}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + index * 0.05 }}
                  >
                    <ContentCard item={item} />
                    {/* Match Percentage Badge */}
                    {item.match_percentage && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.6 + index * 0.05 }}
                        className="mt-2 text-center"
                      >
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/30 text-[#7C3AED] text-xs font-bold">
                          <Sparkles className="w-3 h-3" />
                          {item.match_percentage}% match
                        </span>
                      </motion.div>
                    )}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* No Results */}
        {showResults && results.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20"
          >
            <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-6">
              <Search className="w-12 h-12 text-[#475569]" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">Aucun résultat trouvé</h3>
            <p className="text-[#94A3B8]">Essaie avec une autre description !</p>
          </motion.div>
        )}

        {/* Tips Section */}
        {!searching && !showResults && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="max-w-4xl mx-auto"
          >
            <h3 className="text-2xl font-bold text-white text-center mb-6">💡 Exemples de recherches</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { text: "Film qui parle d'une poupée maléfique", emoji: "🎭" },
                { text: "Films tendance en 2025", emoji: "🔥" },
                { text: "Quelque chose qui me fait monter l'adrénaline", emoji: "⚡" },
                { text: "Film pour rire avec la famille", emoji: "😄" }
              ].map((example, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  onClick={() => setQuery(example.text)}
                  className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-[#7C3AED]/50 hover:bg-white/10 transition-all text-left group"
                >
                  <span className="text-2xl mb-2 block">{example.emoji}</span>
                  <p className="text-white text-sm group-hover:text-[#7C3AED] transition-colors">
                    "{example.text}"
                  </p>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};