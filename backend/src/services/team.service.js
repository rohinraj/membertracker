import { query, getClient } from '../config/database.js';

/**
 * Team Service
 * Handles CRUD operations for teams and team member management
 */

/**
 * Create a new team
 * @param {Object} teamData - Team data
 * @param {string} teamData.name - Team name
 * @param {number} teamData.orgId - Organization ID
 * @param {number} teamData.captainId - Captain user ID
 * @returns {Promise<Object>} Created team
 */
export async function createTeam(teamData) {
  const { name, orgId, captainId } = teamData;

  const result = await query(
    `INSERT INTO teams (name, org_id, captain_id)
     VALUES ($1, $2, $3)
     RETURNING id, name, org_id, captain_id, created_at, updated_at`,
    [name, orgId, captainId]
  );

  return result.rows[0];
}

/**
 * Get all teams with optional filtering and pagination
 * @param {Object} options - Query options
 * @param {number} [options.orgId] - Filter by organization ID
 * @param {number} [options.captainId] - Filter by captain ID
 * @param {string} [options.search] - Search in team name
 * @param {number} [options.limit=50] - Results per page
 * @param {number} [options.offset=0] - Pagination offset
 * @returns {Promise<Object>} Teams array and total count
 */
export async function getAllTeams(options = {}) {
  const { orgId, captainId, search, limit = 50, offset = 0 } = options;

  let whereClause = 'WHERE 1=1';
  const params = [];
  let paramIndex = 1;

  if (orgId) {
    whereClause += ` AND t.org_id = $${paramIndex}`;
    params.push(orgId);
    paramIndex++;
  }

  if (captainId) {
    whereClause += ` AND t.captain_id = $${paramIndex}`;
    params.push(captainId);
    paramIndex++;
  }

  if (search) {
    whereClause += ` AND t.name ILIKE $${paramIndex}`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  // Get total count
  const countResult = await query(
    `SELECT COUNT(*) FROM teams t ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count);

  // Get teams with captain info and member count
  const teamsResult = await query(
    `SELECT t.id, t.name, t.org_id, t.captain_id, t.created_at, t.updated_at,
            u.full_name as captain_name, u.email as captain_email,
            COUNT(tm.member_id) as member_count
     FROM teams t
     LEFT JOIN users u ON t.captain_id = u.id
     LEFT JOIN team_members tm ON t.id = tm.team_id
     ${whereClause}
     GROUP BY t.id, u.full_name, u.email
     ORDER BY t.created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...params, limit, offset]
  );

  return {
    teams: teamsResult.rows,
    total,
    limit,
    offset,
    pages: Math.ceil(total / limit),
  };
}

/**
 * Get team by ID
 * @param {number} teamId - Team ID
 * @returns {Promise<Object|null>} Team object or null if not found
 */
export async function getTeamById(teamId) {
  const result = await query(
    `SELECT t.id, t.name, t.org_id, t.captain_id, t.created_at, t.updated_at,
            u.full_name as captain_name, u.email as captain_email
     FROM teams t
     LEFT JOIN users u ON t.captain_id = u.id
     WHERE t.id = $1`,
    [teamId]
  );

  return result.rows[0] || null;
}

/**
 * Get team with member count
 * @param {number} teamId - Team ID
 * @returns {Promise<Object|null>} Team with member count or null
 */
export async function getTeamWithMemberCount(teamId) {
  const result = await query(
    `SELECT t.id, t.name, t.org_id, t.captain_id, t.created_at, t.updated_at,
            u.full_name as captain_name, u.email as captain_email,
            COUNT(tm.member_id) as member_count
     FROM teams t
     LEFT JOIN users u ON t.captain_id = u.id
     LEFT JOIN team_members tm ON t.id = tm.team_id
     WHERE t.id = $1
     GROUP BY t.id, u.full_name, u.email`,
    [teamId]
  );

  return result.rows[0] || null;
}

/**
 * Update team
 * @param {number} teamId - Team ID
 * @param {Object} updates - Fields to update
 * @param {string} [updates.name] - Team name
 * @param {number} [updates.captainId] - Captain user ID
 * @returns {Promise<Object|null>} Updated team or null if not found
 */
export async function updateTeam(teamId, updates) {
  const allowedFields = ['name', 'captainId'];
  const dbFieldMap = {
    name: 'name',
    captainId: 'captain_id',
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
    // No valid fields to update, just return current team
    return getTeamById(teamId);
  }

  updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
  params.push(teamId);

  const result = await query(
    `UPDATE teams
     SET ${updateFields.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING id, name, org_id, captain_id, created_at, updated_at`,
    params
  );

  return result.rows[0] || null;
}

/**
 * Delete team
 * @param {number} teamId - Team ID
 * @returns {Promise<boolean>} True if deleted, false if not found
 */
export async function deleteTeam(teamId) {
  // Note: This will cascade delete team_members due to ON DELETE CASCADE
  const result = await query(
    `DELETE FROM teams WHERE id = $1 RETURNING id`,
    [teamId]
  );

  return result.rows.length > 0;
}

/**
 * Add member to team
 * @param {number} teamId - Team ID
 * @param {number} memberId - Member ID
 * @returns {Promise<Object>} Team member record
 */
