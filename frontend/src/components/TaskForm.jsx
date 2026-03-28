import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useCreateTask, useUpdateTask, useTask } from '../hooks/useTasks';
import { useTeams } from '../hooks/useTeams';
import '../styles/TaskForm.css';

function TaskForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;

  const [selectedTeams, setSelectedTeams] = useState([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    defaultValues: {
      scope: 'everyone',
      status: 'pending',
    },
  });

  const scope = watch('scope');

  // Fetch task data for editing
  const { data: taskData } = useTask(id);
  
  // Fetch teams for team selection
  const { data: teamsData, isLoading: isLoadingTeams } = useTeams({ limit: 1000 });

  const createTaskMutation = useCreateTask();
  const updateTaskMutation = useUpdateTask();

  // Load task data for editing
  useEffect(() => {
    if (isEditMode && taskData) {
      const task = taskData;
      setValue('title', task.title);
      setValue('description', task.description || '');
      setValue('scope', task.scope);
      setValue('status', task.status);
      setValue('dueDate', task.due_date ? task.due_date.split('T')[0] : '');
      
      // Set selected teams if scope is specific_teams
      if (task.scope === 'specific_teams' && task.assigned_teams) {
        setSelectedTeams(task.assigned_teams.map(t => t.team_id));
      }
    }
  }, [taskData, setValue, isEditMode]);

  const handleTeamSelection = (teamId) => {
    const id = parseInt(teamId);
    setSelectedTeams((prev) =>
      prev.includes(id)
        ? prev.filter((t) => t !== id)
        : [...prev, id]
    );
  };

  const onSubmit = async (data) => {
    try {
      const payload = {
        title: data.title,
        description: data.description,
        scope: data.scope,
        status: data.status,
        dueDate: data.dueDate || undefined,
      };

      // Add teamIds if scope is specific_teams
      if (data.scope === 'specific_teams') {
        if (selectedTeams.length === 0) {
          alert('Please select at least one team for specific teams scope');
          return;
        }
        payload.teamIds = selectedTeams;
      }

      if (isEditMode) {
        await updateTaskMutation.mutateAsync({ taskId: parseInt(id), taskData: payload });
        alert('Task updated successfully');
      } else {
        await createTaskMutation.mutateAsync(payload);
        alert('Task created successfully');
      }
      navigate('/tasks');
    } catch (error) {
      console.error('Form submission error:', error);
      alert(`Failed to ${isEditMode ? 'update' : 'create'} task: ${error.response?.data?.message || error.message}`);
    }
  };

  const teams = teamsData?.teams || [];

  return (
    <div className="task-form-container">
      <div className="form-header">
        <h1>{isEditMode ? 'Edit Task' : 'Create New Task'}</h1>
        <button onClick={() => navigate('/tasks')} className="btn btn-secondary">
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="task-form">
        <div className="form-section">
          {/* Title */}
          <div className="form-group">
            <label className="form-label">
              Title <span className="required">*</span>
            </label>
            <input
              type="text"
              className={`form-input ${errors.title ? 'input-error' : ''}`}
              {...register('title', {
                required: 'Title is required',
                maxLength: {
                  value: 200,
                  message: 'Title must not exceed 200 characters',
                },
              })}
              placeholder="Complete monthly reports"
            />
            {errors.title && (
              <span className="form-error">{errors.title.message}</span>
            )}
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className={`form-textarea ${errors.description ? 'input-error' : ''}`}
              {...register('description', {
                maxLength: {
                  value: 2000,
                  message: 'Description must not exceed 2000 characters',
                },
              })}
              placeholder="Task details and instructions..."
              rows={4}
            />
            {errors.description && (
              <span className="form-error">{errors.description.message}</span>
            )}
          </div>

          {/* Scope */}
          <div className="form-group">
            <label className="form-label">
              Scope <span className="required">*</span>
            </label>
            <select
              className={`form-select ${errors.scope ? 'input-error' : ''}`}
              {...register('scope', {
                required: 'Scope is required',
              })}
            >
              <option value="everyone">Everyone (All Members)</option>
              <option value="specific_teams">Specific Teams</option>
            </select>
            {errors.scope && (
              <span className="form-error">{errors.scope.message}</span>
            )}
            <span className="form-help">
              {scope === 'everyone' 
                ? 'Task will be assigned to all members' 
                : 'Task will be assigned to members of selected teams'}
            </span>
          </div>

          {/* Team Selection (conditionally shown) */}
          {scope === 'specific_teams' && (
            <div className="form-group">
              <label className="form-label">
                Select Teams <span className="required">*</span>
              </label>
              {isLoadingTeams ? (
                <p className="loading-text">Loading teams...</p>
              ) : teams.length === 0 ? (
                <div className="no-teams-message">
                  <p>No teams available. Please create teams first.</p>
                </div>
              ) : (
                <div className="team-selection-list">
                  {teams.map((team) => (
                    <div key={team.id} className="team-selection-item">
                      <input
                        type="checkbox"
                        id={`team-${team.id}`}
                        checked={selectedTeams.includes(team.id)}
                        onChange={() => handleTeamSelection(team.id)}
                      />
                      <label htmlFor={`team-${team.id}`}>
                        {team.name} ({team.member_count} members)
                      </label>
                    </div>
                  ))}
                </div>
              )}
              {selectedTeams.length > 0 && (
                <span className="form-help">
                  {selectedTeams.length} team(s) selected
                </span>
              )}
            </div>
          )}

          {/* Status */}
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              {...register('status')}
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {/* Due Date */}
          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input
              type="date"
              className="form-input"
              {...register('dueDate')}
            />
            <span className="form-help">Optional deadline for task completion</span>
          </div>
        </div>

        {/* Submit Button */}
        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={
              createTaskMutation.isPending ||
              updateTaskMutation.isPending ||
              (scope === 'specific_teams' && teams.length === 0)
            }
          >
            {createTaskMutation.isPending || updateTaskMutation.isPending
              ? 'Saving...'
              : isEditMode
              ? 'Update Task'
              : 'Create Task'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/tasks')}
            className="btn btn-secondary"
          >
            Cancel
          </button>
        </div>
      </form>

      {isEditMode && taskData && (
        <div className="task-info-card">
          <h3>Task Information</h3>
          <p><strong>Created:</strong> {new Date(taskData.created_at).toLocaleString()}</p>
          <p><strong>Created By:</strong> {taskData.creator_name}</p>
          {taskData.total_members && (
            <p><strong>Total Members:</strong> {taskData.total_members}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default TaskForm;
