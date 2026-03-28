/**
 * Migration: Create task_assignments table
 * Maps tasks to specific teams when scope is 'specific_teams'
 */

exports.up = async function up(pgm) {
  pgm.createTable('task_assignments', {
    id: {
      type: 'serial',
      primaryKey: true,
    },
    task_id: {
      type: 'integer',
      notNull: true,
      references: 'tasks',
      onDelete: 'CASCADE',
    },
    team_id: {
      type: 'integer',
      notNull: true,
      references: 'teams',
      onDelete: 'CASCADE',
    },
    created_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });

  // Add unique constraint to prevent duplicate assignments
  pgm.addConstraint('task_assignments', 'task_assignments_task_id_team_id_unique', {
    unique: ['task_id', 'team_id'],
  });

  // Add comments
  pgm.sql(`
    COMMENT ON TABLE task_assignments IS 'Assigns tasks to specific teams when scope is specific_teams';
  `);
}

exports.down = async function down(pgm) {
  pgm.dropTable('task_assignments');
};
