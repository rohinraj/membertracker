/**
 * Member Service
 * API calls for member CRUD operations
 */
import api from './api.js';

const memberService = {
  /**
   * Get all members with optional filters
   * @param {Object} params - Query parameters (page, limit, search, teamId)
   * @returns {Promise<{members: Array, total: number, pages: number}>}
   */
  getAllMembers: async (params = {}) => {
    const response = await api.get('/members', { params });
    return response.data;
  },

  /**
   * Get single member by ID
   * @param {number} id - Member ID
   * @returns {Promise<Object>}
   */
  getMemberById: async (id) => {
    const response = await api.get(`/members/${id}`);
    return response.data;
  },

  /**
   * Create new member
   * @param {Object} memberData - Member data
   * @returns {Promise<Object>}
   */
  createMember: async (memberData) => {
    const response = await api.post('/members', memberData);
    return response.data;
  },

  /**
   * Update member
   * @param {number} id - Member ID
   * @param {Object} memberData - Updated member data
   * @returns {Promise<Object>}
   */
  updateMember: async (id, memberData) => {
    const response = await api.patch(`/members/${id}`, memberData);
    return response.data;
  },

  /**
   * Delete member
   * @param {number} id - Member ID
   * @returns {Promise<void>}
   */
  deleteMember: async (id) => {
    const response = await api.delete(`/members/${id}`);
    return response.data;
  },

  /**
   * Upload ID card for member
   * @param {number} id - Member ID
   * @param {File} file - ID card image file
   * @param {Object} idCardInfo - ID card information (JSON)
   * @param {Function} onProgress - Upload progress callback
   * @returns {Promise<Object>}
   */
  uploadIdCard: async (id, file, idCardInfo, onProgress) => {
    const formData = new FormData();
    formData.append('idCard', file);
    formData.append('idCardInfo', JSON.stringify(idCardInfo));

    const response = await api.post(`/members/${id}/upload-id-card`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    });
    return response.data;
  },

  /**
   * Get member statistics
   * @returns {Promise<Object>}
   */
  getMemberStatistics: async () => {
    const response = await api.get('/members/statistics');
    return response.data;
  },

  /**
   * Get teams for a member
   * @param {number} id - Member ID
   * @returns {Promise<Object>}
   */
  getMemberTeams: async (id) => {
    const response = await api.get(`/members/${id}/teams`);
    return response.data;
  },
};

export default memberService;
