import bcrypt from 'bcrypt';
import { query, getClient } from '../config/database.js';

/**
 * User Service
 * Handles CRUD operations for system users (Admin, OrgLead, TeamCaptain, Member)
 */

/**
 * Create a new user
 * @param {Object} userData - User data
 * @param {string} userData.email - User email
 * @param {string} userData.password - Plain text password
 * @param {string} userData.fullName - User's full name
 * @param {string} userData.orgEmpId - Organization employee ID (alphanumeric)
 * @param {string} userData.role - User role (Admin, OrgLead, TeamCaptain, Member)
 * @param {number} userData.orgId - Organization ID
 * @param {string} [userData.phone] - Phone number (optional)
 * @returns {Promise<Object>} Created user (without password)
 */
export async function createUser(userData) {
  const { email, password, fullName, orgEmpId, role, orgId, phone } = userData;

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  const result = await query(
    `INSERT INTO users (email, password_hash, full_name, org_emp_id, role, org_id, phone)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, email, full_name, org_emp_id, role, org_id, phone, created_at, updated_at`,
    [email, passwordHash, fullName, orgEmpId, role, orgId, phone]
  );

  return result.rows[0];
}

/**
 * Get all users with optional filtering and pagination
 * @param {Object} options - Query options
 * @param {number} [options.orgId] - Filter by organization ID
 * @param {string} [options.role] - Filter by role
 * @param {string} [options.search] - Search in name, email, org_emp_id
 * @param {number} [options.limit=50] - Results per page
 * @param {number} [options.offset=0] - Pagination offset
 * @returns {Promise<Object>} Users array and total count
 */
export async function getAllUsers(options = {}) {
  const { orgId, role, search, limit = 50, offset = 0 } = options;

  let whereClause = 'WHERE 1=1';
  const params = [];
  let paramIndex = 1;

  if (orgId) {
    whereClause += ` AND org_id = $${paramIndex}`;
    params.push(orgId);
    paramIndex++;
  }

  if (role) {
    whereClause += ` AND role = $${paramIndex}`;
    params.push(role);
    paramIndex++;
  }

  if (search) {
    whereClause += ` AND (full_name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR org_emp_id ILIKE $${paramIndex})`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  // Get total count
  const countResult = await query(
    `SELECT COUNT(*) FROM users ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count);

  // Get users
  const usersResult = await query(
    `SELECT id, email, full_name, org_emp_id, role, org_id, phone, created_at, updated_at
     FROM users
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...params, limit, offset]
  );

  return {
    users: usersResult.rows,
    total,
    limit,
    offset,
    pages: Math.ceil(total / limit),
  };
}

/**
 * Get user by ID
 * @param {number} userId - User ID
 * @returns {Promise<Object|null>} User object or null if not found
 */
export async function getUserById(userId) {
  const result = await query(
    `SELECT id, email, full_name, org_emp_id, role, org_id, phone, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  return result.rows[0] || null;
}

/**
 * Get user by email
 * @param {string} email - User email
 * @returns {Promise<Object|null>} User object or null if not found
 */
export async function getUserByEmail(email) {
  const result = await query(
    `SELECT id, email, full_name, org_emp_id, role, org_id, phone, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] || null;
}

/**
 * Update user
 * @param {number} userId - User ID
 * @param {Object} updates - Fields to update
 * @param {string} [updates.fullName] - Full name
 * @param {string} [updates.orgEmpId] - Organization employee ID
 * @param {string} [updates.role] - Role
 * @param {string} [updates.phone] - Phone number
 * @param {string} [updates.email] - Email
 * @returns {Promise<Object|null>} Updated user or null if not found
 */
export async function updateUser(userId, updates) {
  const allowedFields = ['fullName', 'orgEmpId', 'role', 'phone', 'email'];
  const dbFieldMap = {
    fullName: 'full_name',
    orgEmpId: 'org_emp_id',
    role: 'role',
    phone: 'phone',
    email: 'email',
  };

  const updateFields = [];
  const params = [];
  let paramIndex = 1;

  for (const [key, value] of Object.entries(updates)) {
    if (allowedFields.includes(key) && value !== undefined) {
      updateFields.push(`${dbFieldMap[key]} = $${paramIndex}`);
      params.push(value);
      paramIndex++;
    }
  }

  if (updateFields.length === 0) {
    // No valid fields to update, just return current user
    return getUserById(userId);
  }

  updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
  params.push(userId);

  const result = await query(
    `UPDATE users
     SET ${updateFields.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING id, email, full_name, org_emp_id, role, org_id, phone, created_at, updated_at`,
    params
  );

  return result.rows[0] || null;
}

/**
 * Delete user
 * @param {number} userId - User ID
 * @returns {Promise<boolean>} True if deleted, false if not found
 */
export async function deleteUser(userId) {
  const result = await query(
    `DELETE FROM users WHERE id = $1 RETURNING id`,
    [userId]
  );

  return result.rows.length > 0;
}

/**
 * Get users by role
 * @param {string} role - Role to filter by
 * @param {number} [orgId] - Optional organization ID filter
 * @returns {Promise<Array>} Array of users
 */
export async function getUsersByRole(role, orgId = null) {
  let queryText = `
    SELECT id, email, full_name, org_emp_id, role, org_id, phone, created_at, updated_at
    FROM users
    WHERE role = $1
  `;
  const params = [role];

  if (orgId) {
    queryText += ` AND org_id = $2`;
    params.push(orgId);
  }

  queryText += ` ORDER BY full_name`;

  const result = await query(queryText, params);
  return result.rows;
}

/**
 * Check if email already exists
 * @param {string} email - Email to check
 * @param {number} [excludeUserId] - User ID to exclude (for updates)
 * @returns {Promise<boolean>} True if email exists
 */
export async function emailExists(email, excludeUserId = null) {
  let queryText = `SELECT id FROM users WHERE email = $1`;
  const params = [email];

  if (excludeUserId) {
    queryText += ` AND id != $2`;
    params.push(excludeUserId);
  }

  const result = await query(queryText, params);
  return result.rows.length > 0;
}

/**
 * Check if org_emp_id already exists
 * @param {string} orgEmpId - Org employee ID to check
 * @param {number} [excludeUserId] - User ID to exclude (for updates)
 * @returns {Promise<boolean>} True if org_emp_id exists
 */
export async function orgEmpIdExists(orgEmpId, excludeUserId = null) {
  let queryText = `SELECT id FROM users WHERE org_emp_id = $1`;
  const params = [orgEmpId];

  if (excludeUserId) {
    queryText += ` AND id != $2`;
    params.push(excludeUserId);
  }

  const result = await query(queryText, params);
  return result.rows.length > 0;
}
