import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL ? `${process.env.REACT_APP_BACKEND_URL}/api` : "http://localhost:8001/api";

const api = axios.create({
  baseURL: API_URL,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  // Skip if Authorization header is already set (for admin requests)
  if (config.headers.Authorization) {
    return config;
  }
  
  const token = localStorage.getItem('flixvibe_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Movies API
export const moviesApi = {
  getAll: (params) => api.get('/movies', { params }),
  getFeatured: () => api.get('/movies/featured'),
  getById: (id) => api.get(`/movies/${id}`),
  getByCategory: (category) => api.get(`/movies/category/${category}`),
  getGenres: () => api.get('/movies/genres'),
  search: (query) => api.get('/movies', { params: { search: query } }),
};

// Series API
export const seriesApi = {
  getAll: (params) => api.get('/series', { params }),
  getFeatured: () => api.get('/series/featured'),
  getById: (id) => api.get(`/series/${id}`),
  getGenres: () => api.get('/series/genres'),
  getSeasonEpisodes: (seriesId, seasonNum) => api.get(`/series/${seriesId}/season/${seasonNum}`),
  search: (query) => api.get('/series', { params: { search: query } }),
};

// Combined content API
export const contentApi = {
  getAll: (params) => api.get('/content', { params }),
  getFeatured: () => api.get('/content/featured'),
  search: (query) => api.get('/content', { params: { search: query } }),
};

// Watchlist API
export const watchlistApi = {
  get: () => api.get('/watchlist'),
  add: (contentId, contentType = 'movie') => api.post('/watchlist', { content_id: contentId, content_type: contentType }),
  remove: (contentId, contentType = 'movie') => api.delete(`/watchlist/${contentId}?content_type=${contentType}`),
  check: (contentId) => api.get(`/watchlist/check/${contentId}`),
};

// Auth API
export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

// Watch Progress API
export const watchProgressApi = {
  save: (data) => api.post('/watch-progress', data),
  get: (contentId, contentType = 'movie') => api.get(`/watch-progress/${contentId}`, { params: { content_type: contentType } }),
  getContinueWatching: () => api.get('/continue-watching'),
};

// Personalized Content API
export const personalizedApi = {
  getTrending: () => api.get('/content/personalized-trending'),
};

// Trending API
export const trendingApi = {
  getGlobal: (limit = 20) => api.get('/trending/global', { params: { limit } }),
  getWeekly: (limit = 20) => api.get('/trending/week', { params: { limit } }),
};

// View Tracking API
export const viewTrackingApi = {
  trackView: (contentId, contentType = 'movie') => api.post('/content/track-view', { content_id: contentId, content_type: contentType }),
};

// Profile API
export const profileApi = {
  updateProfile: (profileId, data) => api.put(`/profiles/${profileId}`, data),
};

export default api;
