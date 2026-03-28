import { validationResult } from 'express-validator';
import * as taskService from '../services/task.service.js';
import * as taskProgressService from '../services/taskProgress.service.js';

/**
 * Create a new task
 * Only Admin and OrgLead can create tasks
 */
export async function createTaskController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, scope, status, dueDate, teamIds } = req.body;
    const { userId, orgId, role } = req.user;

    // Only Admin and OrgLead can create tasks
    if (role !== 'Admin' && role !== 'OrgLead') {
      return res.status(403).json({ message: 'Only Admin and OrgLead can create tasks' });
    }

    const task = await taskService.createTask({
      orgId,
      title,
      description,
      createdBy: userId,
      scope,
      status,
      dueDate,
      teamIds: scope === 'specific_teams' ? teamIds : []
    });

    res.status(201).json({
      message: 'Task created successfully',
      task
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ message: 'Error creating task', error: error.message });
  }
}

/**
 * Get all tasks with role-based filtering
 */
export async function getAllTasksController(req, res) {
  try {
    const { userId, orgId, role } = req.user;
    const { 
      page = 1, 
      limit = 10, 
      scope, 
      status, 
      search, 
      createdBy,
      teamId 
    } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      scope,
      status,
      search,
      createdBy
    };

    let tasks;

    // Role-based filtering
    if (role === 'Admin' || role === 'OrgLead') {
      // Admin and OrgLead see all tasks in their organization
      options.orgId = orgId;
      if (teamId) {
        options.teamId = parseInt(teamId);
      }
      tasks = await taskService.getAllTasks(options);
    } else if (role === 'TeamCaptain') {
      // TeamCaptain sees tasks assigned to their teams
      tasks = await taskService.getTasksByCaptain(userId, orgId, {
        page: options.page,
        limit: options.limit,
        status: options.status,
        search: options.search
      });
    } else {
      // Members should not have access to task listing
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ message: 'Error fetching tasks', error: error.message });
  }
}

/**
 * Get task by ID with access control
 */
export async function getTaskByIdController(req, res) {
  try {
    const { id } = req.params;
    const { userId, orgId, role } = req.user;

    const task = await taskService.getTaskById(parseInt(id));

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check organization access
    if (task.org_id !== orgId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // TeamCaptain can only see tasks for their teams
    if (role === 'TeamCaptain') {
      const captainTasks = await taskService.getTasksByCaptain(userId, orgId, { 
        page: 1, 
        limit: 1000 
      });
      const hasAccess = captainTasks.tasks.some(t => t.id === task.id);
      
      if (!hasAccess) {
        return res.status(403).json({ message: 'Access denied to this task' });
      }
    }

    res.json(task);
  } catch (error) {
    console.error('Get task by ID error:', error);
    res.status(500).json({ message: 'Error fetching task', error: error.message });
  }
}

/**
 * Update task
 * Creator, Admin, and OrgLead can update
 */
export async function updateTaskController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { title, description, scope, status, dueDate } = req.body;
    const { userId, orgId, role } = req.user;

    const task = await taskService.getTaskById(parseInt(id));

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check organization access
    if (task.org_id !== orgId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check permission: creator, Admin, or OrgLead can update
    if (role !== 'Admin' && role !== 'OrgLead' && task.created_by !== userId) {
      return res.status(403).json({ message: 'Only task creator, Admin, or OrgLead can update task' });
    }

    const updatedTask = await taskService.updateTask(parseInt(id), {
      title,
      description,
      scope,
      status,
      dueDate
    });

    res.json({
      message: 'Task updated successfully',
      task: updatedTask
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ message: 'Error updating task', error: error.message });
  }
}

/**
 * Delete task (Admin only)
 */
export async function deleteTaskController(req, res) {
  try {
    const { id } = req.params;
    const { orgId, role } = req.user;

    // Only Admin can delete tasks
    if (role !== 'Admin') {
      return res.status(403).json({ message: 'Only Admin can delete tasks' });
    }

    const task = await taskService.getTaskById(parseInt(id));

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check organization access
    if (task.org_id !== orgId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await taskService.deleteTask(parseInt(id));

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ message: 'Error deleting task', error: error.message });
  }
}

/**
 * Get task progress for all members
 */
