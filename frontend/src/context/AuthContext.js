import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL ? `${process.env.REACT_APP_BACKEND_URL}/api` : "http://localhost:8001/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [activeProfile, setActiveProfile] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('flixvibe_token'));
  const [loading, setLoading] = useState(true);
  const [showProfileSelector, setShowProfileSelector] = useState(false);
  const [trialStartTime] = useState(() => {
    const stored = localStorage.getItem('flixvibe_trial_start');
    if (stored) return parseInt(stored);
    const now = Date.now();
    localStorage.setItem('flixvibe_trial_start', now.toString());
    return now;
  });

  useEffect(() => {
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(response.data);
      setActiveProfile(response.data.active_profile);
      
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await axios.post(`${API_URL}/auth/login`, { email, password });
    const { access_token, user: userData } = response.data;
    localStorage.setItem('flixvibe_token', access_token);
    setToken(access_token);
    setUser(userData);
    setActiveProfile(userData.active_profile);
    return userData;
  };

  const register = async (email, password, username, referralCode = null) => {
    const response = await axios.post(`${API_URL}/auth/register`, { 
      email, 
      password, 
      username,
      referral_code: referralCode
    });
    const { access_token, user: userData } = response.data;
    localStorage.setItem('flixvibe_token', access_token);
    setToken(access_token);
    setUser(userData);
    setActiveProfile(userData.active_profile);
    return userData;
  };

  const logout = () => {
    // Ping offline status
    if (token) {
      axios.post(`${API_URL}/online/leave`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
    localStorage.removeItem('flixvibe_token');
    localStorage.removeItem('guestSessionStart'); // Clear guest timer on logout
    setToken(null);
    setUser(null);
    setActiveProfile(null);
  };

  const selectProfile = async (profile) => {
    try {
      const response = await axios.post(`${API_URL}/profiles/${profile.id}/select`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      localStorage.setItem('flixvibe_token', response.data.access_token);
      setToken(response.data.access_token);
      setActiveProfile(response.data.profile);
      setShowProfileSelector(false);
    } catch (error) {
      console.error('Failed to select profile:', error);
    }
  };

  const createProfile = async (profileData) => {
    try {
      const response = await axios.post(`${API_URL}/profiles`, profileData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchUser();
      return response.data;
    } catch (error) {
      console.error('Failed to create profile:', error);
      throw error;
    }
  };

  const deleteProfile = async (profileId) => {
    try {
      await axios.delete(`${API_URL}/profiles/${profileId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchUser();
    } catch (error) {
      console.error('Failed to delete profile:', error);
      throw error;
    }
  };

  // Calculate trial remaining time
  const getTrialRemaining = () => {
    const elapsed = (Date.now() - trialStartTime) / 1000 / 60; // minutes
    return Math.max(0, 10 - elapsed);
  };

  const isTrialExpired = () => {
    return getTrialRemaining() <= 0;
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      login, 
      register, 
      logout, 
      isAuthenticated: !!user,
      activeProfile,
      selectProfile,
      createProfile,
      deleteProfile,
      showProfileSelector,
      setShowProfileSelector,
      getTrialRemaining,
      isTrialExpired,
      refreshUser: fetchUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
