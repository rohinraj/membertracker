/**
 * Migration: Create teams table
 */

exports.up = async function up(pgm) {
  pgm.createTable('teams', {
    id: {
      type: 'serial',
      primaryKey: true,
    },
    name: {
      type: 'varchar(255)',
      notNull: true,
    },
    org_id: {
      type: 'integer',
      notNull: true,
      references: 'organizations',
      onDelete: 'CASCADE',
    },
    captain_id: {
      type: 'integer',
      notNull: true,
      references: 'users',
      onDelete: 'RESTRICT',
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

  // Add unique constraint for team name within organization
  pgm.addConstraint('teams', 'teams_org_id_name_unique', {
    unique: ['org_id', 'name'],
  });

  // Add comments
  pgm.sql(`
    COMMENT ON TABLE teams IS 'Teams within the organization';
    COMMENT ON COLUMN teams.captain_id IS 'User who is the team captain';
  `);
}

exports.down = async function down(pgm) {
  pgm.dropTable('teams');
};
