/**
 * Middleware to check if user has required role(s)
 * Must be used after authenticate middleware
 * 
 * @param {...string} allowedRoles - Roles allowed to access the route
 * @returns {Function} Express middleware function
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    // Check if user is authenticated
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'You must be logged in to access this resource',
      });
    }

    // Check if user has one of the allowed roles
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
        userRole: req.user.role,
      });
    }

    next();
  };
}

/**
 * Middleware to check if user is Admin
 */
export function requireAdmin(req, res, next) {
  return requireRole('Admin')(req, res, next);
}

/**
 * Middleware to check if user is Admin or OrgLead
 */
export function requireAdminOrOrgLead(req, res, next) {
  return requireRole('Admin', 'OrgLead')(req, res, next);
}

/**
 * Middleware to check if user is Admin, OrgLead, or TeamCaptain
 */
export function requireAdminOrOrgLeadOrCaptain(req, res, next) {
  return requireRole('Admin', 'OrgLead', 'TeamCaptain')(req, res, next);
}

/**
 * Middleware to check if user belongs to the same organization
 * @param {Function} getOrgId - Function to extract orgId from request (receives req)
 */
export function requireSameOrg(getOrgId) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
      });
    }

    const resourceOrgId = getOrgId(req);

    if (req.user.orgId !== resourceOrgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have access to resources from other organizations',
      });
    }

    next();
  };
}

/**
 * Check if user can access a specific team's resources
 * For TeamCaptains, they can only access their own team
 * 
 * @param {number} teamId - Team ID to check access for
 * @param {Object} user - User object from req.user
 * @param {Array} userTeams - Array of team IDs the user is captain of
 * @returns {boolean}
 */
export function canAccessTeam(teamId, user, userTeams = []) {
  // Admin and OrgLead can access all teams
  if (user.role === 'Admin' || user.role === 'OrgLead') {
    return true;
  }

  // TeamCaptain can only access their own teams
  if (user.role === 'TeamCaptain') {
    return userTeams.includes(teamId);
  }

  return false;
}
