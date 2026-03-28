import { query, getClient } from '../config/database.js';

/**
 * Task Progress Service
 * Handles member-level task progress tracking
 */

/**
 * Get all task progress for a task
 * @param {number} taskId - Task ID
 * @param {Object} [options] - Query options
 * @param {string} [options.status] - Filter by status
 * @param {number} [options.teamId] - Filter by team membership
 * @returns {Promise<Array>} Array of task progress records with member info
 */
export async function getTaskProgress(taskId, options = {}) {
  const { status, teamId } = options;

  let whereClause = 'WHERE tp.task_id = $1';
  const params = [taskId];
  let paramIndex = 2;
  let joinClause = '';

  if (status) {
    whereClause += ` AND tp.status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  if (teamId) {
    joinClause = `INNER JOIN team_members tm ON m.id = tm.member_id AND tm.team_id = $${paramIndex}`;
    params.push(teamId);
    paramIndex++;
  }

  const result = await query(
    `SELECT tp.id, tp.task_id, tp.member_id, tp.status, tp.notes, tp.updated_by,
            tp.created_at, tp.updated_at,
            m.full_name as member_name, m.email as member_email, m.org_emp_id,
            u.full_name as updater_name
     FROM task_progress tp
     INNER JOIN members m ON tp.member_id = m.id
     LEFT JOIN users u ON tp.updated_by = u.id
     ${joinClause}
     ${whereClause}
     ORDER BY m.full_name`,
    params
  );

  return result.rows;
}

/**
 * Get task progress for a specific member
 * @param {number} taskId - Task ID
 * @param {number} memberId - Member ID
 * @returns {Promise<Object|null>} Task progress or null if not found
 */
export async function getMemberTaskProgress(taskId, memberId) {
  const result = await query(
    `SELECT tp.id, tp.task_id, tp.member_id, tp.status, tp.notes, tp.updated_by,
            tp.created_at, tp.updated_at,
            m.full_name as member_name, m.email as member_email, m.org_emp_id,
            u.full_name as updater_name
     FROM task_progress tp
     INNER JOIN members m ON tp.member_id = m.id
     LEFT JOIN users u ON tp.updated_by = u.id
     WHERE tp.task_id = $1 AND tp.member_id = $2`,
    [taskId, memberId]
  );

  return result.rows[0] || null;
}

/**
 * Update member task progress
 * @param {number} taskId - Task ID
 * @param {number} memberId - Member ID
 * @param {Object} updates - Progress updates
 * @param {string} [updates.status] - New status (pending, in_progress, completed)
 * @param {string} [updates.notes] - Progress notes
 * @param {number} updates.updatedBy - User ID making the update
 * @returns {Promise<Object|null>} Updated progress or null if not found
 */
export async function updateTaskProgress(taskId, memberId, updates) {
  const { status, notes, updatedBy } = updates;

  const updateFields = [];
  const params = [];
  let paramIndex = 1;

  if (status !== undefined) {
    updateFields.push(`status = $${paramIndex}`);
    params.push(status);
    paramIndex++;
  }

  if (notes !== undefined) {
    updateFields.push(`notes = $${paramIndex}`);
    params.push(notes);
    paramIndex++;
  }

  if (updatedBy !== undefined) {
    updateFields.push(`updated_by = $${paramIndex}`);
    params.push(updatedBy);
    paramIndex++;
  }

  if (updateFields.length === 0) {
    return getMemberTaskProgress(taskId, memberId);
  }

  updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
  params.push(taskId);
  params.push(memberId);

  const result = await query(
    `UPDATE task_progress
     SET ${updateFields.join(', ')}
     WHERE task_id = $${paramIndex} AND member_id = $${paramIndex + 1}
     RETURNING id, task_id, member_id, status, notes, updated_by, created_at, updated_at`,
    params
  );

  if (result.rows.length === 0) {
    return null;
  }

  // Get full progress with member info
  return getMemberTaskProgress(taskId, memberId);
}

/**
 * Get all tasks for a member
 * @param {number} memberId - Member ID
 * @param {Object} [options] - Query options
 * @param {string} [options.status] - Filter by progress status
 * @returns {Promise<Array>} Array of tasks with progress info
 */
export async function getMemberTasks(memberId, options = {}) {
  const { status } = options;

  let whereClause = 'WHERE tp.member_id = $1';
  const params = [memberId];
  let paramIndex = 2;

  if (status) {
    whereClause += ` AND tp.status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  const result = await query(
    `SELECT t.id, t.title, t.description, t.scope, t.status as task_status, t.due_date,
            tp.status as progress_status, tp.notes, tp.updated_at as progress_updated_at,
            u.full_name as creator_name
     FROM task_progress tp
     INNER JOIN tasks t ON tp.task_id = t.id
     LEFT JOIN users u ON t.created_by = u.id
     ${whereClause}
     ORDER BY t.due_date ASC NULLS LAST, t.created_at DESC`,
    params
  );

  return result.rows;
}

/**
 * Get task progress statistics for a task
 * @param {number} taskId - Task ID
 * @returns {Promise<Object>} Progress statistics
 */
export async function getTaskProgressStatistics(taskId) {
  const result = await query(
    `SELECT 
       COUNT(*) as total_members,
       COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
       COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_count,
       COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count,
       ROUND(
         (COUNT(CASE WHEN status = 'completed' THEN 1 END)::decimal / NULLIF(COUNT(*)::decimal, 0)) * 100,
         2
       ) as completion_percentage
     FROM task_progress
     WHERE task_id = $1`,
    [taskId]
  );

  return result.rows[0];
}

/**
 * Bulk update task progress for multiple members
 * @param {number} taskId - Task ID
 * @param {Array<number>} memberIds - Array of member IDs
 * @param {Object} updates - Progress updates
 * @param {string} [updates.status] - New status
 * @param {string} [updates.notes] - Progress notes
 * @param {number} updates.updatedBy - User ID making the update
 * @returns {Promise<Array>} Array of updated progress records
 */
export async function bulkUpdateTaskProgress(taskId, memberIds, updates) {
  const { status, notes, updatedBy } = updates;

  const client = await getClient();
  const updatedRecords = [];

  try {
    await client.query('BEGIN');

    for (const memberId of memberIds) {
      const updateFields = [];
      const params = [];
      let paramIndex = 1;

      if (status !== undefined) {
        updateFields.push(`status = $${paramIndex}`);
        params.push(status);
        paramIndex++;
      }

      if (notes !== undefined) {
        updateFields.push(`notes = $${paramIndex}`);
        params.push(notes);
        paramIndex++;
      }

      if (updatedBy !== undefined) {
        updateFields.push(`updated_by = $${paramIndex}`);
        params.push(updatedBy);
        paramIndex++;
      }

      if (updateFields.length > 0) {
        updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
        params.push(taskId);
        params.push(memberId);

        const result = await client.query(
          `UPDATE task_progress
           SET ${updateFields.join(', ')}
           WHERE task_id = $${paramIndex} AND member_id = $${paramIndex + 1}
           RETURNING id, task_id, member_id, status, notes, updated_by, created_at, updated_at`,
          params
        );

        if (result.rows.length > 0) {
          updatedRecords.push(result.rows[0]);
        }
      }
    }

    await client.query('COMMIT');

    return updatedRecords;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get team task progress summary
 * @param {number} teamId - Team ID
 * @param {number} taskId - Task ID (optional)
 * @returns {Promise<Array>} Progress summary for team members
 */
export async function getTeamTaskProgress(teamId, taskId = null) {
  let whereClause = 'WHERE tm.team_id = $1';
  const params = [teamId];

  if (taskId) {
    whereClause += ' AND tp.task_id = $2';
    params.push(taskId);
  }

  const result = await query(
    `SELECT m.id as member_id, m.full_name as member_name, m.org_emp_id,
            t.id as task_id, t.title as task_title,
            tp.status, tp.notes, tp.updated_at
     FROM team_members tm
     INNER JOIN members m ON tm.member_id = m.id
     INNER JOIN task_progress tp ON m.id = tp.member_id
     INNER JOIN tasks t ON tp.task_id = t.id
     ${whereClause}
     ORDER BY m.full_name, t.title`,
    params
  );

  return result.rows;
}

/**
 * Delete task progress (cleanup)
 * @param {number} taskId - Task ID
 * @param {number} memberId - Member ID
 * @returns {Promise<boolean>} True if deleted, false if not found
 */
export async function deleteTaskProgress(taskId, memberId) {
  const result = await query(
    `DELETE FROM task_progress 
     WHERE task_id = $1 AND member_id = $2
     RETURNING id`,
    [taskId, memberId]
  );

  return result.rows.length > 0;
}

/**
 * Check if member has access to task progress
 * @param {number} memberId - Member ID
 * @param {number} taskId - Task ID
 * @returns {Promise<boolean>} True if member has progress entry
 */
export async function memberHasTaskAccess(memberId, taskId) {
  const result = await query(
    `SELECT id FROM task_progress WHERE member_id = $1 AND task_id = $2`,
    [memberId, taskId]
  );

  return result.rows.length > 0;
}
