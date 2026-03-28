import express from 'express';
import { body, param, query } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import { requireRole, requireAdmin, requireAdminOrOrgLead } from '../middleware/permissions.js';
import * as taskController from '../controllers/task.controller.js';

const router = express.Router();

// All task routes require authentication
router.use(authenticate);

/**
 * POST /api/tasks
 * Create a new task (Admin/OrgLead only)
 */
router.post(
  '/',
  requireAdminOrOrgLead,
  [
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required')
      .isLength({ max: 200 }).withMessage('Title must not exceed 200 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 2000 }).withMessage('Description must not exceed 2000 characters'),
    body('scope')
      .notEmpty().withMessage('Scope is required')
      .isIn(['everyone', 'specific_teams']).withMessage('Scope must be "everyone" or "specific_teams"'),
    body('status')
      .optional()
      .isIn(['pending', 'in_progress', 'completed']).withMessage('Status must be "pending", "in_progress", or "completed"'),
    body('dueDate')
      .optional()
      .isISO8601().withMessage('Due date must be a valid ISO 8601 date'),
    body('teamIds')
      .optional()
      .isArray().withMessage('Team IDs must be an array')
      .custom((value, { req }) => {
        if (req.body.scope === 'specific_teams' && (!value || value.length === 0)) {
          throw new Error('Team IDs are required when scope is "specific_teams"');
        }
        return true;
      }),
    body('teamIds.*')
      .optional()
      .isInt({ min: 1 }).withMessage('Each team ID must be a positive integer')
  ],
  taskController.createTaskController
);

/**
 * GET /api/tasks
 * Get all tasks (role-based filtering)
 */
router.get(
  '/',
  [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('scope')
      .optional()
      .isIn(['everyone', 'specific_teams']).withMessage('Scope must be "everyone" or "specific_teams"'),
    query('status')
      .optional()
      .isIn(['pending', 'in_progress', 'completed']).withMessage('Status must be "pending", "in_progress", or "completed"'),
    query('search')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Search query must not exceed 100 characters'),
    query('createdBy')
      .optional()
      .isInt({ min: 1 }).withMessage('Created by must be a positive integer'),
    query('teamId')
      .optional()
      .isInt({ min: 1 }).withMessage('Team ID must be a positive integer')
  ],
  taskController.getAllTasksController
);

/**
 * GET /api/tasks/statistics
 * Get task statistics (Admin/OrgLead only)
 */
router.get(
  '/statistics',
  requireAdminOrOrgLead,
  taskController.getTaskStatisticsController
);

/**
 * GET /api/tasks/:id
 * Get task by ID
 */
router.get(
  '/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('Task ID must be a positive integer')
  ],
  taskController.getTaskByIdController
);

/**
 * PATCH /api/tasks/:id
 * Update task
 */
router.patch(
  '/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('Task ID must be a positive integer'),
    body('title')
      .optional()
      .trim()
      .notEmpty().withMessage('Title cannot be empty')
      .isLength({ max: 200 }).withMessage('Title must not exceed 200 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 2000 }).withMessage('Description must not exceed 2000 characters'),
    body('scope')
      .optional()
      .isIn(['everyone', 'specific_teams']).withMessage('Scope must be "everyone" or "specific_teams"'),
    body('status')
      .optional()
      .isIn(['pending', 'in_progress', 'completed']).withMessage('Status must be "pending", "in_progress", or "completed"'),
    body('dueDate')
      .optional()
      .isISO8601().withMessage('Due date must be a valid ISO 8601 date')
  ],
  taskController.updateTaskController
);

/**
 * DELETE /api/tasks/:id
 * Delete task (Admin only)
 */
router.delete(
  '/:id',
  requireAdmin,
  [
    param('id').isInt({ min: 1 }).withMessage('Task ID must be a positive integer')
  ],
  taskController.deleteTaskController
);

/**
 * GET /api/tasks/:id/progress
 * Get task progress for all members
 */
router.get(
  '/:id/progress',
  [
    param('id').isInt({ min: 1 }).withMessage('Task ID must be a positive integer'),
    query('status')
      .optional()
      .isIn(['pending', 'in_progress', 'completed']).withMessage('Status must be "pending", "in_progress", or "completed"'),
    query('teamId')
      .optional()
      .isInt({ min: 1 }).withMessage('Team ID must be a positive integer')
  ],
  taskController.getTaskProgressController
);

/**
 * PATCH /api/tasks/:id/progress/:memberId
 * Update member's task progress
 */
router.patch(
  '/:id/progress/:memberId',
  [
    param('id').isInt({ min: 1 }).withMessage('Task ID must be a positive integer'),
    param('memberId').isInt({ min: 1 }).withMessage('Member ID must be a positive integer'),
    body('status')
      .optional()
      .isIn(['pending', 'in_progress', 'completed']).withMessage('Status must be "pending", "in_progress", or "completed"'),
    body('notes')
      .optional()
      .trim()
      .isLength({ max: 1000 }).withMessage('Notes must not exceed 1000 characters')
  ],
  taskController.updateMemberProgressController
);

/**
 * GET /api/members/:memberId/tasks
 * Get all tasks for a member
 */
router.get(
  '/members/:memberId/tasks',
  [
    param('memberId').isInt({ min: 1 }).withMessage('Member ID must be a positive integer'),
    query('status')
      .optional()
      .isIn(['pending', 'in_progress', 'completed']).withMessage('Status must be "pending", "in_progress", or "completed"')
  ],
  taskController.getMemberTasksController
);

/**
 * POST /api/tasks/:id/teams
 * Assign team to task (Admin/OrgLead only)
 */
router.post(
  '/:id/teams',
  requireAdminOrOrgLead,
  [
    param('id').isInt({ min: 1 }).withMessage('Task ID must be a positive integer'),
    body('teamId')
      .notEmpty().withMessage('Team ID is required')
      .isInt({ min: 1 }).withMessage('Team ID must be a positive integer')
  ],
  taskController.assignTeamController
);

/**
 * DELETE /api/tasks/:id/teams/:teamId
 * Unassign team from task (Admin/OrgLead only)
 */
router.delete(
  '/:id/teams/:teamId',
  requireAdminOrOrgLead,
  [
    param('id').isInt({ min: 1 }).withMessage('Task ID must be a positive integer'),
    param('teamId').isInt({ min: 1 }).withMessage('Team ID must be a positive integer')
  ],
  taskController.unassignTeamController
);

export default router;
