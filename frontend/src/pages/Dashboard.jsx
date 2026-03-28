/**
 * Dashboard Page
 * Main landing page after login
 */
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/useAuthStore';
import { useMemberStatistics } from '../hooks/useMembers';
import { useTeamStatistics } from '../hooks/useTeams';
import { useTaskStatistics } from '../hooks/useTasks';
import './Dashboard.css';

const Dashboard = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const { data: memberStats } = useMemberStatistics();
  const { data: teamStats } = useTeamStatistics();
  const { data: taskStats } = useTaskStatistics();

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Welcome, {user?.full_name || user?.email}!</h1>
        <p className="user-role">Role: {user?.role}</p>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h3>Total Members</h3>
          <p className="card-value">{memberStats?.total_members || '--'}</p>
          <p className="card-label">Tracked members</p>
        </div>

        <div className="dashboard-card">
          <h3>Total Tasks</h3>
          <p className="card-value">{taskStats?.total_tasks || '--'}</p>
          <p className="card-label">All tasks</p>
        </div>

        <div className="dashboard-card">
          <h3>Pending Tasks</h3>
          <p className="card-value">{taskStats?.pending_tasks || '--'}</p>
          <p className="card-label">Need attention</p>
        </div>

        <div className="dashboard-card">
          <h3>Teams</h3>
          <p className="card-value">{teamStats?.total_teams || '--'}</p>
          <p className="card-label">Active teams</p>
        </div>
      </div>

      <div className="quick-actions">
        <h2>Quick Actions</h2>
        <div className="action-buttons">
          {(user?.role === 'Admin' || user?.role === 'OrgLead') && (
            <>
              <button 
                className="action-button"
                onClick={() => navigate('/members/new')}
              >
                Create Member
              </button>
              <button 
                className="action-button"
                onClick={() => navigate('/teams/new')}
              >
                Create Team
              </button>
              <button 
                className="action-button"
                onClick={() => navigate('/tasks/new')}
              >
                Create Task
              </button>
            </>
          )}
          <button 
            className="action-button"
            onClick={() => navigate('/members')}
          >
            View Members
          </button>
          <button 
            className="action-button"
            onClick={() => navigate('/teams')}
          >
            View Teams
          </button>
          <button 
            className="action-button"
            onClick={() => navigate('/tasks')}
          >
            View Tasks
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