export async function getTaskProgressController(req, res) {
  try {
    const { id } = req.params;
    const { status, teamId } = req.query;
    const { userId, orgId, role } = req.user;

    const task = await taskService.getTaskById(parseInt(id));

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check organization access
    if (task.org_id !== orgId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // TeamCaptain can only see progress for their teams
    if (role === 'TeamCaptain') {
      const captainTasks = await taskService.getTasksByCaptain(userId, orgId, { 
        page: 1, 
        limit: 1000 
      });
      const hasAccess = captainTasks.tasks.some(t => t.id === task.id);
      
      if (!hasAccess) {
        return res.status(403).json({ message: 'Access denied to this task progress' });
      }
    }

    const options = {};
    if (status) options.status = status;
    if (teamId) options.teamId = parseInt(teamId);

    const progress = await taskProgressService.getTaskProgress(parseInt(id), options);
    const statistics = await taskProgressService.getTaskProgressStatistics(parseInt(id));

    res.json({
      taskId: parseInt(id),
      statistics,
      progress
    });
  } catch (error) {
    console.error('Get task progress error:', error);
    res.status(500).json({ message: 'Error fetching task progress', error: error.message });
  }
}

/**
 * Update member's task progress
 * TeamCaptain can only update progress for members in their teams
 */
export async function updateMemberProgressController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id: taskId, memberId } = req.params;
    const { status, notes } = req.body;
    const { userId, orgId, role } = req.user;

    const task = await taskService.getTaskById(parseInt(taskId));

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check organization access
    if (task.org_id !== orgId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // TeamCaptain can only update progress for members in their teams
    if (role === 'TeamCaptain') {
      // Check if member is in captain's team
      const teamService = await import('../services/team.service.js');
      const captainTeams = await teamService.getCaptainTeams(userId, orgId);
      
      let memberInTeam = false;
      for (const team of captainTeams) {
        const members = await teamService.getTeamMembers(team.id);
        if (members.some(m => m.member_id === parseInt(memberId))) {
          memberInTeam = true;
          break;
        }
      }

      if (!memberInTeam) {
        return res.status(403).json({ message: 'Cannot update progress for members outside your teams' });
      }
    }

    const updatedProgress = await taskProgressService.updateTaskProgress(
      parseInt(taskId),
      parseInt(memberId),
      {
        status,
        notes,
        updatedBy: userId
      }
    );

    if (!updatedProgress) {
      return res.status(404).json({ message: 'Task progress not found for this member' });
    }

    res.json({
      message: 'Task progress updated successfully',
      progress: updatedProgress
    });
  } catch (error) {
    console.error('Update task progress error:', error);
    res.status(500).json({ message: 'Error updating task progress', error: error.message });
  }
}

/**
 * Get all tasks for a member
 */
export async function getMemberTasksController(req, res) {
  try {
    const { memberId } = req.params;
    const { status } = req.query;
    const { orgId } = req.user;

    // Verify member belongs to the organization
    const memberService = await import('../services/member.service.js');
    const member = await memberService.getMemberById(parseInt(memberId));

    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    if (member.org_id !== orgId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const tasks = await taskProgressService.getMemberTasks(parseInt(memberId), { status });

    res.json({
      memberId: parseInt(memberId),
      memberName: member.full_name,
      tasks
    });
  } catch (error) {
    console.error('Get member tasks error:', error);
    res.status(500).json({ message: 'Error fetching member tasks', error: error.message });
  }
}

/**
 * Get task statistics for organization
 */
export async function getTaskStatisticsController(req, res) {
  try {
    const { orgId, role } = req.user;

    // Only Admin and OrgLead can view statistics
    if (role !== 'Admin' && role !== 'OrgLead') {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const statistics = await taskService.getTaskStatistics(orgId);

    res.json(statistics);
  } catch (error) {
    console.error('Get task statistics error:', error);
    res.status(500).json({ message: 'Error fetching task statistics', error: error.message });
  }
}

/**
 * Assign team to task
 */
export async function assignTeamController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id: taskId } = req.params;
    const { teamId } = req.body;
    const { userId, orgId, role } = req.user;

    // Only Admin and OrgLead can assign teams
    if (role !== 'Admin' && role !== 'OrgLead') {
      return res.status(403).json({ message: 'Only Admin and OrgLead can assign teams to tasks' });
    }

    const task = await taskService.getTaskById(parseInt(taskId));

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.org_id !== orgId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (task.scope !== 'specific_teams') {
      return res.status(400).json({ message: 'Can only assign teams to tasks with scope "specific_teams"' });
    }

    await taskService.assignTeamToTask(parseInt(taskId), parseInt(teamId), userId);

    res.json({ message: 'Team assigned successfully' });
  } catch (error) {
    console.error('Assign team error:', error);
    res.status(500).json({ message: 'Error assigning team', error: error.message });
  }
}

/**
 * Unassign team from task
 */
export async function unassignTeamController(req, res) {
  try {
    const { id: taskId, teamId } = req.params;
    const { orgId, role } = req.user;

    // Only Admin and OrgLead can unassign teams
    if (role !== 'Admin' && role !== 'OrgLead') {
      return res.status(403).json({ message: 'Only Admin and OrgLead can unassign teams from tasks' });
    }

    const task = await taskService.getTaskById(parseInt(taskId));

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.org_id !== orgId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await taskService.unassignTeamFromTask(parseInt(taskId), parseInt(teamId));

    res.json({ message: 'Team unassigned successfully' });
  } catch (error) {
    console.error('Unassign team error:', error);
    res.status(500).json({ message: 'Error unassigning team', error: error.message });
  }
}
