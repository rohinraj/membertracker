import { validationResult } from 'express-validator';
import * as teamService from '../services/team.service.js';
import * as userService from '../services/user.service.js';

/**
 * Team Controller
 * Handles HTTP requests for team management
 */

/**
 * Create a new team
 * POST /api/teams
 */
export async function createTeamController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const { name, captainId } = req.body;

    // Use the authenticated user's org_id
    const orgId = req.user.orgId;

    // Check if team name already exists in organization
    const nameExists = await teamService.teamNameExists(name, orgId);
    if (nameExists) {
      return res.status(409).json({
        error: 'Team name already exists',
        message: 'A team with this name already exists in your organization.',
      });
    }

    // Verify captain exists and belongs to same organization
    const captain = await userService.getUserById(captainId);
    if (!captain) {
      return res.status(404).json({
        error: 'Captain not found',
        message: 'The specified captain user does not exist.',
      });
    }

    if (captain.org_id !== orgId) {
      return res.status(400).json({
        error: 'Invalid captain',
        message: 'Captain must belong to the same organization.',
      });
    }

    // Captain should have TeamCaptain role (or Admin/OrgLead can also be captains)
    const validCaptainRoles = ['Admin', 'OrgLead', 'TeamCaptain'];
    if (!validCaptainRoles.includes(captain.role)) {
      return res.status(400).json({
        error: 'Invalid captain role',
        message: 'Captain must have TeamCaptain, OrgLead, or Admin role.',
      });
    }

    const team = await teamService.createTeam({
      name,
      orgId,
      captainId,
    });

    res.status(201).json({
      message: 'Team created successfully',
      team,
    });
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({
      error: 'Failed to create team',
      message: error.message,
    });
  }
}

/**
 * Get all teams with filtering and pagination
 * GET /api/teams
 */
export async function getAllTeamsController(req, res) {
  try {
    const { captainId, search, limit, offset } = req.query;

    const options = {
      orgId: req.user.orgId, // Filter by authenticated user's organization
      captainId: captainId ? parseInt(captainId) : undefined,
      search,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    };

    const result = await teamService.getAllTeams(options);

    res.status(200).json(result);
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({
      error: 'Failed to retrieve teams',
      message: error.message,
    });
  }
}

/**
 * Get team by ID
 * GET /api/teams/:id
 */
export async function getTeamByIdController(req, res) {
  try {
    const teamId = parseInt(req.params.id);

    const team = await teamService.getTeamWithMemberCount(teamId);

    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'No team found with this ID.',
      });
    }

    // Check if team belongs to the same organization
    if (req.user.role !== 'Admin' && team.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view this team.',
      });
    }

    res.status(200).json({ team });
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({
      error: 'Failed to retrieve team',
      message: error.message,
    });
  }
}

/**
 * Update team
 * PATCH /api/teams/:id
 */
export async function updateTeamController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const teamId = parseInt(req.params.id);
    const { name, captainId } = req.body;

    // Get existing team
    const existingTeam = await teamService.getTeamById(teamId);
    if (!existingTeam) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'No team found with this ID.',
      });
    }

    // Check if team belongs to the same organization
    if (req.user.role !== 'Admin' && existingTeam.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to update this team.',
      });
    }

    // Check team name uniqueness if name is being changed
    if (name && name !== existingTeam.name) {
      const nameExists = await teamService.teamNameExists(name, existingTeam.org_id, teamId);
      if (nameExists) {
        return res.status(409).json({
          error: 'Team name already exists',
          message: 'A team with this name already exists in your organization.',
        });
      }
    }

    // Verify new captain if being changed
    if (captainId && captainId !== existingTeam.captain_id) {
      const captain = await userService.getUserById(captainId);
      if (!captain) {
        return res.status(404).json({
          error: 'Captain not found',
          message: 'The specified captain user does not exist.',
        });
      }

      if (captain.org_id !== existingTeam.org_id) {
        return res.status(400).json({
          error: 'Invalid captain',
          message: 'Captain must belong to the same organization.',
        });
      }

      const validCaptainRoles = ['Admin', 'OrgLead', 'TeamCaptain'];
      if (!validCaptainRoles.includes(captain.role)) {
        return res.status(400).json({
          error: 'Invalid captain role',
          message: 'Captain must have TeamCaptain, OrgLead, or Admin role.',
        });
      }
    }

    const updates = { name, captainId };
    const updatedTeam = await teamService.updateTeam(teamId, updates);

    res.status(200).json({
      message: 'Team updated successfully',
      team: updatedTeam,
    });
  } catch (error) {
    console.error('Update team error:', error);
    res.status(500).json({
      error: 'Failed to update team',
      message: error.message,
    });
  }
}

/**
 * Delete team
 * DELETE /api/teams/:id
 */
export async function deleteTeamController(req, res) {
  try {
    const teamId = parseInt(req.params.id);

    // Get existing team to check organization
    const existingTeam = await teamService.getTeamById(teamId);
    if (!existingTeam) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'No team found with this ID.',
      });
    }

    // Check if team belongs to the same organization
    if (req.user.role !== 'Admin' && existingTeam.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to delete this team.',
      });
    }

    const deleted = await teamService.deleteTeam(teamId);

    if (!deleted) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'No team found with this ID.',
      });
    }

    res.status(200).json({
      message: 'Team deleted successfully',
    });
  } catch (error) {
    console.error('Delete team error:', error);

    // Handle foreign key constraint violations
    if (error.code === '23503') {
      return res.status(400).json({
        error: 'Cannot delete team',
        message: 'This team is referenced by other records (tasks, etc.) and cannot be deleted.',
      });
    }

    res.status(500).json({
      error: 'Failed to delete team',
      message: error.message,
    });
  }
}

