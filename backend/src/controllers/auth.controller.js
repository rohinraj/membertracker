import * as authService from '../services/auth.service.js';
import { validationResult } from 'express-validator';

/**
 * Login user
 * POST /api/auth/login
 */
export async function loginController(req, res) {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const { email, password } = req.body;

    // Authenticate user
    const result = await authService.login(email, password);

    res.status(200).json({
      message: 'Login successful',
      user: result.user,
      token: result.token,
    });
  } catch (error) {
    console.error('Login error:', error.message);
    
    // Don't expose detailed error messages for security
    res.status(401).json({
      error: 'Authentication failed',
      message: error.message === 'Invalid email or password' 
        ? error.message 
        : 'Invalid credentials',
    });
  }
}

/**
 * Logout user (client-side token removal)
 * POST /api/auth/logout
 */
export async function logoutController(req, res) {
  try {
    // With JWT, logout is handled on client side by removing token
    // This endpoint exists for consistency and potential future server-side logic
    
    res.status(200).json({
      message: 'Logout successful',
    });
  } catch (error) {
    console.error('Logout error:', error.message);
    res.status(500).json({
      error: 'Logout failed',
      message: 'An error occurred during logout',
    });
  }
}

/**
 * Get current user info
 * GET /api/auth/me
 */
export async function getMeController(req, res) {
  try {
    const userId = req.user.userId;

    const user = await authService.getUserById(userId);

    res.status(200).json({
      user,
    });
  } catch (error) {
    console.error('Get user error:', error.message);
    res.status(404).json({
      error: 'User not found',
      message: error.message,
    });
  }
}

/**
 * Change password
 * POST /api/auth/change-password
 */
export async function changePasswordController(req, res) {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const userId = req.user.userId;
    const { oldPassword, newPassword } = req.body;

    await authService.changePassword(userId, oldPassword, newPassword);

    res.status(200).json({
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error.message);
    res.status(400).json({
      error: 'Password change failed',
      message: error.message,
    });
  }
}

/**
 * Reset password (Admin only)
 * POST /api/auth/reset-password/:userId
 */
export async function resetPasswordController(req, res) {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const userId = parseInt(req.params.userId);
    const { newPassword } = req.body;

    await authService.resetPassword(userId, newPassword);

    res.status(200).json({
      message: 'Password reset successfully',
    });
  } catch (error) {
    console.error('Reset password error:', error.message);
    res.status(400).json({
      error: 'Password reset failed',
      message: error.message,
    });
  }
}
