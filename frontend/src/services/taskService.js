import api from './api';

/**
 * Task Service
 * API calls for task management
 */

/**
 * Get all tasks with optional filters
 * @param {Object} params - Query parameters (page, limit, scope, status, search, createdBy, teamId)
 * @returns {Promise} API response with tasks array and pagination
 */
export const getAllTasks = async (params = {}) => {
  const response = await api.get('/tasks', { params });
  return response.data;
};

/**
 * Get task by ID
 * @param {number} taskId - Task ID
 * @returns {Promise} API response with task object
 */
export const getTaskById = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}`);
  return response.data;
};

/**
 * Create a new task
 * @param {Object} taskData - Task data (title, description, scope, dueDate, teamIds)
 * @returns {Promise} API response with created task
 */
export const createTask = async (taskData) => {
  const response = await api.post('/tasks', taskData);
  return response.data;
};

/**
 * Update task
 * @param {number} taskId - Task ID
 * @param {Object} taskData - Updated task data
 * @returns {Promise} API response with updated task
 */
export const updateTask = async (taskId, taskData) => {
  const response = await api.patch(`/tasks/${taskId}`, taskData);
  return response.data;
};

/**
 * Delete task
 * @param {number} taskId - Task ID
 * @returns {Promise} API response
 */
export const deleteTask = async (taskId) => {
  const response = await api.delete(`/tasks/${taskId}`);
  return response.data;
};

/**
 * Get task progress for all members
 * @param {number} taskId - Task ID
 * @param {Object} params - Query parameters (status, teamId)
 * @returns {Promise} API response with progress array
 */
export const getTaskProgress = async (taskId, params = {}) => {
  const response = await api.get(`/tasks/${taskId}/progress`, { params });
  return response.data;
};

/**
 * Update member's task progress
 * @param {number} taskId - Task ID
 * @param {number} memberId - Member ID
 * @param {Object} progressData - Progress data (status, notes)
 * @returns {Promise} API response with updated progress
 */
export const updateMemberProgress = async (taskId, memberId, progressData) => {
  const response = await api.patch(`/tasks/${taskId}/progress/${memberId}`, progressData);
  return response.data;
};

/**
 * Get all tasks for a member
 * @param {number} memberId - Member ID
 * @param {Object} params - Query parameters (status)
 * @returns {Promise} API response with tasks array
 */
export const getMemberTasks = async (memberId, params = {}) => {
  const response = await api.get(`/tasks/members/${memberId}/tasks`, { params });
  return response.data;
};

/**
 * Assign team to task
 * @param {number} taskId - Task ID
 * @param {number} teamId - Team ID
 * @returns {Promise} API response
 */
export const assignTeamToTask = async (taskId, teamId) => {
  const response = await api.post(`/tasks/${taskId}/teams`, { teamId });
  return response.data;
};

/**
 * Unassign team from task
 * @param {number} taskId - Task ID
 * @param {number} teamId - Team ID
 * @returns {Promise} API response
 */
export const unassignTeamFromTask = async (taskId, teamId) => {
  const response = await api.delete(`/tasks/${taskId}/teams/${teamId}`);
  return response.data;
};

/**
 * Get task statistics
 * @returns {Promise} API response with task stats
 */
export const getTaskStatistics = async () => {
  const response = await api.get('/tasks/statistics');
  return response.data;
};
