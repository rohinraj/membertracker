/**
 * Migration: Add indexes for better query performance
 */

exports.up = async function up(pgm) {
  // Users table indexes
  pgm.createIndex('users', 'role');
  pgm.createIndex('users', 'org_id');
  pgm.createIndex('users', 'email');
  
  // Members table indexes
  pgm.createIndex('members', 'org_id');
  pgm.createIndex('members', 'org_emp_id');
  
  // Teams table indexes
  pgm.createIndex('teams', 'captain_id');
  pgm.createIndex('teams', 'org_id');
  
  // Team members table indexes
  pgm.createIndex('team_members', 'team_id');
  pgm.createIndex('team_members', 'member_id');
  
  // Tasks table indexes
  pgm.createIndex('tasks', 'org_id');
  pgm.createIndex('tasks', 'created_by');
  pgm.createIndex('tasks', 'scope');
  pgm.createIndex('tasks', 'status');
  pgm.createIndex('tasks', 'due_date');
  
  // Task assignments table indexes
  pgm.createIndex('task_assignments', 'task_id');
  pgm.createIndex('task_assignments', 'team_id');
  
  // Task progress table indexes
  pgm.createIndex('task_progress', 'task_id');
  pgm.createIndex('task_progress', 'member_id');
  pgm.createIndex('task_progress', 'status');
  pgm.createIndex('task_progress', 'updated_by');

  // Composite indexes for common queries
  pgm.createIndex('task_progress', ['task_id', 'status']);
  pgm.createIndex('task_progress', ['member_id', 'status']);
}

exports.down = async function down(pgm) {
  // Drop composite indexes
  pgm.dropIndex('task_progress', ['member_id', 'status']);
  pgm.dropIndex('task_progress', ['task_id', 'status']);
  
  // Drop task_progress indexes
  pgm.dropIndex('task_progress', 'updated_by');
  pgm.dropIndex('task_progress', 'status');
  pgm.dropIndex('task_progress', 'member_id');
  pgm.dropIndex('task_progress', 'task_id');
  
  // Drop task_assignments indexes
  pgm.dropIndex('task_assignments', 'team_id');
  pgm.dropIndex('task_assignments', 'task_id');
  
  // Drop tasks indexes
  pgm.dropIndex('tasks', 'due_date');
  pgm.dropIndex('tasks', 'status');
  pgm.dropIndex('tasks', 'scope');
  pgm.dropIndex('tasks', 'created_by');
  pgm.dropIndex('tasks', 'org_id');
  
  // Drop team_members indexes
  pgm.dropIndex('team_members', 'member_id');
  pgm.dropIndex('team_members', 'team_id');
  
  // Drop teams indexes
  pgm.dropIndex('teams', 'org_id');
  pgm.dropIndex('teams', 'captain_id');
  
  // Drop members indexes
  pgm.dropIndex('members', 'org_emp_id');
  pgm.dropIndex('members', 'org_id');
  
  // Drop users indexes
  pgm.dropIndex('users', 'email');
  pgm.dropIndex('users', 'org_id');
  pgm.dropIndex('users', 'role');
};
