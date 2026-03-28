/**
 * MemberList Page
 * Display all members with search, filter, and pagination
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMembers, useDeleteMember } from '../hooks/useMembers';
import useAuthStore from '../stores/useAuthStore';
import './MemberList.css';

const MemberList = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const isAdminOrOrgLead = ['Admin', 'OrgLead'].includes(user?.role);

  // State for filters and pagination
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const limit = 10;

  // Fetch members with filters
  const { data, isLoading, error, isFetching } = useMembers({
    page,
    limit,
    search,
  });

  // Delete member mutation
  const deleteMemberMutation = useDeleteMember();

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1); // Reset to first page on new search
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSearch('');
    setPage(1);
  };

  const handleDelete = async (member) => {
    if (
      window.confirm(
        `Are you sure you want to delete ${member.full_name}? This action cannot be undone.`
      )
    ) {
      try {
        await deleteMemberMutation.mutateAsync(member.id);
        alert('Member deleted successfully');
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete member');
      }
    }
  };

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-error">
          Error loading members: {error.message}
        </div>
      </div>
    );
  }

  const members = data?.members || [];
  const total = data?.total || 0;
  const pages = data?.pages || 1;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Members</h1>
          <p className="page-subtitle">Manage organization members</p>
        </div>
        {isAdminOrOrgLead && (
          <button
            onClick={() => navigate('/members/new')}
            className="btn btn-primary"
          >
            + Add Member
          </button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search by name, email, or employee ID..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="search-input"
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
          {search && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="btn btn-secondary"
            >
              Clear
            </button>
          )}
        </form>
        {search && (
          <p className="search-result-text">
            Found {total} result{total !== 1 ? 's' : ''} for "{search}"
          </p>
        )}
      </div>

      {/* Members Table */}
      <div className="card">
        {isLoading ? (
          <div className="spinner"></div>
        ) : members.length === 0 ? (
          <div className="empty-state">
            <p>No members found.</p>
            {isAdminOrOrgLead && (
              <button
                onClick={() => navigate('/members/new')}
                className="btn btn-primary"
              >
                Add Your First Member
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>ID Card</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member.id}>
                      <td>{member.org_emp_id}</td>
                      <td>
                        <Link
                          to={`/members/${member.id}`}
                          className="member-name-link"
                        >
                          {member.full_name}
                        </Link>
                      </td>
                      <td>{member.email}</td>
                      <td>{member.phone || '-'}</td>
                      <td>
                        {member.id_card_s3_url ? (
                          <span className="badge badge-success">✓ Uploaded</span>
                        ) : (
                          <span className="badge badge-warning">No ID Card</span>
                        )}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            onClick={() => navigate(`/members/${member.id}`)}
                            className="btn-icon"
                            title="View"
                          >
                            👁️
                          </button>
                          {isAdminOrOrgLead && (
                            <>
                              <button
                                onClick={() => navigate(`/members/${member.id}/edit`)}
                                className="btn-icon"
                                title="Edit"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => handleDelete(member)}
                                className="btn-icon btn-icon-danger"
                                title="Delete"
                                disabled={deleteMemberMutation.isLoading}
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

            {/* Pagination */}
            {pages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || isFetching}
                  className="btn btn-secondary"
                >
                  Previous
                </button>
                <span className="pagination-info">
                  Page {page} of {pages} ({total} total)
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  disabled={page === pages || isFetching}
                  className="btn btn-secondary"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MemberList;
