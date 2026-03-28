import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTeams, useDeleteTeam } from '../hooks/useTeams';
import useAuthStore from '../stores/useAuthStore';
import '../styles/TeamList.css';

function TeamList() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  const isAdminOrOrgLead = user?.role === 'Admin' || user?.role === 'OrgLead';

  // Fetch teams with filters
  const { data, isLoading, error } = useTeams({
    search,
    limit,
    offset: (currentPage - 1) * limit,
  });

  const deleteTeamMutation = useDeleteTeam();

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  };

  const handleDeleteTeam = async (teamId, teamName) => {
    if (window.confirm(`Are you sure you want to delete team "${teamName}"? This will remove all member assignments.`)) {
      try {
        await deleteTeamMutation.mutateAsync(teamId);
        alert('Team deleted successfully');
      } catch (error) {
        alert(`Failed to delete team: ${error.response?.data?.message || error.message}`);
      }
    }
  };

  const totalPages = data?.pagination?.totalPages || 1;
  const teams = data?.teams || [];

  if (error) {
    return (
      <div className="error-container">
        <h2>Error Loading Teams</h2>
        <p>{error.response?.data?.message || error.message}</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="team-list-container">
      <div className="page-header">
        <h1>Teams</h1>
        {isAdminOrOrgLead && (
          <button onClick={() => navigate('/teams/new')} className="btn btn-primary">
            + Create Team
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search teams by name..."
          value={search}
          onChange={handleSearch}
          className="search-input"
        />
      </div>

      {/* Loading State */}
      {isLoading && <div className="loading">Loading teams...</div>}

      {/* Teams Table */}
      {!isLoading && (
        <>
          {teams.length === 0 ? (
            <div className="no-data">
              <p>No teams found.</p>
              {isAdminOrOrgLead && (
                <button onClick={() => navigate('/teams/new')} className="btn btn-secondary">
                  Create Your First Team
                </button>
              )}
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Team Name</th>
                    <th>Captain</th>
                    <th>Members</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.map((team) => (
                    <tr key={team.id}>
                      <td>
                        <button
                          onClick={() => navigate(`/teams/${team.id}`)}
                          className="link-button"
                        >
                          {team.name}
                        </button>
                      </td>
                      <td>{team.captain_name || 'N/A'}</td>
                      <td>
                        <span className="member-count">{team.member_count || 0}</span>
                      </td>
                      <td>{new Date(team.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            onClick={() => navigate(`/teams/${team.id}`)}
                            className="btn-icon"
                            title="View Details"
                          >
                            👁️
                          </button>
                          {isAdminOrOrgLead && (
                            <>
                              <button
                                onClick={() => navigate(`/teams/${team.id}/edit`)}
                                className="btn-icon"
                                title="Edit Team"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => handleDeleteTeam(team.id, team.name)}
                                className="btn-icon btn-icon-danger"
                                title="Delete Team"
                                disabled={deleteTeamMutation.isPending}
                              >
                                🗑️
                              </button>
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

export default TeamList;
