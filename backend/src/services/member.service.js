import { query, getClient } from '../config/database.js';

/**
 * Member Service
 * Handles CRUD operations for members (tracked people, no login access)
 */

/**
 * Create a new member
 * @param {Object} memberData - Member data
 * @param {string} memberData.email - Member email
 * @param {string} memberData.fullName - Member's full name
 * @param {string} memberData.orgEmpId - Organization employee ID (alphanumeric)
 * @param {number} memberData.orgId - Organization ID
 * @param {string} [memberData.phone] - Phone number (optional)
 * @param {string} [memberData.idCardS3Url] - S3 URL for ID card (optional)
 * @param {Object} [memberData.idCardInfo] - JSON data extracted from ID card (optional)
 * @returns {Promise<Object>} Created member
 */
export async function createMember(memberData) {
  const { email, fullName, orgEmpId, orgId, phone, idCardS3Url, idCardInfo } = memberData;

  const result = await query(
    `INSERT INTO members (email, full_name, org_emp_id, org_id, phone, id_card_s3_url, id_card_info)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, email, full_name, org_emp_id, org_id, phone, id_card_s3_url, id_card_info, created_at, updated_at`,
    [email, fullName, orgEmpId, orgId, phone || null, idCardS3Url || null, idCardInfo ? JSON.stringify(idCardInfo) : null]
  );

  return result.rows[0];
}

/**
 * Get all members with optional filtering and pagination
 * @param {Object} options - Query options
 * @param {number} [options.orgId] - Filter by organization ID
 * @param {string} [options.search] - Search in name, email, org_emp_id
 * @param {number} [options.teamId] - Filter by team membership
 * @param {number} [options.limit=50] - Results per page
 * @param {number} [options.offset=0] - Pagination offset
 * @returns {Promise<Object>} Members array and total count
 */
export async function getAllMembers(options = {}) {
  const { orgId, search, teamId, limit = 50, offset = 0 } = options;

  let whereClause = 'WHERE 1=1';
  const params = [];
  let paramIndex = 1;
  let joinClause = '';

  if (orgId) {
    whereClause += ` AND m.org_id = $${paramIndex}`;
    params.push(orgId);
    paramIndex++;
  }

  if (search) {
    whereClause += ` AND (m.full_name ILIKE $${paramIndex} OR m.email ILIKE $${paramIndex} OR m.org_emp_id ILIKE $${paramIndex})`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  if (teamId) {
    joinClause = `INNER JOIN team_members tm ON m.id = tm.member_id`;
    whereClause += ` AND tm.team_id = $${paramIndex}`;
    params.push(teamId);
    paramIndex++;
  }

  // Get total count
  const countResult = await query(
    `SELECT COUNT(DISTINCT m.id) FROM members m ${joinClause} ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].count);

  // Get members
  const membersResult = await query(
    `SELECT DISTINCT m.id, m.email, m.full_name, m.org_emp_id, m.org_id, m.phone, 
            m.id_card_s3_url, m.id_card_info, m.created_at, m.updated_at
     FROM members m
     ${joinClause}
     ${whereClause}
     ORDER BY m.created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...params, limit, offset]
  );

  return {
    members: membersResult.rows,
    total,
    limit,
    offset,
    pages: Math.ceil(total / limit),
  };
}

/**
 * Get member by ID
 * @param {number} memberId - Member ID
 * @returns {Promise<Object|null>} Member object or null if not found
 */
export async function getMemberById(memberId) {
  const result = await query(
    `SELECT id, email, full_name, org_emp_id, org_id, phone, 
            id_card_s3_url, id_card_info, created_at, updated_at
     FROM members
     WHERE id = $1`,
    [memberId]
  );

  return result.rows[0] || null;
}

/**
 * Get member by email
 * @param {string} email - Member email
 * @returns {Promise<Object|null>} Member object or null if not found
 */