/**
 * Get team members
 * GET /api/teams/:id/members
 */
export async function getTeamMembersController(req, res) {
  try {
    const teamId = parseInt(req.params.id);

    // Check if team exists and user has access
    const team = await teamService.getTeamById(teamId);
    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'No team found with this ID.',
      });
    }

    if (req.user.role !== 'Admin' && team.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view this team.',
      });
    }

    const members = await teamService.getTeamMembers(teamId);

    res.status(200).json({ members });
  } catch (error) {
    console.error('Get team members error:', error);
    res.status(500).json({
      error: 'Failed to retrieve team members',
      message: error.message,
    });
  }
}

/**
 * Add member to team
 * POST /api/teams/:id/members
 */
export async function addTeamMemberController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const teamId = parseInt(req.params.id);
    const { memberId, memberIds } = req.body;

    // Check if team exists and user has access
    const team = await teamService.getTeamById(teamId);
    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'No team found with this ID.',
      });
    }

    if (req.user.role !== 'Admin' && team.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to modify this team.',
      });
    }

    // Handle single member or multiple members
    if (memberIds && Array.isArray(memberIds) && memberIds.length > 0) {
      // Add multiple members
      const addedMembers = await teamService.addMultipleMembersToTeam(teamId, memberIds);

      res.status(200).json({
        message: `${addedMembers.length} member(s) added to team successfully`,
        members: addedMembers,
      });
    } else if (memberId) {
      // Add single member
      const teamMember = await teamService.addMemberToTeam(teamId, memberId);

      res.status(200).json({
        message: 'Member added to team successfully',
        teamMember,
      });
    } else {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'Please provide either memberId or memberIds array.',
      });
    }
  } catch (error) {
    console.error('Add team member error:', error);

    if (error.message === 'Member is already in this team') {
      return res.status(409).json({
        error: 'Member already in team',
        message: error.message,
      });
    }

    res.status(500).json({
      error: 'Failed to add member to team',
      message: error.message,
    });
  }
}

/**
 * Remove member from team
 * DELETE /api/teams/:id/members/:memberId
 */
export async function removeTeamMemberController(req, res) {
  try {
    const teamId = parseInt(req.params.id);
    const memberId = parseInt(req.params.memberId);

    // Check if team exists and user has access
    const team = await teamService.getTeamById(teamId);
    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'No team found with this ID.',
      });
    }

    if (req.user.role !== 'Admin' && team.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to modify this team.',
      });
    }

    const removed = await teamService.removeMemberFromTeam(teamId, memberId);

    if (!removed) {
      return res.status(404).json({
        error: 'Member not found in team',
        message: 'This member is not in the specified team.',
      });
    }

    res.status(200).json({
      message: 'Member removed from team successfully',
    });
  } catch (error) {
    console.error('Remove team member error:', error);
    res.status(500).json({
      error: 'Failed to remove member from team',
      message: error.message,
    });
  }
}

/**
 * Change team captain
 * PATCH /api/teams/:id/captain
 */
export async function changeTeamCaptainController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const teamId = parseInt(req.params.id);
    const { captainId } = req.body;

    // Get existing team
    const existingTeam = await teamService.getTeamById(teamId);
    if (!existingTeam) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'No team found with this ID.',
      });
    }

    // Check permissions
    if (req.user.role !== 'Admin' && existingTeam.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to modify this team.',
      });
    }

    // Verify new captain
    const captain = await userService.getUserById(captainId);
    if (!captain) {
      return res.status(404).json({
        error: 'Captain not found',
        message: 'The specified captain user does not exist.',
      });
    }

    if (captain.org_id !== existingTeam.org_id) {
      return res.status(400).json({
        error: 'Invalid captain',
        message: 'Captain must belong to the same organization.',
      });
    }

    const validCaptainRoles = ['Admin', 'OrgLead', 'TeamCaptain'];
    if (!validCaptainRoles.includes(captain.role)) {
      return res.status(400).json({
        error: 'Invalid captain role',
        message: 'Captain must have TeamCaptain, OrgLead, or Admin role.',
      });
    }

    const updatedTeam = await teamService.changeTeamCaptain(teamId, captainId);

    res.status(200).json({
      message: 'Team captain changed successfully',
      team: updatedTeam,
    });
  } catch (error) {
    console.error('Change team captain error:', error);
    res.status(500).json({
      error: 'Failed to change team captain',
      message: error.message,
    });
  }
}

/**
 * Get team statistics
 * GET /api/teams/statistics
 */
export async function getTeamStatisticsController(req, res) {
  try {
    const { orgId } = req.user;

    const statistics = await teamService.getTeamStatistics(orgId);

    res.status(200).json(statistics);
  } catch (error) {
    console.error('Get team statistics error:', error);
    res.status(500).json({
      error: 'Failed to retrieve team statistics',
      message: error.message,
    });
  }
}
