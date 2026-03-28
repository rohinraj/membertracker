import express from 'express';
import { body, param } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import { requireRole, requireAdmin, requireAdminOrOrgLead } from '../middleware/permissions.js';
import * as userController from '../controllers/user.controller.js';

const router = express.Router();

/**
 * User Routes
 * All routes require authentication
 * Role-based access control applied per endpoint
 */

// Validation rules
const createUserValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number'),
  body('fullName').trim().notEmpty().withMessage('Full name is required'),
  body('orgEmpId')
    .trim()
    .notEmpty()
    .withMessage('Organization employee ID is required')
    .matches(/^[A-Z0-9]+$/i)
    .withMessage('Organization employee ID must contain only letters and numbers'),
  body('role')
    .isIn(['Admin', 'OrgLead', 'TeamCaptain', 'Member'])
    .withMessage('Role must be one of: Admin, OrgLead, TeamCaptain, Member'),
  body('phone').optional({ nullable: true, checkFalsy: true }).isMobilePhone().withMessage('Valid phone number is required'),
];

const updateUserValidation = [
  param('id').isInt({ min: 1 }).withMessage('Valid user ID is required'),
  body('fullName').optional().trim().notEmpty().withMessage('Full name cannot be empty'),
  body('orgEmpId')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Organization employee ID cannot be empty')
    .matches(/^[A-Z0-9]+$/i)
    .withMessage('Organization employee ID must contain only letters and numbers'),
  body('role')
    .optional()
    .isIn(['Admin', 'OrgLead', 'TeamCaptain', 'Member'])
    .withMessage('Role must be one of: Admin, OrgLead, TeamCaptain, Member'),
  body('phone').optional({ nullable: true, checkFalsy: true }).isMobilePhone().withMessage('Valid phone number is required'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Valid email is required'),
];

/**
 * @route   POST /api/users
 * @desc    Create a new user
 * @access  Admin, OrgLead
 */
router.post(
  '/',
  authenticate,
  requireAdminOrOrgLead,
  createUserValidation,
  userController.createUserController
);

/**
 * @route   GET /api/users
 * @desc    Get all users with filtering and pagination
 * @access  Admin, OrgLead, TeamCaptain
 */
router.get(
  '/',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  userController.getAllUsersController
);

/**
 * @route   GET /api/users/by-role/:role
 * @desc    Get users by role
 * @access  Admin, OrgLead
 */
router.get(
  '/by-role/:role',
  authenticate,
  requireAdminOrOrgLead,
  param('role')
    .isIn(['Admin', 'OrgLead', 'TeamCaptain', 'Member'])
    .withMessage('Invalid role'),
  userController.getUsersByRoleController
);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Admin, OrgLead, TeamCaptain (same org)
 */
router.get(
  '/:id',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  param('id').isInt({ min: 1 }).withMessage('Valid user ID is required'),
  userController.getUserByIdController
);

/**
 * @route   PATCH /api/users/:id
 * @desc    Update user
 * @access  Admin (all fields), OrgLead (limited fields)
 */
router.patch(
  '/:id',
  authenticate,
  requireAdminOrOrgLead,
  updateUserValidation,
  userController.updateUserController
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user
 * @access  Admin only
 */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  param('id').isInt({ min: 1 }).withMessage('Valid user ID is required'),
  userController.deleteUserController
);

export default router;
