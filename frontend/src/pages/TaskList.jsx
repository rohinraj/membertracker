import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTasks, useDeleteTask } from '../hooks/useTasks';
import useAuthStore from '../stores/useAuthStore';
import '../styles/TaskList.css';

function TaskList() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  const isAdmin = user?.role === 'Admin';
  const isAdminOrOrgLead = user?.role === 'Admin' || user?.role === 'OrgLead';

  // Fetch tasks with filters
  const { data, isLoading, error } = useTasks({
    search,
    scope: scopeFilter || undefined,
    status: statusFilter || undefined,
    page: currentPage,
    limit,
  });

  const deleteTaskMutation = useDeleteTask();

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  };

  const handleScopeFilter = (e) => {
    setScopeFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilter = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleDeleteTask = async (taskId, taskTitle) => {
    if (window.confirm(`Are you sure you want to delete task "${taskTitle}"? This will delete all progress records.`)) {
      try {
        await deleteTaskMutation.mutateAsync(taskId);
        alert('Task deleted successfully');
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
    return status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const totalPages = data?.pagination?.totalPages || 1;
  const tasks = data?.tasks || [];

  if (error) {
    return (
      <div className="error-container">
        <h2>Error Loading Tasks</h2>
        <p>{error.response?.data?.message || error.message}</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="task-list-container">
      <div className="page-header">
        <h1>Tasks</h1>
        {isAdminOrOrgLead && (
          <button onClick={() => navigate('/tasks/new')} className="btn btn-primary">
            + Create Task
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={handleSearch}
          className="search-input"
        />
        
        <select
          value={scopeFilter}
          onChange={handleScopeFilter}
          className="filter-select"
        >
          <option value="">All Scopes</option>
          <option value="everyone">Everyone</option>
          <option value="specific_teams">Specific Teams</option>
        </select>

        <select
          value={statusFilter}
          onChange={handleStatusFilter}
          className="filter-select"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Loading State */}
      {isLoading && <div className="loading">Loading tasks...</div>}

      {/* Tasks Table */}
      {!isLoading && (
        <>
          {tasks.length === 0 ? (
            <div className="no-data">
              <p>No tasks found.</p>
              {isAdminOrOrgLead && (
                <button onClick={() => navigate('/tasks/new')} className="btn btn-secondary">
                  Create Your First Task
                </button>
              )}
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Scope</th>
                    <th>Status</th>
                    <th>Due Date</th>
                    <th>Created By</th>
                    <th>Progress</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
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
                        <span className={`scope-badge scope-${task.scope}`}>
                          {task.scope === 'everyone' ? 'Everyone' : 'Teams'}
                        </span>
                      </td>
                      <td>
                        <span className={getStatusBadgeClass(task.status)}>
                          {formatStatus(task.status)}
                        </span>
                      </td>
                      <td>
                        {task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}
                      </td>
                      <td>{task.creator_name || 'Unknown'}</td>
                      <td>
                        <div className="progress-info">
                          <span className="progress-text">
                            {task.completed_count || 0} / {task.total_members || 0}
                          </span>
                          <div className="progress-bar-container">
                            <div 
                              className="progress-bar-fill"
                              style={{ 
                                width: `${task.total_members ? (task.completed_count / task.total_members) * 100 : 0}%` 
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            onClick={() => navigate(`/tasks/${task.id}`)}
                            className="btn-icon"
                            title="View Details"
                          >
                            👁️
                          </button>
                          {isAdminOrOrgLead && (
                            <>
                              <button
                                onClick={() => navigate(`/tasks/${task.id}/edit`)}
                                className="btn-icon"
                                title="Edit Task"
                              >
                                ✏️
                              </button>
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeleteTask(task.id, task.title)}
                                  className="btn-icon btn-icon-danger"
                                  title="Delete Task"
                                  disabled={deleteTaskMutation.isPending}
                                >
                                  🗑️
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="btn btn-secondary"
              >
                Previous
              </button>
              <span className="page-info">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="btn btn-secondary"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default TaskList;
