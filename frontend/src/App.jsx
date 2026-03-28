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
import MemberForm from './components/MemberForm';
import TeamForm from './components/TeamForm';
import TaskForm from './components/TaskForm';
import UserForm from './components/UserForm';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MemberList from './pages/MemberList';
import MemberDetail from './pages/MemberDetail';
import TeamList from './pages/TeamList';
import TeamDetail from './pages/TeamDetail';
import TaskList from './pages/TaskList';
import TaskDetail from './pages/TaskDetail';
import UserList from './pages/UserList';
import UserDetail from './pages/UserDetail';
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

          {/* Member Routes */}
          <Route
            path="/members"
            element={
              <ProtectedRoute>
                <Layout>
                  <MemberList />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/members/new"
            element={
              <RoleBasedRoute allowedRoles={['Admin', 'OrgLead']}>
                <Layout>
                  <MemberForm />
                </Layout>
              </RoleBasedRoute>
            }
          />

          <Route
            path="/members/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <MemberDetail />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/members/:id/edit"
            element={
              <RoleBasedRoute allowedRoles={['Admin', 'OrgLead']}>
                <Layout>
                  <MemberForm />
                </Layout>
              </RoleBasedRoute>
            }
          />

          {/* Team Routes */}
          <Route
            path="/teams"
            element={
              <ProtectedRoute>
                <Layout>
                  <TeamList />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/teams/new"
            element={
              <RoleBasedRoute allowedRoles={['Admin', 'OrgLead']}>
                <Layout>
                  <TeamForm />
                </Layout>
              </RoleBasedRoute>
            }
          />

          <Route
            path="/teams/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <TeamDetail />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/teams/:id/edit"
            element={
              <RoleBasedRoute allowedRoles={['Admin', 'OrgLead']}>
                <Layout>
                  <TeamForm />
                </Layout>
              </RoleBasedRoute>
            }
          />

          {/* Task Routes */}
          <Route
            path="/tasks"
            element={
              <ProtectedRoute>
                <Layout>
                  <TaskList />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/tasks/new"
            element={
              <RoleBasedRoute allowedRoles={['Admin', 'OrgLead']}>
                <Layout>
                  <TaskForm />
                </Layout>
              </RoleBasedRoute>
            }
          />

          <Route
            path="/tasks/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <TaskDetail />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/tasks/:id/edit"
            element={
              <RoleBasedRoute allowedRoles={['Admin', 'OrgLead']}>
                <Layout>
                  <TaskForm />
                </Layout>
              </RoleBasedRoute>
            }
          />

          {/* Admin-only route */}
          <Route
            path="/users"
            element={
              <RoleBasedRoute allowedRoles={['Admin']}>
                <Layout>
                  <UserList />
                </Layout>
              </RoleBasedRoute>
            }
          />

          <Route
            path="/users/new"
            element={
              <RoleBasedRoute allowedRoles={['Admin']}>
                <Layout>
                  <UserForm />
                </Layout>
              </RoleBasedRoute>
            }
          />

          <Route
            path="/users/:id"
            element={
              <RoleBasedRoute allowedRoles={['Admin']}>
                <Layout>
                  <UserDetail />
                </Layout>
              </RoleBasedRoute>
            }
          />

          <Route
            path="/users/:id/edit"
            element={
              <RoleBasedRoute allowedRoles={['Admin']}>
                <Layout>
                  <UserForm />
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
