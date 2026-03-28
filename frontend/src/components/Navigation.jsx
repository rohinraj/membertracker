/**
 * Navigation Component
 * Main navigation bar with role-based menu items
 */
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/useAuthStore';
import authService from '../services/authService';
import './Navigation.css';

const Navigation = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = async () => {
    await authService.logout();
    logout();
    navigate('/login');
  };

  const isAdmin = user?.role === 'Admin';
  const isAdminOrOrgLead = ['Admin', 'OrgLead'].includes(user?.role);

  return (
    <nav className="navigation">
      <div className="nav-container">
        <Link to="/dashboard" className="nav-brand">
          Member Tracker
        </Link>

        <div className="nav-menu">
          <Link to="/dashboard" className="nav-link">
            Dashboard
          </Link>
          
          <Link to="/members" className="nav-link">
            Members
          </Link>
          
          <Link to="/teams" className="nav-link">
            Teams
          </Link>
          
          <Link to="/tasks" className="nav-link">
            Tasks
          </Link>

          {isAdmin && (
            <Link to="/users" className="nav-link">
              Users
            </Link>
          )}
        </div>

        <div className="nav-user">
          <span className="nav-username">{user?.full_name || user?.email}</span>
          <span className="nav-role">{user?.role}</span>
          <button onClick={handleLogout} className="nav-logout">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
