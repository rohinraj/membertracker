import bcrypt from 'bcrypt';
import { query } from '../config/database.js';
import { signToken } from '../utils/jwt.js';

/**
 * Login user with email and password
 * @param {string} email - User email
 * @param {string} password - User password (plain text)
 * @returns {Promise<Object>} User data and JWT token
 */
export async function login(email, password) {
  try {
    // Find user by email
    const result = await query(
      'SELECT id, email, password_hash, full_name, role, org_id, org_emp_id FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('Invalid email or password');
    }

    const user = result.rows[0];

    // Compare password with hashed password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Generate JWT token
    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      orgId: user.org_id,
    });

    // Return user data (without password hash) and token
    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        orgId: user.org_id,
        orgEmpId: user.org_emp_id,
      },
      token,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Get user by ID
 * @param {number} userId - User ID
 * @returns {Promise<Object>} User data
 */
export async function getUserById(userId) {
  try {
    const result = await query(
      'SELECT id, email, full_name, role, org_id, org_emp_id, phone, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    const user = result.rows[0];

    return {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      orgId: user.org_id,
      orgEmpId: user.org_emp_id,
      phone: user.phone,
      createdAt: user.created_at,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Change user password
 * @param {number} userId - User ID
 * @param {string} oldPassword - Current password
 * @param {string} newPassword - New password
 * @returns {Promise<boolean>} Success status
 */
export async function changePassword(userId, oldPassword, newPassword) {
  try {
    // Get current password hash
    const result = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    const { password_hash } = result.rows[0];

    // Verify old password
    const isPasswordValid = await bcrypt.compare(oldPassword, password_hash);

    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const saltRounds = 10;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    await query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newPasswordHash, userId]
    );

    return true;
  } catch (error) {
    throw error;
  }
}

/**
 * Reset password (admin only)
 * @param {number} userId - User ID
 * @param {string} newPassword - New password
 * @returns {Promise<boolean>} Success status
 */
export async function resetPassword(userId, newPassword) {
  try {
    // Hash new password
    const saltRounds = 10;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    const result = await query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id',
      [newPasswordHash, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    return true;
  } catch (error) {
    throw error;
  }
}
