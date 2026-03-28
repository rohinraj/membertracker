/**
 * Migration: Create organizations table
 */

exports.up = async function up(pgm) {
  pgm.createTable('organizations', {
    id: {
      type: 'serial',
      primaryKey: true,
    },
    name: {
      type: 'varchar(255)',
      notNull: true,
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

  // Add comment to table
  pgm.sql(`
    COMMENT ON TABLE organizations IS 'Organizations in the system';
  `);
}

exports.down = async function down(pgm) {
  pgm.dropTable('organizations');
};
