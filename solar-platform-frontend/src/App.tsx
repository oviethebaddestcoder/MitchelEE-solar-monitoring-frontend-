import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './stores/authStore';

// Pages
import DashboardSelection from './pages/DashboardSelection';
import Login from './pages/auth/Login';
import AdminDashboard from './pages/admin/AdminDashboard';
import EngineerDashboard from './pages/engineer/EngineerDashboard';
import PublicDashboard from './pages/PublicDashboard';
import CompleteRegistration from './pages/CompleteRegistration';

// Protected Route Component
function ProtectedRoute({ 
  children, 
  requiredRole 
}: { 
  children: React.ReactNode; 
  requiredRole?: string 
}) {
  const { isAuthenticated, user, token } = useAuthStore();

  console.log('🔒 ProtectedRoute check:', { 
    isAuthenticated, 
    hasUser: !!user,
    hasToken: !!token,
    userRole: user?.role,
    requiredRole 
  });

  // Check BOTH isAuthenticated flag AND token presence
  // This is important because zustand might still be rehydrating
  if (!isAuthenticated || !token) {
    console.log('❌ Not authenticated, redirecting to login');
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    console.log('❌ Wrong role, redirecting to login');
    return <Navigate to="/login" replace />;
  }

  console.log('✅ Access granted');
  return <>{children}</>;
}

function App() {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    // Wait for zustand persist to rehydrate from localStorage
    // This ensures we don't check auth before the store has loaded
    console.log('⏳ Waiting for zustand to rehydrate...');
    
    const timer = setTimeout(() => {
      setIsHydrated(true);
      console.log('✅ Zustand rehydration complete');
      
      // Log current auth state after hydration
      const state = useAuthStore.getState();
      console.log('📊 Auth state after hydration:', {
        isAuthenticated: state.isAuthenticated,
        hasUser: !!state.user,
        hasToken: !!state.token,
        userEmail: state.user?.email
      });
    }, 100); // Small delay to ensure persist middleware has run

    return () => clearTimeout(timer);
  }, []);

  // Show loading screen while waiting for rehydration
  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardSelection />} />
          <Route path="/login" element={<Login />} />
          
      <Route path="/complete-registration" element={<CompleteRegistration />} />
      
          <Route path="/dashboard" element={<PublicDashboard />} />
          
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/engineer"
            element={
              <ProtectedRoute requiredRole="engineer">
                <EngineerDashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </>
  );
}

export default App;