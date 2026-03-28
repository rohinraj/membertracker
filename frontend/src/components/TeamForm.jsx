import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useCreateTeam, useUpdateTeam, useTeam } from '../hooks/useTeams';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import '../styles/TeamForm.css';

function TeamForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm();

  // Fetch team data for editing
  const { data: teamData } = useTeam(id);
  
  // Fetch users with TeamCaptain role for captain selection
  const { data: captainsData, isLoading: isLoadingCaptains } = useQuery({
    queryKey: ['users', 'role', 'TeamCaptain'],
    queryFn: async () => {
      const response = await api.get('/users/by-role/TeamCaptain');
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
  });

  const createTeamMutation = useCreateTeam();
  const updateTeamMutation = useUpdateTeam();

  // Load team data for editing
  useEffect(() => {
    if (isEditMode && teamData?.team) {
      const team = teamData.team;
      setValue('name', team.name);
      setValue('captainId', team.captain_id);
    }
  }, [teamData, setValue, isEditMode]);

  const onSubmit = async (data) => {
    try {
      const payload = {
        name: data.name,
        captainId: parseInt(data.captainId),
      };

      if (isEditMode) {
        await updateTeamMutation.mutateAsync({ teamId: parseInt(id), teamData: payload });
        alert('Team updated successfully');
      } else {
        await createTeamMutation.mutateAsync(payload);
        alert('Team created successfully');
      }
      navigate('/teams');
    } catch (error) {
      console.error('Form submission error:', error);
      alert(`Failed to ${isEditMode ? 'update' : 'create'} team: ${error.response?.data?.message || error.message}`);
    }
  };

  const captains = captainsData?.users || [];

  return (
    <div className="team-form-container">
      <div className="form-header">
        <h1>{isEditMode ? 'Edit Team' : 'Create New Team'}</h1>
        <button onClick={() => navigate('/teams')} className="btn btn-secondary">
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="team-form">
        <div className="form-section">
          {/* Team Name */}
          <div className="form-group">
            <label className="form-label">
              Team Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className={`form-input ${errors.name ? 'input-error' : ''}`}
              {...register('name', {
                required: 'Team name is required',
                minLength: {
                  value: 2,
                  message: 'Team name must be at least 2 characters',
                },
              })}
              placeholder="Engineering Team"
            />
            {errors.name && (
              <span className="form-error">{errors.name.message}</span>
            )}
          </div>

          {/* Team Captain */}
          <div className="form-group">
            <label className="form-label">
              Team Captain <span className="required">*</span>
            </label>
            {isLoadingCaptains ? (
              <p className="loading-text">Loading captains...</p>
            ) : captains.length === 0 ? (
              <div className="no-captains-message">
                <p>No Team Captains available. Please create a user with TeamCaptain role first.</p>
              </div>
            ) : (
              <>
                <select
                  className={`form-select ${errors.captainId ? 'input-error' : ''}`}
                  {...register('captainId', {
                    required: 'Team captain is required',
                  })}
                >
                  <option value="">Select a captain...</option>
                  {captains.map((captain) => (
                    <option key={captain.id} value={captain.id}>
                      {captain.full_name} ({captain.email})
                    </option>
                  ))}
                </select>
                {errors.captainId && (
                  <span className="form-error">{errors.captainId.message}</span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={
              createTeamMutation.isPending ||
              updateTeamMutation.isPending ||
              captains.length === 0
            }
          >
            {createTeamMutation.isPending || updateTeamMutation.isPending
              ? 'Saving...'
              : isEditMode
              ? 'Update Team'
              : 'Create Team'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/teams')}
            className="btn btn-secondary"
          >
            Cancel
          </button>
        </div>
      </form>

      {isEditMode && teamData?.team && (
        <div className="team-info-card">
          <h3>Current Team Information</h3>
          <p><strong>Created:</strong> {new Date(teamData.team.created_at).toLocaleString()}</p>
          <p><strong>Member Count:</strong> {teamData.team.member_count || 0}</p>
        </div>
      )}
    </div>
  );
}

export default TeamForm;