export async function getMemberByEmail(email) {
  const result = await query(
    `SELECT id, email, full_name, org_emp_id, org_id, phone, 
            id_card_s3_url, id_card_info, created_at, updated_at
     FROM members
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] || null;
}

/**
 * Update member
 * @param {number} memberId - Member ID
 * @param {Object} updates - Fields to update
 * @param {string} [updates.fullName] - Full name
 * @param {string} [updates.orgEmpId] - Organization employee ID
 * @param {string} [updates.phone] - Phone number
 * @param {string} [updates.email] - Email
 * @param {string} [updates.idCardS3Url] - ID card S3 URL
 * @param {Object} [updates.idCardInfo] - ID card information JSON
 * @returns {Promise<Object|null>} Updated member or null if not found
 */
export async function updateMember(memberId, updates) {
  const allowedFields = ['fullName', 'orgEmpId', 'phone', 'email', 'idCardS3Url', 'idCardInfo'];
  const dbFieldMap = {
    fullName: 'full_name',
    orgEmpId: 'org_emp_id',
    phone: 'phone',
    email: 'email',
    idCardS3Url: 'id_card_s3_url',
    idCardInfo: 'id_card_info',
  };

  const updateFields = [];
  const params = [];
  let paramIndex = 1;

  for (const [key, value] of Object.entries(updates)) {
    if (allowedFields.includes(key) && value !== undefined) {
      if (key === 'idCardInfo' && value !== null) {
        updateFields.push(`${dbFieldMap[key]} = $${paramIndex}`);
        params.push(JSON.stringify(value));
      } else {
        updateFields.push(`${dbFieldMap[key]} = $${paramIndex}`);
        params.push(value);
      }
      paramIndex++;
    }
  }

  if (updateFields.length === 0) {
    // No valid fields to update, just return current member
    return getMemberById(memberId);
  }

  updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
  params.push(memberId);

  const result = await query(
    `UPDATE members
     SET ${updateFields.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING id, email, full_name, org_emp_id, org_id, phone, 
               id_card_s3_url, id_card_info, created_at, updated_at`,
    params
  );

  return result.rows[0] || null;
}

/**
 * Delete member
 * @param {number} memberId - Member ID
 * @returns {Promise<boolean>} True if deleted, false if not found
 */
export async function deleteMember(memberId) {
  const result = await query(
    `DELETE FROM members WHERE id = $1 RETURNING id`,
    [memberId]
  );

  return result.rows.length > 0;
}

/**
 * Get members by team ID
 * @param {number} teamId - Team ID
 * @returns {Promise<Array>} Array of members in the team
 */
export async function getMembersByTeam(teamId) {
  const result = await query(
    `SELECT m.id, m.email, m.full_name, m.org_emp_id, m.org_id, m.phone, 
            m.id_card_s3_url, m.id_card_info, m.created_at, m.updated_at,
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
 * Get teams for a member
 * @param {number} memberId - Member ID
 * @returns {Promise<Array>} Array of teams the member belongs to
 */
export async function getTeamsForMember(memberId) {
  const result = await query(
    `SELECT t.id, t.name, t.org_id, t.captain_id, t.created_at,
            tm.joined_at
     FROM teams t
     INNER JOIN team_members tm ON t.id = tm.team_id
     WHERE tm.member_id = $1
     ORDER BY tm.joined_at DESC`,
    [memberId]
  );

  return result.rows;
}

/**
 * Check if email already exists
 * @param {string} email - Email to check
 * @param {number} [excludeMemberId] - Member ID to exclude (for updates)
 * @returns {Promise<boolean>} True if email exists
 */
export async function emailExists(email, excludeMemberId = null) {
  let queryText = `SELECT id FROM members WHERE email = $1`;
  const params = [email];

  if (excludeMemberId) {
    queryText += ` AND id != $2`;
    params.push(excludeMemberId);
  }

  const result = await query(queryText, params);
  return result.rows.length > 0;
}

/**
 * Check if org_emp_id already exists
 * @param {string} orgEmpId - Org employee ID to check
 * @param {number} [excludeMemberId] - Member ID to exclude (for updates)
 * @returns {Promise<boolean>} True if org_emp_id exists
 */
export async function orgEmpIdExists(orgEmpId, excludeMemberId = null) {
  let queryText = `SELECT id FROM members WHERE org_emp_id = $1`;
  const params = [orgEmpId];

  if (excludeMemberId) {
    queryText += ` AND id != $2`;
    params.push(excludeMemberId);
  }

  const result = await query(queryText, params);
  return result.rows.length > 0;
}

/**
 * Get members not in a specific team
 * @param {number} teamId - Team ID
 * @param {number} orgId - Organization ID
 * @returns {Promise<Array>} Array of members not in the team
 */
export async function getMembersNotInTeam(teamId, orgId) {
  const result = await query(
    `SELECT m.id, m.email, m.full_name, m.org_emp_id
     FROM members m
     WHERE m.org_id = $1
     AND m.id NOT IN (
       SELECT member_id FROM team_members WHERE team_id = $2
     )
     ORDER BY m.full_name`,
    [orgId, teamId]
  );

  return result.rows;
}

/**
 * Get member statistics
 * @param {number} orgId - Organization ID
 * @returns {Promise<Object>} Statistics object
 */
export async function getMemberStatistics(orgId) {
  const result = await query(
    `SELECT COUNT(*) as total_members
     FROM members
     WHERE org_id = $1`,
    [orgId]
  );

  return {
    total_members: result.rows[0].total_members
  };
}
