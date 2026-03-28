import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTeam, useTeamMembers, useAddTeamMembers, useRemoveTeamMember, useChangeTeamCaptain, useDeleteTeam } from '../hooks/useTeams';
import { useMembers } from '../hooks/useMembers';
import { useQuery } from '@tanstack/react-query';
import useAuthStore from '../stores/useAuthStore';
import api from '../services/api';
import '../styles/TeamDetail.css';

function TeamDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [showChangeCaptainModal, setShowChangeCaptainModal] = useState(false);
  const [newCaptainId, setNewCaptainId] = useState('');

  const isAdminOrOrgLead = user?.role === 'Admin' || user?.role === 'OrgLead';
  const isTeamCaptain = user?.role === 'TeamCaptain';

  // Fetch team details
  const { data: teamData, isLoading: isLoadingTeam, error: teamError } = useTeam(id);

  // Fetch team members
  const { data: membersData, isLoading: isLoadingMembers } = useTeamMembers(id);

  // Fetch all members for adding (exclude already in team)
  const { data: allMembersData } = useMembers({ limit: 1000 });

  // Fetch available captains
  const { data: captainsData } = useQuery({
    queryKey: ['users', 'role', 'TeamCaptain'],
    queryFn: async () => {
      const response = await api.get('/users/by-role/TeamCaptain');
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
  });

  const addMembersMutation = useAddTeamMembers();
  const removeMemberMutation = useRemoveTeamMember();
  const changeCaptainMutation = useChangeTeamCaptain();
  const deleteTeamMutation = useDeleteTeam();

  const team = teamData?.team;
  const teamMembers = membersData?.members || [];
  const allMembers = allMembersData?.members || [];
  const captains = captainsData?.users || [];

  // Filter out members already in the team
  const availableMembers = allMembers.filter(
    (member) => !teamMembers.some((tm) => tm.id === member.id)
  );

  const handleAddMembers = async () => {
    if (selectedMemberIds.length === 0) {
      alert('Please select at least one member to add');
      return;
    }

    try {
      await addMembersMutation.mutateAsync({
        teamId: parseInt(id),
        memberIds: selectedMemberIds.map((id) => parseInt(id)),
      });
      alert(`${selectedMemberIds.length} member(s) added successfully`);
      setShowAddMemberModal(false);
      setSelectedMemberIds([]);
    } catch (error) {
      alert(`Failed to add members: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    if (window.confirm(`Are you sure you want to remove ${memberName} from this team?`)) {
      try {
        await removeMemberMutation.mutateAsync({
          teamId: parseInt(id),
          memberId: parseInt(memberId),
        });
        alert('Member removed successfully');
      } catch (error) {
        alert(`Failed to remove member: ${error.response?.data?.message || error.message}`);
      }
    }
  };

  const handleChangeCaptain = async () => {
    if (!newCaptainId) {
      alert('Please select a new captain');
      return;
    }

    try {
      await changeCaptainMutation.mutateAsync({
        teamId: parseInt(id),
        captainId: parseInt(newCaptainId),
      });
      alert('Team captain changed successfully');
      setShowChangeCaptainModal(false);
      setNewCaptainId('');
    } catch (error) {
      alert(`Failed to change captain: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleDeleteTeam = async () => {
    if (window.confirm(`Are you sure you want to delete team "${team.name}"? This action cannot be undone.`)) {
      try {
        await deleteTeamMutation.mutateAsync(parseInt(id));
        alert('Team deleted successfully');
        navigate('/teams');
      } catch (error) {
        alert(`Failed to delete team: ${error.response?.data?.message || error.message}`);
      }
    }
  };

  const toggleMemberSelection = (memberId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  if (teamError) {
    return (
      <div className="error-container">
        <h2>Error Loading Team</h2>
        <p>{teamError.response?.data?.message || teamError.message}</p>
        <button onClick={() => navigate('/teams')} className="btn btn-secondary">
          Back to Teams
        </button>
      </div>
    );
  }

  if (isLoadingTeam) {
    return <div className="loading">Loading team details...</div>;
  }

  return (
    <div className="team-detail-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>{team?.name}</h1>
          <p className="team-subtitle">
            Captain: {team?.captain_name || 'N/A'} | Members: {team?.member_count || 0}
          </p>
        </div>
        <div className="header-actions">
          {isAdminOrOrgLead && (
            <>
              <button onClick={() => navigate(`/teams/${id}/edit`)} className="btn btn-secondary">
                Edit Team
              </button>
              <button onClick={handleDeleteTeam} className="btn btn-danger">
                Delete Team
              </button>
            </>
          )}
          <button onClick={() => navigate('/teams')} className="btn btn-secondary">
            Back to List
          </button>
        </div>
      </div>

      {/* Team Information Card */}
      <div className="card">
        <h2 className="card-title">Team Information</h2>
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Team Name:</span>
            <span className="info-value">{team?.name}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Captain:</span>
            <span className="info-value">{team?.captain_name || 'N/A'}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Total Members:</span>
            <span className="info-value">{team?.member_count || 0}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Created:</span>
            <span className="info-value">{team?.created_at ? new Date(team.created_at).toLocaleString() : 'N/A'}</span>
          </div>
        </div>
        
        {isAdminOrOrgLead && (
          <div className="card-actions">
            <button onClick={() => setShowChangeCaptainModal(true)} className="btn btn-secondary">
              Change Captain
            </button>
          </div>
        )}
      </div>

      {/* Team Members Card */}
      <div className="card">
        <div className="card-header-with-action">
          <h2 className="card-title">Team Members ({teamMembers.length})</h2>
          {(isAdminOrOrgLead || isTeamCaptain) && (
            <button onClick={() => setShowAddMemberModal(true)} className="btn btn-primary">
              + Add Members
            </button>
          )}
        </div>

        {isLoadingMembers ? (
          <div className="loading">Loading members...</div>
        ) : teamMembers.length === 0 ? (
          <div className="no-data">
            <p>No members in this team yet.</p>
            {(isAdminOrOrgLead || isTeamCaptain) && (
              <button onClick={() => setShowAddMemberModal(true)} className="btn btn-secondary">
                Add Members
              </button>
            )}
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Employee ID</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {teamMembers.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <button
                        onClick={() => navigate(`/members/${member.id}`)}
                        className="link-button"
                      >
                        {member.full_name}
                      </button>
                    </td>
                    <td>{member.org_emp_id}</td>
                    <td>{member.email}</td>
                    <td>{member.phone || '-'}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          onClick={() => navigate(`/members/${member.id}`)}
                          className="btn-icon"
                          title="View Member"
                        >
                          👁️
                        </button>
                        {(isAdminOrOrgLead || isTeamCaptain) && (
                          <button
                            onClick={() => handleRemoveMember(member.id, member.full_name)}
                            className="btn-icon btn-icon-danger"
                            title="Remove from Team"
                            disabled={removeMemberMutation.isPending}
                          >
                            ➖
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Members Modal */}
      {showAddMemberModal && (
        <div className="modal-overlay" onClick={() => setShowAddMemberModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Add Members to Team</h2>
            {availableMembers.length === 0 ? (
              <p>No available members to add. All members are already in this team.</p>
            ) : (
              <div className="member-selection-list">
                {availableMembers.map((member) => (
                  <div key={member.id} className="member-selection-item">
                    <input
                      type="checkbox"
                      id={`member-${member.id}`}
                      checked={selectedMemberIds.includes(member.id)}
                      onChange={() => toggleMemberSelection(member.id)}
                    />
                    <label htmlFor={`member-${member.id}`}>
                      {member.full_name} ({member.org_emp_id}) - {member.email}
                    </label>
                  </div>
                ))}
              </div>
            )}
            <div className="modal-actions">
              <button
                onClick={handleAddMembers}
                className="btn btn-primary"
                disabled={selectedMemberIds.length === 0 || addMembersMutation.isPending}
              >
                {addMembersMutation.isPending ? 'Adding...' : `Add ${selectedMemberIds.length} Member(s)`}
              </button>
              <button onClick={() => {
                setShowAddMemberModal(false);
                setSelectedMemberIds([]);
              }} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Captain Modal */}
      {showChangeCaptainModal && (
        <div className="modal-overlay" onClick={() => setShowChangeCaptainModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Change Team Captain</h2>
            <div className="form-group">
              <label className="form-label">Select New Captain:</label>
              <select
                className="form-select"
                value={newCaptainId}
                onChange={(e) => setNewCaptainId(e.target.value)}
              >
                <option value="">Select a captain...</option>
                {captains.map((captain) => (
                  <option key={captain.id} value={captain.id}>
                    {captain.full_name} ({captain.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="modal-actions">
              <button
                onClick={handleChangeCaptain}
                className="btn btn-primary"
                disabled={!newCaptainId || changeCaptainMutation.isPending}
              >
                {changeCaptainMutation.isPending ? 'Changing...' : 'Change Captain'}
              </button>
              <button onClick={() => {
                setShowChangeCaptainModal(false);
                setNewCaptainId('');
              }} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamDetail;
