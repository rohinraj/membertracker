/**
 * Dashboard Page
 * Main landing page after login
 */
import useAuthStore from '../stores/useAuthStore';
import './Dashboard.css';

const Dashboard = () => {
  const user = useAuthStore((state) => state.user);

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Welcome, {user?.full_name || user?.email}!</h1>
        <p className="user-role">Role: {user?.role}</p>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h3>Total Members</h3>
          <p className="card-value">--</p>
          <p className="card-label">Tracked members</p>
        </div>

        <div className="dashboard-card">
          <h3>Total Tasks</h3>
          <p className="card-value">--</p>
          <p className="card-label">Active tasks</p>
        </div>

        <div className="dashboard-card">
          <h3>Pending Tasks</h3>
          <p className="card-value">--</p>
          <p className="card-label">Need attention</p>
        </div>

        <div className="dashboard-card">
          <h3>Teams</h3>
          <p className="card-value">--</p>
          <p className="card-label">Active teams</p>
        </div>
      </div>

      <div className="quick-actions">
        <h2>Quick Actions</h2>
        <div className="action-buttons">
          {(user?.role === 'Admin' || user?.role === 'OrgLead') && (
            <>
              <button className="action-button">Create Member</button>
              <button className="action-button">Create Task</button>
              <button className="action-button">Create Team</button>
            </>
          )}
          <button className="action-button">View Members</button>
          <button className="action-button">View Tasks</button>
          <button className="action-button">View Teams</button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
