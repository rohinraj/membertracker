import express from 'express';
import { body, param } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import { requireRole, requireAdminOrOrgLead } from '../middleware/permissions.js';
import * as teamController from '../controllers/team.controller.js';

const router = express.Router();

/**
 * Team Routes
 * All routes require authentication
 * Role-based access control applied per endpoint
 */

// Validation rules
const createTeamValidation = [
  body('name').trim().notEmpty().withMessage('Team name is required'),
  body('captainId').isInt({ min: 1 }).withMessage('Valid captain ID is required'),
];

const updateTeamValidation = [
  param('id').isInt({ min: 1 }).withMessage('Valid team ID is required'),
  body('name').optional().trim().notEmpty().withMessage('Team name cannot be empty'),
  body('captainId').optional().isInt({ min: 1 }).withMessage('Valid captain ID is required'),
];

const addMemberValidation = [
  param('id').isInt({ min: 1 }).withMessage('Valid team ID is required'),
  body('memberId').optional().isInt({ min: 1 }).withMessage('Valid member ID is required'),
  body('memberIds').optional().isArray().withMessage('memberIds must be an array'),
  body('memberIds.*').optional().isInt({ min: 1 }).withMessage('Each member ID must be valid'),
];

const changeCaptainValidation = [
  param('id').isInt({ min: 1 }).withMessage('Valid team ID is required'),
  body('captainId').isInt({ min: 1 }).withMessage('Valid captain ID is required'),
];

/**
 * @route   POST /api/teams
 * @desc    Create a new team
 * @access  Admin, OrgLead
 */
router.post(
  '/',
  authenticate,
  requireAdminOrOrgLead,
  createTeamValidation,
  teamController.createTeamController
);

/**
 * @route   GET /api/teams
 * @desc    Get all teams with filtering and pagination
 * @access  Admin, OrgLead, TeamCaptain (own teams)
 */
router.get(
  '/',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  teamController.getAllTeamsController
);

/**
 * @route   GET /api/teams/statistics
 * @desc    Get team statistics
 * @access  Admin, OrgLead, TeamCaptain
 */
router.get(
  '/statistics',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  teamController.getTeamStatisticsController
);

/**
 * @route   GET /api/teams/:id
 * @desc    Get team by ID with member count
 * @access  Admin, OrgLead, TeamCaptain (same org)
 */
router.get(
  '/:id',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  param('id').isInt({ min: 1 }).withMessage('Valid team ID is required'),
  teamController.getTeamByIdController
);

/**
 * @route   PATCH /api/teams/:id
 * @desc    Update team
 * @access  Admin, OrgLead
 */
router.patch(
  '/:id',
  authenticate,
  requireAdminOrOrgLead,
  updateTeamValidation,
  teamController.updateTeamController
);

/**
 * @route   DELETE /api/teams/:id
 * @desc    Delete team
 * @access  Admin, OrgLead
 */
router.delete(
  '/:id',
  authenticate,
  requireAdminOrOrgLead,
  param('id').isInt({ min: 1 }).withMessage('Valid team ID is required'),
  teamController.deleteTeamController
);

/**
 * @route   GET /api/teams/:id/members
 * @desc    Get all members of a team
 * @access  Admin, OrgLead, TeamCaptain (same org)
 */
router.get(
  '/:id/members',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  param('id').isInt({ min: 1 }).withMessage('Valid team ID is required'),
  teamController.getTeamMembersController
);

/**
 * @route   POST /api/teams/:id/members
 * @desc    Add member(s) to team
 * @access  Admin, OrgLead, TeamCaptain (own team)
 */
router.post(
  '/:id/members',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  addMemberValidation,
  teamController.addTeamMemberController
);

/**
 * @route   DELETE /api/teams/:id/members/:memberId
 * @desc    Remove member from team
 * @access  Admin, OrgLead, TeamCaptain (own team)
 */
router.delete(
  '/:id/members/:memberId',
  authenticate,
  requireRole('Admin', 'OrgLead', 'TeamCaptain'),
  param('id').isInt({ min: 1 }).withMessage('Valid team ID is required'),
  param('memberId').isInt({ min: 1 }).withMessage('Valid member ID is required'),
  teamController.removeTeamMemberController
);

/**
 * @route   PATCH /api/teams/:id/captain
 * @desc    Change team captain
 * @access  Admin, OrgLead
 */
router.patch(
  '/:id/captain',
  authenticate,
  requireAdminOrOrgLead,
  changeCaptainValidation,
  teamController.changeTeamCaptainController
);

export default router;
