import "./App.css";
import { AntiCopy } from './components/AntiCopy';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ProfileSelector } from "./components/ProfileSelector";
import { ChristmasBanner } from "./components/ChristmasBanner";
import { SubscriptionPopup } from "./components/SubscriptionPopup";
import { Home } from "./pages/Home";
import { Movies } from "./pages/Movies";
import { Series } from "./pages/Series";
import { MovieDetail } from "./pages/MovieDetail";
import { SeriesDetail } from "./pages/SeriesDetail";
import { Search } from "./pages/Search";
import { Watchlist } from "./pages/Watchlist";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Profile } from "./pages/Profile";
import { Subscriptions } from "./pages/Subscriptions";
import { WatchTogether } from "./pages/WatchTogether";
import { Referral } from "./pages/Referral";
import { Toaster } from "./components/ui/sonner";
import { TrialBanner } from "./components/TrialBanner";
import GuestTimer from "./components/GuestTimer";
import { TVLive } from "./pages/TVLive";
import { AIRecommendation } from "./pages/AIRecommendation";
import { PaymentSuccess } from "./pages/PaymentSuccess";
import { PaymentCancel } from "./pages/PaymentCancel";

// Admin Pages
import { AdminLogin } from "./pages/admin/AdminLogin";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminMovies } from "./pages/admin/AdminMovies";
import { AdminSeries } from "./pages/admin/AdminSeries";
import { AdminUsers } from "./pages/admin/AdminUsers";
import { AdminSubscriptions as AdminSubscriptionsPage } from "./pages/admin/AdminSubscriptions";
import { AdminSettings } from "./pages/admin/AdminSettings";

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Allow access for both authenticated and unauthenticated users
  // Guest timer will handle the time limit for non-authenticated users
  return children;
};

// Main App Content
const AppContent = () => {
  const { 
    isAuthenticated, 
    user, 
    showProfileSelector, 
    setShowProfileSelector,
    selectProfile,
    createProfile,
    deleteProfile
  } = useAuth();

  if (isAuthenticated && showProfileSelector && user?.profiles?.length > 0) {
    return (
      <ProfileSelector
        profiles={user.profiles}
        onSelectProfile={selectProfile}
        onCreateProfile={createProfile}
        onDeleteProfile={deleteProfile}
      />
    );
  }

  return (
    <div className="App min-h-screen bg-[#050505] flex flex-col">
      {/* Guest Timer - Global */}
      <GuestTimer />
      
      {/* Fixed Header Container */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <ChristmasBanner />
        <Navbar />
      </div>
      
      {/* Main Content with proper padding */}
      <main className="flex-1">
        <TrialBanner />
        <Routes>
        <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="/movies" element={<ProtectedRoute><Movies /></ProtectedRoute>} />
        <Route path="/series" element={<ProtectedRoute><Series /></ProtectedRoute>} />
        <Route path="/movie/:id" element={<ProtectedRoute><MovieDetail /></ProtectedRoute>} />
        <Route path="/series/:id" element={<ProtectedRoute><SeriesDetail /></ProtectedRoute>} />
        <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
        <Route path="/watchlist" element={<ProtectedRoute><Watchlist /></ProtectedRoute>} />
        <Route path="/subscriptions" element={<ProtectedRoute><Subscriptions /></ProtectedRoute>} />
        <Route path="/watch-together" element={<ProtectedRoute><WatchTogether /></ProtectedRoute>} />
        <Route path="/watch-together/:sessionCode" element={<ProtectedRoute><WatchTogether /></ProtectedRoute>} />
        <Route path="/tv-live" element={<ProtectedRoute><TVLive /></ProtectedRoute>} />
        <Route path="/ai-recommendation" element={<ProtectedRoute><AIRecommendation /></ProtectedRoute>} />
        <Route path="/referral" element={<ProtectedRoute><Referral /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/payment-success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
        <Route path="/payment-cancel" element={<ProtectedRoute><PaymentCancel /></ProtectedRoute>} />
      </Routes>
      </main>
      <Footer />
      <SubscriptionPopup />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
       <AntiCopy />
        <Routes>
          {/* Admin Routes */}
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/*" element={<AdminLayout />}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="movies" element={<AdminMovies />} />
            <Route path="series" element={<AdminSeries />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
          
          {/* Main App Routes */}
          <Route path="/*" element={<AppContent />} />
        </Routes>
        <Toaster position="top-right" richColors />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
