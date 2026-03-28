/**
 * MemberForm Component
 * Form for creating/editing members with ID card upload
 */
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  useCreateMember,
  useUpdateMember,
  useMember,
  useUploadIdCard,
} from '../hooks/useMembers';
import './MemberForm.css';

const MemberForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;

  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showIdCardSection, setShowIdCardSection] = useState(false);

  const { data: memberData, isLoading: loadingMember } = useMember(id);
  const createMemberMutation = useCreateMember();
  const updateMemberMutation = useUpdateMember();
  const uploadIdCardMutation = useUploadIdCard();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm();

  // Load member data for editing
  useEffect(() => {
    if (isEditMode && memberData?.member) {
      const member = memberData.member;
      setValue('fullName', member.full_name);
      setValue('email', member.email);
      setValue('orgEmpId', member.org_emp_id);
      setValue('phone', member.phone || '');
      
      // Use signed URL for preview if available
      if (member.id_card_signed_url) {
        setIdCardPreview(member.id_card_signed_url);
      }
    }
  }, [memberData, setValue, isEditMode]);

  const handleIdCardFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }

      setIdCardFile(file);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setIdCardPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data) => {
    try {
      let savedMemberId = id;

      // Create or update member
      if (isEditMode) {
        await updateMemberMutation.mutateAsync({
          id,
          memberData: data,
        });
        alert('Member updated successfully');
      } else {
        const result = await createMemberMutation.mutateAsync(data);
        savedMemberId = result.member.id;
        alert('Member created successfully');
      }

      // Upload ID card if provided
      if (idCardFile && savedMemberId) {
        setUploadProgress(0);
        await uploadIdCardMutation.mutateAsync({
          id: savedMemberId,
          file: idCardFile,
          idCardInfo: {
            // You can add additional ID card info here
            uploaded_at: new Date().toISOString(),
          },
          onProgress: (progress) => setUploadProgress(progress),
        });
      }

      navigate('/members');
    } catch (err) {
      console.error('Error saving member:', err);
      alert(err.response?.data?.message || 'Failed to save member');
    }
  };

  if (isEditMode && loadingMember) {
    return (
      <div className="container">
        <div className="spinner"></div>
      </div>
    );
  }

  const isLoading =
    createMemberMutation.isLoading ||
    updateMemberMutation.isLoading ||
    uploadIdCardMutation.isLoading;

  return (
    <div className="container">
      <div className="form-header">
        <h1>{isEditMode ? 'Edit Member' : 'Add New Member'}</h1>
        <button onClick={() => navigate('/members')} className="btn btn-secondary">
          Cancel
        </button>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit(onSubmit)} className="member-form">
          {/* Full Name */}
          <div className="form-group">
            <label className="form-label">
              Full Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className={`form-input ${errors.fullName ? 'input-error' : ''}`}
              {...register('fullName', {
                required: 'Full name is required',
                minLength: {
                  value: 2,
                  message: 'Name must be at least 2 characters',
                },
              })}
              placeholder="John Doe"
            />
            {errors.fullName && (
              <span className="form-error">{errors.fullName.message}</span>
            )}
          </div>

          {/* Email */}
          <div className="form-group">
            <label className="form-label">
              Email <span className="required">*</span>
            </label>
            <input
              type="email"
              className={`form-input ${errors.email ? 'input-error' : ''}`}
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Invalid email address',
                },
              })}
              placeholder="john.doe@company.com"
            />
            {errors.email && (
              <span className="form-error">{errors.email.message}</span>
            )}
          </div>

          {/* Employee ID */}
          <div className="form-group">
            <label className="form-label">
              Employee ID <span className="required">*</span>
            </label>
            <input
              type="text"
              className={`form-input ${errors.orgEmpId ? 'input-error' : ''}`}
              {...register('orgEmpId', {
                required: 'Employee ID is required',
                pattern: {
                  value: /^[A-Z0-9]+$/i,
                  message: 'Employee ID must contain only letters and numbers',
                },
              })}
              placeholder="EMP001"
            />
            {errors.orgEmpId && (
              <span className="form-error">{errors.orgEmpId.message}</span>
            )}
          </div>

          {/* Phone */}
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input
              type="tel"
              className="form-input"
              {...register('phone')}
              placeholder="+1 234 567 8900"
            />
          </div>

          {/* ID Card Upload Section */}
          <div className="id-card-section">
            <div className="section-header">
              <h3>ID Card</h3>
              {!showIdCardSection && !idCardPreview && (
                <button
                  type="button"
                  onClick={() => setShowIdCardSection(true)}
                  className="btn btn-secondary btn-sm"
                >
                  + Add ID Card
                </button>
              )}
            </div>

            {(showIdCardSection || idCardPreview) && (
              <div className="id-card-upload">
                {idCardPreview && (
                  <div className="id-card-preview">
                    <img src={idCardPreview} alt="ID Card Preview" />
                  </div>
                )}

                <div className="file-input-wrapper">
                  <input
                    type="file"
                    id="idCard"
                    onChange={handleIdCardFileChange}
                    accept="image/*"
                    className="file-input"
                  />
                  <label htmlFor="idCard" className="file-input-label">
                    {idCardFile
                      ? `Selected: ${idCardFile.name}`
                      : idCardPreview
                      ? 'Change ID Card'
                      : 'Choose ID Card Image'}
                  </label>
                  <p className="file-input-hint">
                    Max file size: 5MB. Supported formats: JPG, PNG, GIF
                  </p>
                </div>

                {uploadProgress > 0 && uploadProgress < 100 && (
                  <div className="upload-progress">
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                    <span className="progress-text">{uploadProgress}%</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Submit Buttons */}
          <div className="form-actions">
            <button
              type="button"
              onClick={() => navigate('/members')}
              className="btn btn-secondary"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading}
            >
              {isLoading
                ? 'Saving...'
                : isEditMode
                ? 'Update Member'
                : 'Create Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MemberForm;
