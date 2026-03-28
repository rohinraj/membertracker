/**
 * Main App Component
 * Sets up React Router with protected and role-based routes
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import useAuthStore from './stores/useAuthStore';

// Components
import Navigation from './components/Navigation';
import ProtectedRoute from './components/ProtectedRoute';
import RoleBasedRoute from './components/RoleBasedRoute';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Forbidden from './pages/Forbidden';
import NotFound from './pages/NotFound';

import './App.css';

// Create QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Layout component with navigation
const Layout = ({ children }) => {
  return (
    <>
      <Navigation />
      <main className="main-content">{children}</main>
    </>
  );
};

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route
            path="/login"
            element={
              isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
            }
          />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Placeholder routes for future implementation */}
          <Route
            path="/members"
            element={
              <ProtectedRoute>
                <Layout>
                  <div style={{ padding: '24px' }}>
                    <h1>Members Page</h1>
                    <p>Coming soon in Phase 8...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/teams"
            element={
              <ProtectedRoute>
                <Layout>
                  <div style={{ padding: '24px' }}>
                    <h1>Teams Page</h1>
                    <p>Coming soon in Phase 9...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/tasks"
            element={
              <ProtectedRoute>
                <Layout>
                  <div style={{ padding: '24px' }}>
                    <h1>Tasks Page</h1>
                    <p>Coming soon in Phase 10...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Admin-only route */}
          <Route
            path="/users"
            element={
              <RoleBasedRoute allowedRoles={['Admin']}>
                <Layout>
                  <div style={{ padding: '24px' }}>
                    <h1>User Management</h1>
                    <p>Coming soon...</p>
                  </div>
                </Layout>
              </RoleBasedRoute>
            }
          />

          {/* Error Routes */}
          <Route path="/forbidden" element={<Forbidden />} />
          <Route path="/404" element={<NotFound />} />

          {/* Default Routes */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
