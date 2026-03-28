import express from 'express';
import { body, param } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import { requireRole, requireAdminOrOrgLead } from '../middleware/permissions.js';
import { uploadIdCard, handleMulterError } from '../middleware/upload.js';
import * as memberController from '../controllers/member.controller.js';

const router = express.Router();

/**
 * Member Routes
 * All routes require authentication
 * Role-based access control applied per endpoint
 */

// Validation rules
const createMemberValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('fullName').trim().notEmpty().withMessage('Full name is required'),
  body('orgEmpId')
    .trim()
    .notEmpty()
    .withMessage('Organization employee ID is required')
    .matches(/^[A-Z0-9]+$/i)
    .withMessage('Organization employee ID must contain only letters and numbers'),
  body('phone').optional({ nullable: true, checkFalsy: true }).isMobilePhone().withMessage('Valid phone number is required'),
];

const updateMemberValidation = [
  param('id').isInt({ min: 1 }).withMessage('Valid member ID is required'),
  body('fullName').optional().trim().notEmpty().withMessage('Full name cannot be empty'),
  body('orgEmpId')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Organization employee ID cannot be empty')
    .matches(/^[A-Z0-9]+$/i)
    .withMessage('Organization employee ID must contain only letters and numbers'),
  body('phone').optional({ nullable: true, checkFalsy: true }).isMobilePhone().withMessage('Valid phone number is required'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('idCardInfo').optional().isObject().withMessage('ID card info must be a valid JSON object'),
];

/**
 * @route   POST /api/members
 * @desc    Create a new member
 * @access  Admin, OrgLead
 */
router.post(
  '/',
  authenticate,
  requireAdminOrOrgLead,
  createMemberValidation,
  memberController.createMemberController
);

/**
 * @route   GET /api/members
 * @desc    Get all members with filtering and pagination
 * @access  Admin, OrgLead, TeamCaptain (own teams only)
 */
router.get(
  '/',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  memberController.getAllMembersController
);

/**
 * @route   GET /api/members/statistics
 * @desc    Get member statistics
 * @access  Admin, OrgLead, TeamCaptain
 */
router.get(
  '/statistics',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  memberController.getMemberStatisticsController
);

/**
 * @route   GET /api/members/:id
 * @desc    Get member by ID
 * @access  Admin, OrgLead, TeamCaptain (same org)
 */
router.get(
  '/:id',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  param('id').isInt({ min: 1 }).withMessage('Valid member ID is required'),
  memberController.getMemberByIdController
);

/**
 * @route   PATCH /api/members/:id
 * @desc    Update member
 * @access  Admin, OrgLead, TeamCaptain (own team members)
 */
router.patch(
  '/:id',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  updateMemberValidation,
  memberController.updateMemberController
);

/**
 * @route   DELETE /api/members/:id
 * @desc    Delete member
 * @access  Admin, OrgLead
 */
router.delete(
  '/:id',
  authenticate,
  requireAdminOrOrgLead,
  param('id').isInt({ min: 1 }).withMessage('Valid member ID is required'),
  memberController.deleteMemberController
);

/**
 * @route   POST /api/members/:id/upload-id-card
 * @desc    Upload ID card image for member
 * @access  Admin, OrgLead, TeamCaptain
 */
router.post(
  '/:id/upload-id-card',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  param('id').isInt({ min: 1 }).withMessage('Valid member ID is required'),
  uploadIdCard.single('idCard'),
  handleMulterError,
  memberController.uploadIdCardController
);

/**
 * @route   GET /api/members/:id/teams
 * @desc    Get teams for a member
 * @access  Admin, OrgLead, TeamCaptain
 */
router.get(
  '/:id/teams',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  param('id').isInt({ min: 1 }).withMessage('Valid member ID is required'),
  memberController.getMemberTeamsController
);

export default router;
