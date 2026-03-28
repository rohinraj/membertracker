/**
 * UserDetail Page
 * Display detailed information about a system user
 */
import { useNavigate, useParams } from 'react-router-dom';
import { useUser, useDeleteUser } from '../hooks/useUsers';
import useAuthStore from '../stores/useAuthStore';
import './UserDetail.css';

const UserDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const currentUser = useAuthStore((state) => state.user);
  const isAdmin = currentUser?.role === 'Admin';

  const { data, isLoading, error } = useUser(id);
  const deleteUserMutation = useDeleteUser();

  const handleDelete = async () => {
    if (
      window.confirm(
        `Are you sure you want to delete ${user.full_name}? This action cannot be undone.`
      )
    ) {
      try {
        await deleteUserMutation.mutateAsync(id);
        alert('User deleted successfully');
        navigate('/users');
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete user');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="container">
        <div className="loading">Loading user details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="error">
          Error loading user: {error.message}
        </div>
        <button onClick={() => navigate('/users')} className="btn btn-secondary">
          Back to Users
        </button>
      </div>
    );
  }

  const user = data?.user;

  if (!user) {
    return (
      <div className="container">
        <div className="error">User not found</div>
        <button onClick={() => navigate('/users')} className="btn btn-secondary">
          Back to Users
        </button>
      </div>
    );
  }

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

  return (
    <div className="container">
      <div className="detail-header">
        <div>
          <button
            onClick={() => navigate('/users')}
            className="back-button"
          >
            ← Back to Users
          </button>
          <h1>{user.full_name}</h1>
          <span className={getRoleBadgeClass(user.role)}>{user.role}</span>
        </div>
        {isAdmin && (
          <div className="header-actions">
            <button
              onClick={() => navigate(`/users/${id}/edit`)}
              className="btn btn-primary"
            >
              Edit User
            </button>
            <button
              onClick={handleDelete}
              className="btn btn-danger"
              disabled={deleteUserMutation.isLoading || user.id === currentUser?.userId}
            >
              Delete User
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">User Information</h2>
        <div className="info-grid">
          <div className="info-item">
            <label>Full Name</label>
            <p>{user.full_name}</p>
          </div>
          <div className="info-item">
            <label>Email</label>
            <p>{user.email}</p>
          </div>
          <div className="info-item">
            <label>Employee ID</label>
            <p>{user.org_emp_id}</p>
          </div>
          <div className="info-item">
            <label>Role</label>
            <p>
              <span className={getRoleBadgeClass(user.role)}>{user.role}</span>
            </p>
          </div>
          <div className="info-item">
            <label>Phone</label>
            <p>{user.phone || 'Not provided'}</p>
          </div>
          <div className="info-item">
            <label>Created At</label>
            <p>{new Date(user.created_at).toLocaleDateString()}</p>
          </div>
          <div className="info-item">
            <label>Last Updated</label>
            <p>{new Date(user.updated_at).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {user.id === currentUser?.userId && (
        <div className="alert-info">
          <p>This is your account. You cannot delete your own account.</p>
        </div>
      )}
    </div>
  );
};

export default UserDetail;