export async function addMemberToTeam(teamId, memberId) {
  const result = await query(
    `INSERT INTO team_members (team_id, member_id, joined_at)
     VALUES ($1, $2, CURRENT_TIMESTAMP)
     ON CONFLICT (team_id, member_id) DO NOTHING
     RETURNING id, team_id, member_id, joined_at`,
    [teamId, memberId]
  );

  if (result.rows.length === 0) {
    throw new Error('Member is already in this team');
  }

  return result.rows[0];
}

/**
 * Remove member from team
 * @param {number} teamId - Team ID
 * @param {number} memberId - Member ID
 * @returns {Promise<boolean>} True if removed, false if not found
 */
export async function removeMemberFromTeam(teamId, memberId) {
  const result = await query(
    `DELETE FROM team_members 
     WHERE team_id = $1 AND member_id = $2
     RETURNING id`,
    [teamId, memberId]
  );

  return result.rows.length > 0;
}

/**
 * Check if member is in team
 * @param {number} teamId - Team ID
 * @param {number} memberId - Member ID
 * @returns {Promise<boolean>} True if member is in team
 */
export async function isMemberInTeam(teamId, memberId) {
  const result = await query(
    `SELECT id FROM team_members WHERE team_id = $1 AND member_id = $2`,
    [teamId, memberId]
  );

  return result.rows.length > 0;
}

/**
 * Get teams by captain ID
 * @param {number} captainId - Captain user ID
 * @returns {Promise<Array>} Array of teams
 */
export async function getTeamsByCaptain(captainId) {
  const result = await query(
    `SELECT t.id, t.name, t.org_id, t.captain_id, t.created_at, t.updated_at,
            COUNT(tm.member_id) as member_count
     FROM teams t
     LEFT JOIN team_members tm ON t.id = tm.team_id
     WHERE t.captain_id = $1
     GROUP BY t.id
     ORDER BY t.created_at DESC`,
    [captainId]
  );

  return result.rows;
}

/**
 * Get all members of a team
 * @param {number} teamId - Team ID
 * @returns {Promise<Array>} Array of members
 */
export async function getTeamMembers(teamId) {
  const result = await query(
    `SELECT m.id, m.email, m.full_name, m.org_emp_id, m.phone,
            tm.joined_at
     FROM members m
     INNER JOIN team_members tm ON m.id = tm.member_id
     WHERE tm.team_id = $1
     ORDER BY tm.joined_at DESC`,
    [teamId]
  );

  return result.rows;
}

/**
 * Check if team name already exists in organization
 * @param {string} name - Team name
 * @param {number} orgId - Organization ID
 * @param {number} [excludeTeamId] - Team ID to exclude (for updates)
 * @returns {Promise<boolean>} True if team name exists
 */
export async function teamNameExists(name, orgId, excludeTeamId = null) {
  let queryText = `SELECT id FROM teams WHERE name = $1 AND org_id = $2`;
  const params = [name, orgId];

  if (excludeTeamId) {
    queryText += ` AND id != $3`;
    params.push(excludeTeamId);
  }

  const result = await query(queryText, params);
  return result.rows.length > 0;
}

/**
 * Get teams for specific organization
 * @param {number} orgId - Organization ID
 * @returns {Promise<Array>} Array of teams with member counts
 */
export async function getTeamsByOrganization(orgId) {
  const result = await query(
    `SELECT t.id, t.name, t.captain_id, t.created_at,
            u.full_name as captain_name,
            COUNT(tm.member_id) as member_count
     FROM teams t
     LEFT JOIN users u ON t.captain_id = u.id
     LEFT JOIN team_members tm ON t.id = tm.team_id
     WHERE t.org_id = $1
     GROUP BY t.id, u.full_name
     ORDER BY t.name`,
    [orgId]
  );

  return result.rows;
}

/**
 * Change team captain
 * @param {number} teamId - Team ID
 * @param {number} newCaptainId - New captain user ID
 * @returns {Promise<Object|null>} Updated team or null
 */
export async function changeTeamCaptain(teamId, newCaptainId) {
  return updateTeam(teamId, { captainId: newCaptainId });
}

/**
 * Add multiple members to team
 * @param {number} teamId - Team ID
 * @param {Array<number>} memberIds - Array of member IDs
 * @returns {Promise<Array>} Array of added team member records
 */
export async function addMultipleMembersToTeam(teamId, memberIds) {
  if (!memberIds || memberIds.length === 0) {
    return [];
  }

  const client = await getClient();
  const addedMembers = [];

  try {
    await client.query('BEGIN');

    for (const memberId of memberIds) {
      const result = await client.query(
        `INSERT INTO team_members (team_id, member_id, joined_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (team_id, member_id) DO NOTHING
         RETURNING id, team_id, member_id, joined_at`,
        [teamId, memberId]
      );

      if (result.rows.length > 0) {
        addedMembers.push(result.rows[0]);
      }
    }

    await client.query('COMMIT');
    return addedMembers;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get team statistics
 * @param {number} orgId - Organization ID
 * @returns {Promise<Object>} Statistics object
 */
export async function getTeamStatistics(orgId) {
  const result = await query(
    `SELECT COUNT(*) as total_teams
     FROM teams
     WHERE org_id = $1`,
    [orgId]
  );

  return {
    total_teams: result.rows[0].total_teams
  };
}
