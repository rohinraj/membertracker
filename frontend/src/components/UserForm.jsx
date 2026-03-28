/**
 * UserForm Component
 * Form for creating and editing system users
 */
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useCreateUser, useUpdateUser, useUser } from '../hooks/useUsers';
import './UserForm.css';

function UserForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm();

  // Fetch user data for editing
  const { data: userData } = useUser(id);

  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();

  // Load user data for editing
  useEffect(() => {
    if (isEditMode && userData?.user) {
      const user = userData.user;
      setValue('fullName', user.full_name);
      setValue('email', user.email);
      setValue('orgEmpId', user.org_emp_id);
      setValue('role', user.role);
      setValue('phone', user.phone || '');
    }
  }, [userData, setValue, isEditMode]);

  const onSubmit = async (data) => {
    try {
      const payload = {
        fullName: data.fullName,
        email: data.email,
        orgEmpId: data.orgEmpId,
        role: data.role,
        phone: data.phone || null,
      };

      // Only include password for new users
      if (!isEditMode && data.password) {
        payload.password = data.password;
      }

      if (isEditMode) {
        await updateUserMutation.mutateAsync({
          id: parseInt(id),
          userData: payload,
        });
        alert('User updated successfully');
      } else {
        await createUserMutation.mutateAsync(payload);
        alert('User created successfully');
      }

      navigate('/users');
    } catch (error) {
      alert(error.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} user`);
    }
  };

  return (
    <div className="container">
      <div className="form-header">
        <h1>{isEditMode ? 'Edit User' : 'Create New User'}</h1>
        <p className="subtitle">
          {isEditMode ? 'Update user information' : 'Add a new system user'}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="user-form">
        <div className="form-grid">
          {/* Full Name */}
          <div className="form-group">
            <label htmlFor="fullName">
              Full Name <span className="required">*</span>
            </label>
            <input
              id="fullName"
              type="text"
              {...register('fullName', {
                required: 'Full name is required',
                maxLength: {
                  value: 100,
                  message: 'Full name cannot exceed 100 characters',
                },
              })}
              className={errors.fullName ? 'input-error' : ''}
            />
            {errors.fullName && (
              <span className="error-message">{errors.fullName.message}</span>
            )}
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="email">
              Email <span className="required">*</span>
            </label>
            <input
              id="email"
              type="email"
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Invalid email address',
                },
              })}
              className={errors.email ? 'input-error' : ''}
            />
            {errors.email && (
              <span className="error-message">{errors.email.message}</span>
            )}
          </div>

          {/* Employee ID */}
          <div className="form-group">
            <label htmlFor="orgEmpId">
              Employee ID <span className="required">*</span>
            </label>
            <input
              id="orgEmpId"
              type="text"
              {...register('orgEmpId', {
                required: 'Employee ID is required',
                pattern: {
                  value: /^[A-Z0-9]+$/i,
                  message: 'Employee ID must contain only letters and numbers',
                },
              })}
              className={errors.orgEmpId ? 'input-error' : ''}
            />
            {errors.orgEmpId && (
              <span className="error-message">{errors.orgEmpId.message}</span>
            )}
          </div>

          {/* Role */}
          <div className="form-group">
            <label htmlFor="role">
              Role <span className="required">*</span>
            </label>
            <select
              id="role"
              {...register('role', { required: 'Role is required' })}
              className={errors.role ? 'input-error' : ''}
            >
              <option value="">Select Role</option>
              <option value="Admin">Admin</option>
              <option value="OrgLead">Org Lead</option>
              <option value="TeamCaptain">Team Captain</option>
              <option value="Member">Member</option>
            </select>
            {errors.role && (
              <span className="error-message">{errors.role.message}</span>
            )}
          </div>

          {/* Phone */}
          <div className="form-group">
            <label htmlFor="phone">Phone (Optional)</label>
            <input
              id="phone"
              type="tel"
              {...register('phone')}
            />
          </div>

          {/* Password - only for new users */}
          {!isEditMode && (
            <div className="form-group">
              <label htmlFor="password">
                Password <span className="required">*</span>
              </label>
              <input
                id="password"
                type="password"
                {...register('password', {
                  required: 'Password is required',
                  minLength: {
                    value: 6,
                    message: 'Password must be at least 6 characters',
                  },
                  pattern: {
                    value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
                    message:
                      'Password must contain at least one uppercase, one lowercase, and one number',
                  },
                })}
                className={errors.password ? 'input-error' : ''}
              />
              {errors.password && (
                <span className="error-message">{errors.password.message}</span>
              )}
              <span className="help-text">
                Min 6 characters, must include uppercase, lowercase, and number
              </span>
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            {isEditMode ? 'Update User' : 'Create User'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/users')}
            className="btn btn-secondary"
          >
            Cancel
          </button>
        </div>
      </form>

      {/* Info Box for Edit Mode */}
      {isEditMode && userData?.user && (
        <div className="info-box">
          <h3>User Information</h3>
          <p><strong>Created:</strong> {new Date(userData.user.created_at).toLocaleString()}</p>
          <p><strong>Last Updated:</strong> {new Date(userData.user.updated_at).toLocaleString()}</p>
          <p className="note">Note: Password cannot be changed through this form. Use password reset functionality.</p>
        </div>
      )}
    </div>
  );
}

export default UserForm;
