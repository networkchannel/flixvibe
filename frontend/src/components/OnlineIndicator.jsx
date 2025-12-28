import { useState, useEffect } from 'react';
import { Users } from 'lucide-react';
import api from '../lib/api';

export const OnlineIndicator = () => {
  const [onlineCount, setOnlineCount] = useState(0);

  useEffect(() => {
    const fetchOnlineUsers = async () => {
      try {
        const response = await api.get('/online-users');
        setOnlineCount(response.data.count || 0);
      } catch (error) {
        console.error('Failed to fetch online users:', error);
      }
    };

    fetchOnlineUsers();
    const interval = setInterval(fetchOnlineUsers, 15000); // Update every 15s

    return () => clearInterval(interval);
  }, []);

  if (onlineCount === 0) return null;

  return (
    <>
      {/* Desktop Version - Full */}
      <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/20 border border-green-500/30">
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        <span className="text-xs font-medium text-green-400">{onlineCount}</span>
        <Users className="w-3.5 h-3.5 text-green-400" />
      </div>
      
      {/* Mobile Version - Compact (icon + number only) */}
      <div className="flex md:hidden items-center gap-1 px-2 py-1.5 rounded-full bg-green-500/20 border border-green-500/30">
        <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
        <span className="text-xs font-medium text-green-400">{onlineCount}</span>
      </div>
    </>
  );
};