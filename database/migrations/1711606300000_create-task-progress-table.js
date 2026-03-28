/**
 * Migration: Create task_progress table
 * Tracks individual member progress on tasks
 */

exports.up = async function up(pgm) {
  pgm.createTable('task_progress', {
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
    member_id: {
      type: 'integer',
      notNull: true,
      references: 'members',
      onDelete: 'CASCADE',
    },
    status: {
      type: 'varchar(50)',
      notNull: true,
      default: "'pending'",
      check: "status IN ('pending', 'in_progress', 'completed')",
    },
    notes: {
      type: 'text',
      notNull: false,
    },
    updated_by: {
      type: 'integer',
      notNull: false,
      references: 'users',
      onDelete: 'SET NULL',
    },
    created_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
    updated_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });

  // Add unique constraint - one progress entry per member per task
  pgm.addConstraint('task_progress', 'task_progress_task_id_member_id_unique', {
    unique: ['task_id', 'member_id'],
  });

  // Add comments
  pgm.sql(`
    COMMENT ON TABLE task_progress IS 'Tracks individual member progress on tasks';
    COMMENT ON COLUMN task_progress.updated_by IS 'User who last updated the progress';
    COMMENT ON COLUMN task_progress.notes IS 'Notes about the progress (e.g., "Done early morning on Monday")';
  `);
}

exports.down = async function down(pgm) {
  pgm.dropTable('task_progress');
};
