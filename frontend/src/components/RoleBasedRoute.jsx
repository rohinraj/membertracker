/**
 * RoleBasedRoute Component
 * Checks if user has required role(s), otherwise shows 403 Forbidden page
 */
import { Navigate } from 'react-router-dom';
import useAuthStore from '../stores/useAuthStore';

const RoleBasedRoute = ({ children, allowedRoles }) => {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // First check authentication
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check if user has required role
  const hasRequiredRole = Array.isArray(allowedRoles)
    ? allowedRoles.includes(user?.role)
    : user?.role === allowedRoles;

  if (!hasRequiredRole) {
    return <Navigate to="/forbidden" replace />;
  }

  return children;
};

export default RoleBasedRoute;
