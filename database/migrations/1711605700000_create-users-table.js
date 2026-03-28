/**
 * Migration: Create users table
 * Users are system users who can login (Admin, OrgLead, TeamCaptain, Member)
 */

exports.up = async function up(pgm) {
  pgm.createTable('users', {
    id: {
      type: 'serial',
      primaryKey: true,
    },
    email: {
      type: 'varchar(255)',
      notNull: true,
      unique: true,
    },
    password_hash: {
      type: 'varchar(255)',
      notNull: true,
    },
    full_name: {
      type: 'varchar(255)',
      notNull: true,
    },
    org_emp_id: {
      type: 'varchar(50)',
      notNull: false,
      unique: true,
    },
    role: {
      type: 'varchar(50)',
      notNull: true,
      check: "role IN ('Admin', 'OrgLead', 'TeamCaptain', 'Member')",
    },
    phone: {
      type: 'varchar(20)',
      notNull: false,
    },
    org_id: {
      type: 'integer',
      notNull: true,
      references: 'organizations',
      onDelete: 'CASCADE',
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
    COMMENT ON TABLE users IS 'System users who can login (Admin, OrgLead, TeamCaptain, Member)';
    COMMENT ON COLUMN users.org_emp_id IS 'Organization employee ID (alphanumeric)';
    COMMENT ON COLUMN users.role IS 'User role: Admin, OrgLead, TeamCaptain, or Member';
  `);
}

exports.down = async function down(pgm) {
  pgm.dropTable('users');
};
