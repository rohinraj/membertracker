import { validationResult } from 'express-validator';
import * as userService from '../services/user.service.js';

/**
 * User Controller
 * Handles HTTP requests for user management
 */

/**
 * Create a new user
 * POST /api/users
 */
export async function createUserController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const { email, password, fullName, orgEmpId, role, phone } = req.body;

    // Check if email already exists
    const emailTaken = await userService.emailExists(email);
    if (emailTaken) {
      return res.status(409).json({
        error: 'Email already exists',
        message: 'A user with this email already exists.',
      });
    }

    // Check if org_emp_id already exists
    const orgEmpIdTaken = await userService.orgEmpIdExists(orgEmpId);
    if (orgEmpIdTaken) {
      return res.status(409).json({
        error: 'Organization Employee ID already exists',
        message: 'This employee ID is already in use.',
      });
    }

    // Use the authenticated user's org_id
    const orgId = req.user.orgId;

    const user = await userService.createUser({
      email,
      password,
      fullName,
      orgEmpId,
      role,
      orgId,
      phone,
    });

    res.status(201).json({
      message: 'User created successfully',
      user,
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      error: 'Failed to create user',
      message: error.message,
    });
  }
}

/**
 * Get all users with filtering and pagination
 * GET /api/users
 */
export async function getAllUsersController(req, res) {
  try {
    const { role, search, limit, offset } = req.query;

    const options = {
      orgId: req.user.orgId, // Filter by authenticated user's organization
      role,
      search,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    };

    const result = await userService.getAllUsers(options);

    res.status(200).json(result);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Failed to retrieve users',
      message: error.message,
    });
  }
}

/**
 * Get user by ID
 * GET /api/users/:id
 */
export async function getUserByIdController(req, res) {
  try {
    const userId = parseInt(req.params.id);

    const user = await userService.getUserById(userId);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'No user found with this ID.',
      });
    }

    // Check if user belongs to the same organization
    if (req.user.role !== 'Admin' && user.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view this user.',
      });
    }

    res.status(200).json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to retrieve user',
      message: error.message,
    });
  }
}

/**
 * Update user
 * PATCH /api/users/:id
 */
export async function updateUserController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const userId = parseInt(req.params.id);
    const { fullName, orgEmpId, role, phone, email } = req.body;

    // Get existing user
    const existingUser = await userService.getUserById(userId);
    if (!existingUser) {
      return res.status(404).json({
        error: 'User not found',
        message: 'No user found with this ID.',
      });
    }

    // Check if user belongs to the same organization
    if (req.user.role !== 'Admin' && existingUser.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to update this user.',
      });
    }

    // Check email uniqueness if email is being changed
    if (email && email !== existingUser.email) {
      const emailTaken = await userService.emailExists(email, userId);
      if (emailTaken) {
        return res.status(409).json({
          error: 'Email already exists',
          message: 'A user with this email already exists.',
        });
      }
    }

    // Check org_emp_id uniqueness if it's being changed
    if (orgEmpId && orgEmpId !== existingUser.org_emp_id) {
      const orgEmpIdTaken = await userService.orgEmpIdExists(orgEmpId, userId);
      if (orgEmpIdTaken) {
        return res.status(409).json({
          error: 'Organization Employee ID already exists',
          message: 'This employee ID is already in use.',
        });
      }
    }

    const updates = { fullName, orgEmpId, role, phone, email };
    const updatedUser = await userService.updateUser(userId, updates);

    res.status(200).json({
      message: 'User updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Failed to update user',
      message: error.message,
    });
  }
}

/**
 * Delete user
 * DELETE /api/users/:id
 */
export async function deleteUserController(req, res) {
  try {
    const userId = parseInt(req.params.id);

    // Prevent self-deletion
    if (userId === req.user.userId) {
      return res.status(400).json({
        error: 'Cannot delete yourself',
        message: 'You cannot delete your own user account.',
      });
    }

    // Get existing user to check organization
    const existingUser = await userService.getUserById(userId);
    if (!existingUser) {
      return res.status(404).json({
        error: 'User not found',
        message: 'No user found with this ID.',
      });
    }

    // Check if user belongs to the same organization (Admin can delete across orgs)
    if (req.user.role !== 'Admin' && existingUser.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to delete this user.',
      });
    }

    const deleted = await userService.deleteUser(userId);

    if (!deleted) {
      return res.status(404).json({
        error: 'User not found',
        message: 'No user found with this ID.',
      });
    }

    res.status(200).json({
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    
    // Handle foreign key constraint violations
    if (error.code === '23503') {
      return res.status(400).json({
        error: 'Cannot delete user',
        message: 'This user is referenced by other records (teams, tasks, etc.) and cannot be deleted.',
      });
    }

    res.status(500).json({
      error: 'Failed to delete user',
      message: error.message,
    });
  }
}

/**
 * Get users by role
 * GET /api/users/by-role/:role
 */
export async function getUsersByRoleController(req, res) {
  try {
    const { role } = req.params;

    const users = await userService.getUsersByRole(role, req.user.orgId);

    res.status(200).json({ users });
  } catch (error) {
    console.error('Get users by role error:', error);
    res.status(500).json({
      error: 'Failed to retrieve users',
      message: error.message,
    });
  }
}
