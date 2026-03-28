/**
 * MemberDetail Page
 * Display detailed information about a member
 */
import { useNavigate, useParams } from 'react-router-dom';
import { useMember, useDeleteMember, useMemberTeams } from '../hooks/useMembers';
import { useMemberTasks } from '../hooks/useTasks';
import useAuthStore from '../stores/useAuthStore';
import './MemberDetail.css';

const MemberDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const user = useAuthStore((state) => state.user);
  const isAdminOrOrgLead = ['Admin', 'OrgLead'].includes(user?.role);

  const { data, isLoading, error } = useMember(id);
  const { data: teamsData, isLoading: isLoadingTeams } = useMemberTeams(id);
  const { data: tasksData, isLoading: isLoadingTasks } = useMemberTasks(id);
  const deleteMemberMutation = useDeleteMember();

  const handleDelete = async () => {
    if (
      window.confirm(
        `Are you sure you want to delete ${member.full_name}? This action cannot be undone.`
      )
    ) {
      try {
        await deleteMemberMutation.mutateAsync(id);
        alert('Member deleted successfully');
        navigate('/members');
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete member');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-error">
          Error loading member: {error.message}
        </div>
        <button onClick={() => navigate('/members')} className="btn btn-secondary">
          Back to Members
        </button>
      </div>
    );
  }

  const member = data?.member;

  if (!member) {
    return (
      <div className="container">
        <div className="alert alert-error">Member not found</div>
        <button onClick={() => navigate('/members')} className="btn btn-secondary">
          Back to Members
        </button>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="detail-header">
        <div>
          <button
            onClick={() => navigate('/members')}
            className="back-button"
          >
            ← Back to Members
          </button>
          <h1>{member.full_name}</h1>
          <p className="member-id">Employee ID: {member.org_emp_id}</p>
        </div>
        {isAdminOrOrgLead && (
          <div className="header-actions">
            <button
              onClick={() => navigate(`/members/${id}/edit`)}
              className="btn btn-primary"
            >
              Edit Member
            </button>
            <button
              onClick={handleDelete}
              className="btn btn-danger"
              disabled={deleteMemberMutation.isLoading}
            >
              Delete Member
            </button>
          </div>
        )}
      </div>

      <div className="detail-grid">
        {/* Member Information Card */}
        <div className="card">
          <h2 className="card-title">Member Information</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>Full Name</label>
              <p>{member.full_name}</p>
            </div>
            <div className="info-item">
              <label>Email</label>
              <p>{member.email}</p>
            </div>
            <div className="info-item">
              <label>Employee ID</label>
              <p>{member.org_emp_id}</p>
            </div>
            <div className="info-item">
              <label>Phone</label>
              <p>{member.phone || 'Not provided'}</p>
            </div>
            <div className="info-item">
              <label>Created At</label>
              <p>{new Date(member.created_at).toLocaleDateString()}</p>
            </div>
            <div className="info-item">
              <label>Last Updated</label>
              <p>{new Date(member.updated_at).toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        {/* ID Card Card */}
        <div className="card">
          <h2 className="card-title">ID Card</h2>
          {member.id_card_signed_url ? (
            <div className="id-card-container">
              <img
                src={member.id_card_signed_url}
                alt={`${member.full_name}'s ID Card`}
                className="id-card-image"
              />
              {member.id_card_info && (
                <div className="id-card-info">
                  <h3>ID Card Information</h3>
                  <pre>{JSON.stringify(member.id_card_info, null, 2)}</pre>
                </div>
              )}
            </div>
          ) : (
            <div className="no-id-card">
              <p>No ID card uploaded</p>
              {isAdminOrOrgLead && (
                <button
                  onClick={() => navigate(`/members/${id}/edit`)}
                  className="btn btn-secondary"
                >
                  Upload ID Card
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Teams Section */}
      <div className="card" style={{ marginTop: '24px' }}>
        <h2 className="card-title">Team Membership</h2>
        {isLoadingTeams ? (
          <div className="loading">Loading teams...</div>
        ) : teamsData?.teams && teamsData.teams.length > 0 ? (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Team Name</th>
                  <th>Joined Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {teamsData.teams.map((team) => (
                  <tr key={team.id}>
                    <td>
                      <button
                        onClick={() => navigate(`/teams/${team.id}`)}
                        className="link-button"
                      >
                        {team.name}
                      </button>
                    </td>
                    <td>
                      {team.joined_at
                        ? new Date(team.joined_at).toLocaleDateString()
                        : 'N/A'}
                    </td>
                    <td>
                      <button
                        onClick={() => navigate(`/teams/${team.id}`)}
                        className="btn-icon"
                        title="View Team"
                      >
                        👁️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="no-data">
            <p>This member is not assigned to any teams yet.</p>
          </div>
        )}
      </div>

      {/* Tasks Section */}
      <div className="card" style={{ marginTop: '24px' }}>
        <h2 className="card-title">Assigned Tasks</h2>
        {isLoadingTasks ? (
          <div className="loading">Loading tasks...</div>
        ) : tasksData?.tasks && tasksData.tasks.length > 0 ? (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task Title</th>
                  <th>Scope</th>
                  <th>Task Status</th>
                  <th>Progress Status</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasksData.tasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <button
                        onClick={() => navigate(`/tasks/${task.id}`)}
                        className="link-button"
                      >
                        {task.title}
                      </button>
                    </td>
                    <td>
                      <span
                        className={`scope-badge scope-${task.scope}`}
                      >
                        {task.scope === 'everyone' ? 'Everyone' : 'Specific Teams'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status-badge status-${task.task_status.replace(
                          '_',
                          '-'
                        )}`}
                      >
                        {task.task_status
                          .replace('_', ' ')
                          .replace(/\b\w/g, (l) => l.toUpperCase())}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status-badge status-${task.progress_status.replace(
                          '_',
                          '-'
                        )}`}
                      >
                        {task.progress_status
                          .replace('_', ' ')
                          .replace(/\b\w/g, (l) => l.toUpperCase())}
                      </span>
                    </td>
                    <td>
                      {task.due_date
                        ? new Date(task.due_date).toLocaleDateString()
                        : 'No deadline'}
                    </td>
                    <td>
                      <button
                        onClick={() => navigate(`/tasks/${task.id}`)}
                        className="btn-icon"
                        title="View Task"
                      >
                        👁️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="no-data">
            <p>This member has no assigned tasks yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MemberDetail;
