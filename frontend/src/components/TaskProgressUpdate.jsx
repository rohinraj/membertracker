import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useUpdateMemberProgress } from '../hooks/useTasks';
import '../styles/TaskProgressUpdate.css';

function TaskProgressUpdate({ taskId, memberId, currentProgress, onClose }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm({
    defaultValues: {
      status: currentProgress?.status || 'pending',
      notes: currentProgress?.notes || '',
    },
  });

  const updateProgressMutation = useUpdateMemberProgress();

  // Load current progress data
  useEffect(() => {
    if (currentProgress) {
      setValue('status', currentProgress.status);
      setValue('notes', currentProgress.notes || '');
    }
  }, [currentProgress, setValue]);

  const onSubmit = async (data) => {
    try {
      await updateProgressMutation.mutateAsync({
        taskId,
        memberId,
        progressData: {
          status: data.status,
          notes: data.notes,
        },
      });
      alert('Progress updated successfully');
      onClose();
    } catch (error) {
      console.error('Progress update error:', error);
      alert(`Failed to update progress: ${error.response?.data?.message || error.message}`);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Update Member Progress</h2>
          <button onClick={onClose} className="modal-close-btn">
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="member-info">
            <strong>Member:</strong> {currentProgress?.member_name}
            <br />
            <strong>Employee ID:</strong> {currentProgress?.org_emp_id}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="progress-form">
            {/* Status */}
            <div className="form-group">
              <label className="form-label">
                Status <span className="required">*</span>
              </label>
              <select
                className={`form-select ${errors.status ? 'input-error' : ''}`}
                {...register('status', {
                  required: 'Status is required',
                })}
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
              {errors.status && (
                <span className="form-error">{errors.status.message}</span>
              )}
            </div>

            {/* Notes */}
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className={`form-textarea ${errors.notes ? 'input-error' : ''}`}
                {...register('notes', {
                  maxLength: {
                    value: 1000,
                    message: 'Notes must not exceed 1000 characters',
                  },
                })}
                placeholder="Add notes about progress, blockers, or completion details..."
                rows={5}
              />
              {errors.notes && (
                <span className="form-error">{errors.notes.message}</span>
              )}
              <span className="form-help">
                Optional notes about the member's progress on this task
              </span>
            </div>

            {/* Previous Update Info */}
            {currentProgress?.updated_at && (
              <div className="previous-update-info">
                <small>
                  Last updated by {currentProgress.updater_name || 'Unknown'} on{' '}
                  {new Date(currentProgress.updated_at).toLocaleString()}
                </small>
              </div>
            )}

            {/* Actions */}
            <div className="modal-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={updateProgressMutation.isPending}
              >
                {updateProgressMutation.isPending ? 'Updating...' : 'Update Progress'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default TaskProgressUpdate;
