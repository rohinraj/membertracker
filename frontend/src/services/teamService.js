import api from './api';

/**
 * Team Service
 * API calls for team management
 */

/**
 * Get all teams with optional filters
 * @param {Object} params - Query parameters (search, limit, offset)
 * @returns {Promise} API response with teams array and pagination
 */
export const getAllTeams = async (params = {}) => {
  const response = await api.get('/teams', { params });
  return response.data;
};

/**
 * Get team by ID with details
 * @param {number} teamId - Team ID
 * @returns {Promise} API response with team object
 */
export const getTeamById = async (teamId) => {
  const response = await api.get(`/teams/${teamId}`);
  return response.data;
};

/**
 * Create a new team
 * @param {Object} teamData - Team data (name, captainId)
 * @returns {Promise} API response with created team
 */
export const createTeam = async (teamData) => {
  const response = await api.post('/teams', teamData);
  return response.data;
};

/**
 * Update team
 * @param {number} teamId - Team ID
 * @param {Object} teamData - Updated team data (name, captainId)
 * @returns {Promise} API response with updated team
 */
export const updateTeam = async (teamId, teamData) => {
  const response = await api.patch(`/teams/${teamId}`, teamData);
  return response.data;
};

/**
 * Delete team
 * @param {number} teamId - Team ID
 * @returns {Promise} API response
 */
export const deleteTeam = async (teamId) => {
  const response = await api.delete(`/teams/${teamId}`);
  return response.data;
};

/**
 * Get team members
 * @param {number} teamId - Team ID
 * @returns {Promise} API response with members array
 */
export const getTeamMembers = async (teamId) => {
  const response = await api.get(`/teams/${teamId}/members`);
  return response.data;
};

/**
 * Add member(s) to team
 * @param {number} teamId - Team ID
 * @param {number|number[]} memberIds - Single member ID or array of member IDs
 * @returns {Promise} API response
 */
export const addTeamMembers = async (teamId, memberIds) => {
  const payload = Array.isArray(memberIds)
    ? { memberIds }
    : { memberId: memberIds };
  
  const response = await api.post(`/teams/${teamId}/members`, payload);
  return response.data;
};

/**
 * Remove member from team
 * @param {number} teamId - Team ID
 * @param {number} memberId - Member ID
 * @returns {Promise} API response
 */
export const removeTeamMember = async (teamId, memberId) => {
  const response = await api.delete(`/teams/${teamId}/members/${memberId}`);
  return response.data;
};

/**
 * Change team captain
 * @param {number} teamId - Team ID
 * @param {number} captainId - New captain user ID
 * @returns {Promise} API response
 */
export const changeTeamCaptain = async (teamId, captainId) => {
  const response = await api.patch(`/teams/${teamId}/captain`, { captainId });
  return response.data;
};

/**
 * Get team statistics
 * @returns {Promise} API response with team stats
 */
export const getTeamStatistics = async () => {
  const response = await api.get('/teams/statistics');
  return response.data;
};
