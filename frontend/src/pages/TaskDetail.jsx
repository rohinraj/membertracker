import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTask, useTaskProgress, useDeleteTask } from '../hooks/useTasks';
import useAuthStore from '../stores/useAuthStore';
import TaskProgressUpdate from '../components/TaskProgressUpdate';
import '../styles/TaskDetail.css';

function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState(null);

  const isAdmin = user?.role === 'Admin';
  const isAdminOrOrgLead = user?.role === 'Admin' || user?.role === 'OrgLead';

  // Fetch task details
  const { data: taskData, isLoading: isLoadingTask, error: taskError } = useTask(id);

  // Fetch task progress
  const { data: progressData, isLoading: isLoadingProgress } = useTaskProgress(id, {
    status: statusFilter || undefined,
  });

  const deleteTaskMutation = useDeleteTask();

  const task = taskData;
  const progress = progressData?.progress || [];

  const handleDeleteTask = async () => {
    if (window.confirm(`Are you sure you want to delete task "${task.title}"? This action cannot be undone.`)) {
      try {
        await deleteTaskMutation.mutateAsync(parseInt(id));
        alert('Task deleted successfully');
        navigate('/tasks');
      } catch (error) {
        alert(`Failed to delete task: ${error.response?.data?.message || error.message}`);
      }
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'completed':
        return 'status-badge status-completed';
      case 'in_progress':
        return 'status-badge status-in-progress';
      case 'pending':
      default:
        return 'status-badge status-pending';
    }
  };

  const formatStatus = (status) => {
    if (!status) return 'N/A';
    return status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const calculateProgress = () => {
    if (!progress.length) return { completed: 0, inProgress: 0, pending: 0, total: 0, percentage: 0 };
    
    const completed = progress.filter(p => p.status === 'completed').length;
    const inProgress = progress.filter(p => p.status === 'in_progress').length;
    const pending = progress.filter(p => p.status === 'pending').length;
    const total = progress.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { completed, inProgress, pending, total, percentage };
  };

  const stats = calculateProgress();

  if (taskError) {
    return (
      <div className="error-container">
        <h2>Error Loading Task</h2>
        <p>{taskError.response?.data?.message || taskError.message}</p>
        <button onClick={() => navigate('/tasks')} className="btn btn-secondary">
          Back to Tasks
        </button>
      </div>
    );
  }

  if (isLoadingTask) {
    return <div className="loading">Loading task details...</div>;
  }

  return (
    <div className="task-detail-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>{task?.title}</h1>
          <p className="task-subtitle">
            Created by {task?.creator_name} on {task?.created_at ? new Date(task.created_at).toLocaleDateString() : 'N/A'}
          </p>
        </div>
        <div className="header-actions">
          {isAdminOrOrgLead && (
            <>
              <button onClick={() => navigate(`/tasks/${id}/edit`)} className="btn btn-secondary">
                Edit Task
              </button>
              {isAdmin && (
                <button onClick={handleDeleteTask} className="btn btn-danger">
                  Delete Task
                </button>
              )}
            </>
          )}
          <button onClick={() => navigate('/tasks')} className="btn btn-secondary">
            Back to List
          </button>
        </div>
      </div>

      {/* Task Information Card */}
      <div className="card">
        <h2 className="card-title">Task Information</h2>
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Title:</span>
            <span className="info-value">{task?.title}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Scope:</span>
            <span className="info-value">
              <span className={`scope-badge scope-${task?.scope}`}>
                {task?.scope === 'everyone' ? 'Everyone' : 'Specific Teams'}
              </span>
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Status:</span>
            <span className="info-value">
              <span className={getStatusBadgeClass(task?.status)}>
                {formatStatus(task?.status)}
              </span>
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Due Date:</span>
            <span className="info-value">
              {task?.due_date ? new Date(task.due_date).toLocaleString() : 'No deadline'}
            </span>
          </div>
        </div>

        {task?.description && (
          <div className="task-description">
            <strong>Description:</strong>
            <p>{task.description}</p>
          </div>
        )}

        {task?.scope === 'specific_teams' && task?.assigned_teams && task.assigned_teams.length > 0 && (
          <div className="assigned-teams">
            <strong>Assigned Teams:</strong>
            <div className="team-chips">
              {task.assigned_teams.map((team) => (
                <span key={team.team_id} className="team-chip">
                  {team.team_name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Progress Summary Card */}
      <div className="card">
        <h2 className="card-title">Progress Summary</h2>
        <div className="progress-summary">
          <div className="progress-stat">
            <div className="progress-stat-value">{stats.completed}</div>
            <div className="progress-stat-label">Completed</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-value">{stats.inProgress}</div>
            <div className="progress-stat-label">In Progress</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-value">{stats.pending}</div>
            <div className="progress-stat-label">Pending</div>
          </div>
          <div className="progress-stat">
            <div className="progress-stat-value">{stats.total}</div>
            <div className="progress-stat-label">Total Members</div>
          </div>
        </div>
        <div className="overall-progress">
          <div className="progress-bar-large-container">
            <div className="progress-bar-large-fill" style={{ width: `${stats.percentage}%` }}>
              <span className="progress-percentage">{stats.percentage}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Member Progress Card */}
      <div className="card">
        <div className="card-header-with-action">
          <h2 className="card-title">Member Progress ({progress.length})</h2>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select-small"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {isLoadingProgress ? (
          <div className="loading">Loading progress...</div>
        ) : progress.length === 0 ? (
          <div className="no-data">
            <p>No member progress records found.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member Name</th>
                  <th>Employee ID</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th>Updated By</th>
                  <th>Updated At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {progress.map((item) => (
                  <tr key={item.member_id}>
                    <td>
                      <button
                        onClick={() => navigate(`/members/${item.member_id}`)}
                        className="link-button"
                      >
                        {item.member_name}
                      </button>
                    </td>
                    <td>{item.org_emp_id}</td>
                    <td>
                      <span className={getStatusBadgeClass(item.status)}>
                        {formatStatus(item.status)}
                      </span>
                    </td>
                    <td>
                      <div className="notes-cell">
                        {item.notes || '-'}
                      </div>
                    </td>
                    <td>{item.updater_name || '-'}</td>
                    <td>
                      {item.updated_at ? new Date(item.updated_at).toLocaleString() : '-'}
                    </td>
                    <td>
                      <button
                        onClick={() => setSelectedMemberId(item.member_id)}
                        className="btn-icon"
                        title="Update Progress"
                      >
                        ✏️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Task Progress Update Modal */}
      {selectedMemberId && (
        <TaskProgressUpdate
          taskId={parseInt(id)}
          memberId={selectedMemberId}
          currentProgress={progress.find(p => p.member_id === selectedMemberId)}
          onClose={() => setSelectedMemberId(null)}
        />
      )}
    </div>
  );
}

export default TaskDetail;
