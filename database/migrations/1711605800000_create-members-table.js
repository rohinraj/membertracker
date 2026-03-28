/**
 * Migration: Create members table
 * Members are tracked individuals who do not login to the system
 */

exports.up = async function up(pgm) {
  pgm.createTable('members', {
    id: {
      type: 'serial',
      primaryKey: true,
    },
    email: {
      type: 'varchar(255)',
      notNull: false,
    },
    full_name: {
      type: 'varchar(255)',
      notNull: true,
    },
    org_emp_id: {
      type: 'varchar(50)',
      notNull: true,
      unique: true,
    },
    phone: {
      type: 'varchar(20)',
      notNull: false,
    },
    id_card_s3_url: {
      type: 'varchar(500)',
      notNull: false,
    },
    id_card_info: {
      type: 'jsonb',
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
    COMMENT ON TABLE members IS 'Members tracked in the system (do not have login access)';
    COMMENT ON COLUMN members.org_emp_id IS 'Organization employee ID (alphanumeric)';
    COMMENT ON COLUMN members.id_card_info IS 'JSON data containing all ID card information';
  `);
}

exports.down = async function down(pgm) {
  pgm.dropTable('members');
};
