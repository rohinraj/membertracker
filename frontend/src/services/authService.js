/**
 * Authentication Service
 * API calls for login/logout operations
 */
import api from './api.js';

const authService = {
  /**
   * Login user
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<{user: Object, token: string}>}
   */
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  /**
   * Logout user
   * @returns {Promise<void>}
   */
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      // Even if server logout fails, we'll clear local storage
      console.error('Logout error:', error);
    }
  },

  /**
   * Get current user profile (if endpoint exists)
   * @returns {Promise<Object>}
   */
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export default authService;
