/**
 * User Service
 * API calls for system user CRUD operations
 */
import api from './api.js';

const userService = {
  /**
   * Get all users with optional filters
   * @param {Object} params - Query parameters (page, limit, search, role)
   * @returns {Promise<Object>}
   */
  getAllUsers: async (params = {}) => {
    const response = await api.get('/users', { params });
    return response.data;
  },

  /**
   * Get single user by ID
   * @param {number} id - User ID
   * @returns {Promise<Object>}
   */
  getUserById: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  /** 
   * Get users by role
   * @param {string} role - Role name (Admin, OrgLead, TeamCaptain, Member)
   * @returns {Promise<Object>}
   */
  getUsersByRole: async (role) => {
    const response = await api.get(`/users/by-role/${role}`);
    return response.data;
  },

  /**
   * Create new user
   * @param {Object} userData - User data
   * @returns {Promise<Object>}
   */
  createUser: async (userData) => {
    const response = await api.post('/users', userData);
    return response.data;
  },

  /**
   * Update user
   * @param {number} id - User ID
   * @param {Object} userData - Updated user data
   * @returns {Promise<Object>}
   */
  updateUser: async (id, userData) => {
    const response = await api.patch(`/users/${id}`, userData);
    return response.data;
  },

  /**
   * Delete user
   * @param {number} id - User ID
   * @returns {Promise<void>}
   */
  deleteUser: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },
};

export default userService;
