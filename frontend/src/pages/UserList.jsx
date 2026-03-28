/**
 * UserList Page
 * Display and manage system users (Admin only)
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUsers, useDeleteUser } from '../hooks/useUsers';
import useAuthStore from '../stores/useAuthStore';
import './UserList.css';

const UserList = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  const isAdmin = user?.role === 'Admin';

  // Fetch users with filters
  const { data, isLoading, error } = useUsers({
    search,
    role: roleFilter || undefined,
    page: currentPage,
    limit,
  });

  const deleteUserMutation = useDeleteUser();

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  };

  const handleRoleFilter = (e) => {
    setRoleFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleDelete = async (userId, userName) => {
    if (window.confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) {
      try {
        await deleteUserMutation.mutateAsync(userId);
        alert('User deleted successfully');
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete user');
      }
    }
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'Admin':
        return 'role-badge role-admin';
      case 'OrgLead':
        return 'role-badge role-orglead';
      case 'TeamCaptain':
        return 'role-badge role-teamcaptain';
      case 'Member':
        return 'role-badge role-member';
      default:
        return 'role-badge';
    }
  };

  if (error) {
    return (
      <div className="container">
        <div className="error">Error loading users: {error.message}</div>
      </div>
    );
  }

  const totalPages = data?.pagination?.totalPages || 1;
  const users = data?.users || [];

  return (
    <div className="container">
      <div className="list-header">
        <div>
          <h1>System Users</h1>
          <p className="subtitle">Manage users who can access the platform</p>
        </div>
        {isAdmin && (
          <button 
            className="btn btn-primary"
            onClick={() => navigate('/users/new')}
          >
            + Create User
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={handleSearch}
          className="filter-input"
        />
        <select
          value={roleFilter}
          onChange={handleRoleFilter}
          className="filter-select"
        >
          <option value="">All Roles</option>
          <option value="Admin">Admin</option>
          <option value="OrgLead">Org Lead</option>
          <option value="TeamCaptain">Team Captain</option>
          <option value="Member">Member</option>
        </select>
      </div>

      {/* User Table */}
      {isLoading ? (
        <div className="loading">Loading users...</div>
      ) : users.length === 0 ? (
        <div className="no-data">
          <p>No users found.</p>
          {isAdmin && (
            <button 
              className="btn btn-secondary"
              onClick={() => navigate('/users/new')}
            >
              Create First User
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Employee ID</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((usr) => (
                  <tr key={usr.id}>
                    <td>
                      <button
                        onClick={() => navigate(`/users/${usr.id}`)}
                        className="link-button"
                      >
                        {usr.full_name}
                      </button>
                    </td>
                    <td>{usr.email}</td>
                    <td>{usr.org_emp_id}</td>
                    <td>
                      <span className={getRoleBadgeClass(usr.role)}>
                        {usr.role}
                      </span>
                    </td>
                    <td>{usr.phone || '-'}</td>
                    <td>{new Date(usr.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          onClick={() => navigate(`/users/${usr.id}`)}
                          className="btn-icon"
                          title="View"
                        >
                          👁️
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => navigate(`/users/${usr.id}/edit`)}
                              className="btn-icon"
                              title="Edit"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDelete(usr.id, usr.full_name)}
                              className="btn-icon"
                              title="Delete"
                              disabled={usr.id === user?.userId}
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
          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="btn btn-secondary"
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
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
};

export default UserList;
