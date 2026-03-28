/**
 * Migration: Create tasks table
 */

exports.up = async function up(pgm) {
  pgm.createTable('tasks', {
    id: {
      type: 'serial',
      primaryKey: true,
    },
    title: {
      type: 'varchar(255)',
      notNull: true,
    },
    description: {
      type: 'text',
      notNull: false,
    },
    org_id: {
      type: 'integer',
      notNull: true,
      references: 'organizations',
      onDelete: 'CASCADE',
    },
    created_by: {
      type: 'integer',
      notNull: true,
      references: 'users',
      onDelete: 'RESTRICT',
    },
    scope: {
      type: 'varchar(50)',
      notNull: true,
      check: "scope IN ('everyone', 'specific_teams')",
    },
    status: {
      type: 'varchar(50)',
      notNull: true,
      default: "'pending'",
      check: "status IN ('pending', 'in_progress', 'completed')",
    },
    due_date: {
      type: 'date',
      notNull: false,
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

  // Add comments
  pgm.sql(`
    COMMENT ON TABLE tasks IS 'Tasks that can be assigned to members';
    COMMENT ON COLUMN tasks.scope IS 'Task scope: everyone or specific_teams';
    COMMENT ON COLUMN tasks.created_by IS 'User who created the task';
  `);
}

exports.down = async function down(pgm) {
  pgm.dropTable('tasks');
};
