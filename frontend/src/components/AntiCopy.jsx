import { useEffect, useState } from 'react';
import { Shield, AlertTriangle } from 'lucide-react';

export const AntiCopy = () => {
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');

  useEffect(() => {
    // Message d'avertissement
    const triggerWarning = (message) => {
      setWarningMessage(message);
      setShowWarning(true);
      setTimeout(() => setShowWarning(false), 2500);
    };

    // Bloquer clic droit
    const handleContextMenu = (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerWarning('Le clic droit est désactivé');
      return false;
    };

    // Bloquer raccourcis clavier
    const handleKeyDown = (e) => {
      // F12
      if (e.key === 'F12') {
        e.preventDefault();
        triggerWarning('Les outils de développement sont bloqués');
        return false;
      }
      // Ctrl+Shift+I (DevTools)
      if (e.ctrlKey && e.shiftKey && e.key === 'I') {
        e.preventDefault();
        triggerWarning('Les outils de développement sont bloqués');
        return false;
      }
      // Ctrl+Shift+J (Console)
      if (e.ctrlKey && e.shiftKey && e.key === 'J') {
        e.preventDefault();
        triggerWarning('La console est bloquée');
        return false;
      }
      // Ctrl+U (View Source)
      if (e.ctrlKey && e.key === 'u') {
        e.preventDefault();
        triggerWarning('Le code source est protégé');
        return false;
      }
      // Ctrl+S (Save)
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        triggerWarning('La sauvegarde est désactivée');
        return false;
      }
      // Ctrl+C sur la page (pas dans les inputs)
      if (e.ctrlKey && e.key === 'c' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        triggerWarning('La copie est désactivée');
        return false;
      }
    };

    // Bloquer sélection de texte
    const handleSelectStart = (e) => {
      if (!['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
        e.preventDefault();
        return false;
      }
    };

    // Bloquer drag
    const handleDragStart = (e) => {
      e.preventDefault();
      return false;
    };

    // Bloquer copie
    const handleCopy = (e) => {
      if (!['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        triggerWarning('La copie est désactivée');
        return false;
      }
    };

    // Ajouter les listeners
    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('selectstart', handleSelectStart, true);
    document.addEventListener('dragstart', handleDragStart, true);
    document.addEventListener('copy', handleCopy, true);

    // Désactiver console
    const disableConsole = () => {
      const noop = () => {};
      ['log', 'debug', 'info', 'warn', 'error', 'table', 'trace'].forEach(method => {
        window.console[method] = noop;
      });
    };
    
    // Activer en production seulement
    if (process.env.NODE_ENV === 'production') {
      disableConsole();
    }

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('selectstart', handleSelectStart, true);
      document.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('copy', handleCopy, true);
    };
  }, []);

  return (
    <>
      {/* Warning Overlay */}
      <div
        className={`fixed inset-0 z-[9999] pointer-events-none transition-opacity duration-300 ${
          showWarning ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Background flash */}
        <div className={`absolute inset-0 bg-red-500/10 transition-opacity duration-150 ${showWarning ? 'opacity-100' : 'opacity-0'}`} />
        
        {/* Warning Toast */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${
          showWarning ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
        }`}>
          <div className="flex items-center gap-4 px-8 py-6 rounded-2xl bg-[#141414]/95 backdrop-blur-xl border border-red-500/50 shadow-[0_0_60px_rgba(239,68,68,0.3)]">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center animate-pulse">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span className="text-red-500 font-bold text-sm uppercase tracking-wide">Protection active</span>
              </div>
              <p className="text-white font-semibold text-lg">{warningMessage}</p>
            </div>
          </div>
        </div>
      </div>

      {/* CSS pour bloquer sélection */}
      <style>{`
        body {
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          user-select: none;
          -webkit-touch-callout: none;
        }
        input, textarea {
          -webkit-user-select: text;
          -moz-user-select: text;
          -ms-user-select: text;
          user-select: text;
        }
        img, video {
          pointer-events: none;
          -webkit-user-drag: none;
          user-drag: none;
        }
      `}</style>
    </>
  );
};