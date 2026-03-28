import { query, getClient } from '../config/database.js';

/**
 * Task Service
 * Handles CRUD operations for tasks and auto-population of task_progress
 */

/**
 * Create a new task
 * @param {Object} taskData - Task data
 * @param {string} taskData.title - Task title
 * @param {string} taskData.description - Task description
 * @param {number} taskData.orgId - Organization ID
 * @param {number} taskData.createdBy - User ID who created the task
 * @param {string} taskData.scope - Task scope: 'everyone' or 'specific_teams'
 * @param {string} [taskData.status] - Task status (default: 'pending')
 * @param {Date} [taskData.dueDate] - Due date
 * @param {Array<number>} [taskData.teamIds] - Team IDs if scope is 'specific_teams'
 * @returns {Promise<Object>} Created task with assigned teams
 */
export async function createTask(taskData) {
  const { title, description, orgId, createdBy, scope, status = 'pending', dueDate, teamIds } = taskData;

  const client = await getClient();

  try {
    await client.query('BEGIN');

    // Create the task
    const taskResult = await client.query(
      `INSERT INTO tasks (title, description, org_id, created_by, scope, status, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, title, description, org_id, created_by, scope, status, due_date, created_at, updated_at`,
      [title, description, orgId, createdBy, scope, status, dueDate || null]
    );

    const task = taskResult.rows[0];

    // If scope is 'specific_teams', assign teams
    if (scope === 'specific_teams' && teamIds && teamIds.length > 0) {
      for (const teamId of teamIds) {
        await client.query(
          `INSERT INTO task_assignments (task_id, team_id)
           VALUES ($1, $2)`,
          [task.id, teamId]
        );
      }

      // Get member IDs from assigned teams
      const membersResult = await client.query(
        `SELECT DISTINCT m.id
         FROM members m
         INNER JOIN team_members tm ON m.id = tm.member_id
         WHERE tm.team_id = ANY($1)`,
        [teamIds]
      );

      // Auto-create task_progress for members in assigned teams
      for (const row of membersResult.rows) {
        await client.query(
          `INSERT INTO task_progress (task_id, member_id, status, updated_by)
           VALUES ($1, $2, 'pending', $3)`,
          [task.id, row.id, createdBy]
        );
      }
    } else if (scope === 'everyone') {
      // Auto-create task_progress for ALL members in the organization
      const membersResult = await client.query(
        `SELECT id FROM members WHERE org_id = $1`,
        [orgId]
      );

      for (const row of membersResult.rows) {
        await client.query(
          `INSERT INTO task_progress (task_id, member_id, status, updated_by)
           VALUES ($1, $2, 'pending', $3)`,
          [task.id, row.id, createdBy]
        );
      }
    }

    await client.query('COMMIT');

    // Get task with assigned teams
    const assignedTeams = await getTaskAssignedTeams(task.id);
    task.assigned_teams = assignedTeams;

    return task;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get all tasks with optional filtering and pagination
 * @param {Object} options - Query options
 * @param {number} [options.orgId] - Filter by organization ID
 * @param {number} [options.createdBy] - Filter by creator
 * @param {string} [options.scope] - Filter by scope
 * @param {string} [options.status] - Filter by status
 * @param {string} [options.search] - Search in title and description
 * @param {Array<number>} [options.teamIds] - Filter by team assignments
 * @param {number} [options.limit=50] - Results per page
 * @param {number} [options.offset=0] - Pagination offset
 * @returns {Promise<Object>} Tasks array and total count
 */
export async function getAllTasks(options = {}) {
  const { orgId, createdBy, scope, status, search, teamIds, limit = 50, offset = 0 } = options;

  let whereClause = 'WHERE 1=1';
  const params = [];
  let paramIndex = 1;
  let joinClause = '';

  if (orgId) {
    whereClause += ` AND t.org_id = $${paramIndex}`;
    params.push(orgId);
    paramIndex++;
  }

  if (createdBy) {
    whereClause += ` AND t.created_by = $${paramIndex}`;
    params.push(createdBy);
    paramIndex++;
  }

  if (scope) {
    whereClause += ` AND t.scope = $${paramIndex}`;
    params.push(scope);
    paramIndex++;
  }

  if (status) {
    whereClause += ` AND t.status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  if (search) {
    whereClause += ` AND (t.title ILIKE $${paramIndex} OR t.description ILIKE $${paramIndex})`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  if (teamIds && teamIds.length > 0) {
    joinClause = `INNER JOIN task_assignments ta ON t.id = ta.task_id`;
    whereClause += ` AND ta.team_id = ANY($${paramIndex})`;
    params.push(teamIds);
    paramIndex++;
  }

  // Get total count
  const countResult = await query(
    `SELECT COUNT(DISTINCT t.id) FROM tasks t ${joinClause} ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count);

  // Get tasks with creator info
  const tasksResult = await query(
    `SELECT DISTINCT t.id, t.title, t.description, t.org_id, t.created_by, t.scope, t.status, 
            t.due_date, t.created_at, t.updated_at,
            u.full_name as creator_name, u.email as creator_email
     FROM tasks t
     LEFT JOIN users u ON t.created_by = u.id
     ${joinClause}
     ${whereClause}
     ORDER BY t.created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...params, limit, offset]
  );

  // Get assigned teams for each task
  for (const task of tasksResult.rows) {
    task.assigned_teams = await getTaskAssignedTeams(task.id);
  }

  return {
    tasks: tasksResult.rows,
    total,
    limit,
    offset,
    pages: Math.ceil(total / limit),
  };
}

/**
 * Get task by ID
 * @param {number} taskId - Task ID
 * @returns {Promise<Object|null>} Task object or null if not found
 */
export async function getTaskById(taskId) {
  const result = await query(
    `SELECT t.id, t.title, t.description, t.org_id, t.created_by, t.scope, t.status, 
            t.due_date, t.created_at, t.updated_at,
            u.full_name as creator_name, u.email as creator_email
     FROM tasks t
     LEFT JOIN users u ON t.created_by = u.id
     WHERE t.id = $1`,
    [taskId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const task = result.rows[0];
  task.assigned_teams = await getTaskAssignedTeams(taskId);

  return task;
}

/**
 * Update task
 * @param {number} taskId - Task ID
 * @param {Object} updates - Fields to update
 * @param {string} [updates.title] - Task title
 * @param {string} [updates.description] - Task description
 * @param {string} [updates.scope] - Task scope
 * @param {string} [updates.status] - Task status
 * @param {Date} [updates.dueDate] - Due date
 * @returns {Promise<Object|null>} Updated task or null if not found
 */
export async function updateTask(taskId, updates) {
  const allowedFields = ['title', 'description', 'scope', 'status', 'dueDate'];
  const dbFieldMap = {
    title: 'title',
    description: 'description',
    scope: 'scope',
    status: 'status',
    dueDate: 'due_date',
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
    return getTaskById(taskId);
  }

  updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
  params.push(taskId);

  const result = await query(
    `UPDATE tasks
     SET ${updateFields.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING id, title, description, org_id, created_by, scope, status, due_date, created_at, updated_at`,
    params
  );

  if (result.rows.length === 0) {
    return null;
  }

  const task = result.rows[0];
  task.assigned_teams = await getTaskAssignedTeams(taskId);

  return task;
}

/**
 * Delete task
 * @param {number} taskId - Task ID
 * @returns {Promise<boolean>} True if deleted, false if not found
 */
export async function deleteTask(taskId) {
  // This will cascade delete task_assignments and task_progress
  const result = await query(
    `DELETE FROM tasks WHERE id = $1 RETURNING id`,
    [taskId]
  );

  return result.rows.length > 0;
}

/**
 * Get assigned teams for a task
 * @param {number} taskId - Task ID
 * @returns {Promise<Array>} Array of assigned teams
 */
export async function getTaskAssignedTeams(taskId) {
  const result = await query(
    `SELECT t.id, t.name, t.captain_id, ta.created_at as assigned_at
     FROM teams t
     INNER JOIN task_assignments ta ON t.id = ta.team_id
     WHERE ta.task_id = $1
     ORDER BY ta.created_at`,
    [taskId]
  );

  return result.rows;
}

/**
 * Assign team to task
 * @param {number} taskId - Task ID
 * @param {number} teamId - Team ID
 * @param {number} createdBy - User ID assigning the team
 * @returns {Promise<Object>} Assignment record
 */
export async function assignTeamToTask(taskId, teamId, createdBy) {
  const client = await getClient();

  try {
    await client.query('BEGIN');

    // Create assignment
    const result = await client.query(
      `INSERT INTO task_assignments (task_id, team_id)
       VALUES ($1, $2)
       ON CONFLICT (task_id, team_id) DO NOTHING
       RETURNING id, task_id, team_id, created_at`,
      [taskId, teamId]
    );

    if (result.rows.length === 0) {
      throw new Error('Team is already assigned to this task');
    }

    // Get members of the team who don't have task_progress yet
    const membersResult = await client.query(
      `SELECT m.id
       FROM members m
       INNER JOIN team_members tm ON m.id = tm.member_id
       WHERE tm.team_id = $1
       AND m.id NOT IN (
         SELECT member_id FROM task_progress WHERE task_id = $2
       )`,
      [teamId, taskId]
    );

    // Create task_progress for new members
    for (const row of membersResult.rows) {
      await client.query(
        `INSERT INTO task_progress (task_id, member_id, status, updated_by)
         VALUES ($1, $2, 'pending', $3)`,
        [taskId, row.id, createdBy]
      );
    }

    await client.query('COMMIT');

    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Unassign team from task
 * @param {number} taskId - Task ID
 * @param {number} teamId - Team ID
 * @returns {Promise<boolean>} True if unassigned, false if not found
 */
export async function unassignTeamFromTask(taskId, teamId) {
  const result = await query(
    `DELETE FROM task_assignments
     WHERE task_id = $1 AND team_id = $2
     RETURNING id`,
    [taskId, teamId]
  );

  return result.rows.length > 0;
}

/**
 * Get task statistics
 * @param {number} orgId - Organization ID
 * @returns {Promise<Object>} Task statistics
 */
export async function getTaskStatistics(orgId) {
  const result = await query(
    `SELECT 
       COUNT(*) as total_tasks,
       COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_tasks,
       COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tasks,
       COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
       COUNT(CASE WHEN due_date < CURRENT_DATE AND status != 'completed' THEN 1 END) as overdue_tasks
     FROM tasks
     WHERE org_id = $1`,
    [orgId]
  );

  return result.rows[0];
}

/**
 * Get tasks by team captain
 * @param {number} captainId - Captain user ID
 * @param {number} orgId - Organization ID
 * @returns {Promise<Array>} Array of tasks for the captain's teams
 */
export async function getTasksByCaptain(captainId, orgId) {
  const result = await query(
    `SELECT DISTINCT t.id, t.title, t.description, t.scope, t.status, t.due_date, t.created_at,
            u.full_name as creator_name
     FROM tasks t
     LEFT JOIN users u ON t.created_by = u.id
     LEFT JOIN task_assignments ta ON t.id = ta.task_id
     LEFT JOIN teams team ON ta.team_id = team.id
     WHERE t.org_id = $1
     AND (
       t.scope = 'everyone' 
       OR team.captain_id = $2
     )
     ORDER BY t.created_at DESC`,
    [orgId, captainId]
  );

  // Get assigned teams for each task
  for (const task of result.rows) {
    task.assigned_teams = await getTaskAssignedTeams(task.id);
  }

  return result.rows;
}
