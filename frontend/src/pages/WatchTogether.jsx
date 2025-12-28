import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, Copy, Check, Play, MessageCircle, X, Plus, LogIn } from 'lucide-react';
import { VideoPlayer } from '../components/VideoPlayer';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import api from '../lib/api';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { PaywallMessage } from '../components/PaywallMessage';

export const WatchTogether = () => {
  const { sessionCode } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Check if user has watch_together access - Show paywall instead of redirecting
    if (user?.subscription !== 'premium') {
      return;
    }

    // If no session code, show modal to create or join
    if (!sessionCode) {
      setShowModal(true);
      return;
    }

    // Fetch existing session
    const fetchSession = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/watch-together/${sessionCode}`);
        setSession(response.data);
      } catch (error) {
        toast.error('Session non trouvée');
        navigate('/watch-together');
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [sessionCode, isAuthenticated, user, navigate]);

  const handleCreateSession = async () => {
    try {
      // For demo, using a default movie
      const response = await api.post('/watch-together/create', {
        content_id: 1,
        content_type: 'movie',
        content_title: 'Session de visionnage',
        video_url: 'https://example.com/video.mp4'
      });
      
      setSession(response.data);
      setShowModal(false);
      navigate(`/watch-together/${response.data.session_code}`);
      toast.success('Session créée avec succès !');
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('Cette fonctionnalité est réservée aux abonnés Premium VIP');
        navigate('/subscriptions');
      } else {
        toast.error('Erreur lors de la création de la session');
      }
    }
  };

  const handleJoinSession = async () => {
    if (!joinCode.trim()) {
      toast.error('Veuillez entrer un code de session');
      return;
    }

    setIsJoining(true);
    try {
      const response = await api.post('/watch-together/join', {
        session_code: joinCode.toUpperCase()
      });
      
      setSession(response.data);
      setShowModal(false);
      navigate(`/watch-together/${joinCode.toUpperCase()}`);
      toast.success('Session rejointe avec succès !');
    } catch (error) {
      if (error.response?.status === 404) {
        toast.error('Session non trouvée. Vérifiez le code.');
      } else if (error.response?.status === 403) {
        toast.error('Cette fonctionnalité est réservée aux abonnés Premium VIP');
        navigate('/subscriptions');
      } else {
        toast.error('Erreur lors de la connexion à la session');
      }
    } finally {
      setIsJoining(false);
    }
  };

  const copyLink = () => {
    const link = `${window.location.origin}/watch-together/${sessionCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success('Lien copié !');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEndSession = async () => {
    try {
      await api.delete(`/watch-together/${sessionCode}`);
      toast.success('Session terminée');
      navigate('/');
    } catch (error) {
      toast.error('Erreur lors de la fermeture');
    }
  };

  const sendMessage = () => {
    if (newMessage.trim()) {
      setMessages([...messages, { user: user?.username, text: newMessage, time: new Date() }]);
      setNewMessage('');
    }
  };

  // Show paywall if not premium
  if (isAuthenticated && user?.subscription !== 'premium') {
    return <PaywallMessage feature="Regarder Ensemble" color="from-[#F59E0B] to-[#EF4444]" />;
  }

  // Show modal for create/join
  if (showModal) {
    return (
      <div className="min-h-screen bg-[#050505] pt-28 sm:pt-32 flex items-center justify-center px-4">
        <div className="max-w-2xl w-full bg-[#141414] border border-white/10 rounded-2xl p-6 sm:p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EF4444] flex items-center justify-center mx-auto mb-4">
              <Users className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-black text-white mb-2">Regarder Ensemble</h1>
            <p className="text-[#94A3B8]">Créez une session ou rejoignez vos amis</p>
          </div>

          <div className="space-y-4">
            {/* Create Session */}
            <button
              onClick={handleCreateSession}
              className="w-full p-6 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white hover:shadow-[0_0_30px_rgba(124,58,237,0.4)] transition-all hover:scale-[1.02] group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-white/20">
                  <Plus className="w-6 h-6" />
                </div>
                <div className="text-left flex-1">
                  <h3 className="text-lg font-bold mb-1">Créer une session</h3>
                  <p className="text-sm text-white/80">Démarrez une nouvelle session et invitez vos amis</p>
                </div>
              </div>
            </button>

            {/* Join Session */}
            <div className="p-6 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-4 mb-4">
                <div className="p-3 rounded-lg bg-white/10">
                  <LogIn className="w-6 h-6 text-white" />
                </div>
                <div className="text-left flex-1">
                  <h3 className="text-lg font-bold text-white mb-1">Rejoindre une session</h3>
                  <p className="text-sm text-[#94A3B8]">Entrez le code de session partagé par votre ami</p>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinSession()}
                  placeholder="CODE SESSION (ex: ABC12345)"
                  className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder:text-[#475569] focus:border-[#7C3AED] focus:outline-none uppercase"
                  maxLength={8}
                />
                <button
                  onClick={handleJoinSession}
                  disabled={isJoining || !joinCode.trim()}
                  className="px-6 py-3 bg-[#7C3AED] text-white rounded-lg hover:bg-[#6D28D9] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                >
                  {isJoining ? 'Connexion...' : 'Rejoindre'}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={() => navigate('/')}
              className="text-[#94A3B8] hover:text-white transition-colors"
            >
              Retour à l'accueil
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-screen bg-[#050505]">
      {/* Top Bar - Session Info */}
      <div className="fixed top-20 sm:top-24 lg:top-28 left-0 right-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-sm border-b border-white/10 px-4 py-3 sm:py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
            <h1 className="text-white font-semibold truncate text-sm sm:text-base">{session.content_title}</h1>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/30">
              <Users className="w-4 h-4 text-[#7C3AED]" />
              <span className="text-sm text-[#7C3AED] font-medium">{session.participants?.length || 1}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={copyLink}
              className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors text-sm flex-1 sm:flex-initial justify-center"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span className="hidden sm:inline">Inviter</span>
            </button>
            <button
              onClick={() => setShowChat(!showChat)}
              className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
            </button>
            {session.host_id === user?.id && (
              <button
                onClick={handleEndSession}
                className="px-3 sm:px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors text-sm whitespace-nowrap"
              >
                Terminer
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content - Add proper padding for fixed header */}
      <div className="pt-40 sm:pt-44 lg:pt-48 flex flex-col lg:flex-row">
        {/* Video Player */}
        <div className={`flex-1 transition-all ${showChat ? 'lg:mr-80' : ''}`}>
          <div className="aspect-video bg-black">
            <VideoPlayer
              src={session.video_url || ''}
              poster=""
              title={session.content_title}
              autoPlay={false}
            />
          </div>

          {/* Participants */}
          <div className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Participants</h2>
            <div className="flex flex-wrap gap-3">
              {session.participants?.map((p, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-2 px-3 py-2 rounded-full ${
                    p.id === session.host_id ? 'bg-[#7C3AED]/20 border border-[#7C3AED]/30' : 'bg-white/10'
                  }`}
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center text-xs font-bold text-white">
                    {p.name?.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm text-white">{p.name}</span>
                  {p.id === session.host_id && (
                    <span className="text-xs text-[#7C3AED]">(Hôte)</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Sidebar */}
        {showChat && (
          <div className="fixed right-0 top-40 sm:top-44 lg:top-48 bottom-0 w-full lg:w-80 bg-[#0A0A0A] border-l border-white/10 flex flex-col z-30">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-semibold text-white">Chat</h3>
              <button onClick={() => setShowChat(false)} className="p-1 hover:bg-white/10 rounded">
                <X className="w-5 h-5 text-[#94A3B8]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => (
                <div key={i} className="bg-white/5 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-[#7C3AED]">{msg.user}</span>
                    <span className="text-xs text-[#475569]">
                      {msg.time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-sm text-white">{msg.text}</p>
                </div>
              ))}
              {messages.length === 0 && (
                <p className="text-center text-[#475569] text-sm">Aucun message</p>
              )}
            </div>

            <div className="p-4 border-t border-white/10">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Votre message..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder:text-[#475569] focus:border-[#7C3AED]/50 focus:outline-none"
                />
                <button
                  onClick={sendMessage}
                  className="px-4 py-2 bg-[#7C3AED] text-white rounded-lg hover:bg-[#6D28D9] transition-colors"
                >
                  Envoyer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
