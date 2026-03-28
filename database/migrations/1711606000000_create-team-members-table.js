/**
 * Migration: Create team_members junction table
 * Many-to-many relationship between teams and members
 */

exports.up = async function up(pgm) {
  pgm.createTable('team_members', {
    id: {
      type: 'serial',
      primaryKey: true,
    },
    team_id: {
      type: 'integer',
      notNull: true,
      references: 'teams',
      onDelete: 'CASCADE',
    },
    member_id: {
      type: 'integer',
      notNull: true,
      references: 'members',
      onDelete: 'CASCADE',
    },
    joined_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });

  // Add unique constraint to prevent duplicate memberships
  pgm.addConstraint('team_members', 'team_members_team_id_member_id_unique', {
    unique: ['team_id', 'member_id'],
  });

  // Add comments
  pgm.sql(`
    COMMENT ON TABLE team_members IS 'Junction table for many-to-many relationship between teams and members';
  `);
}

exports.down = async function down(pgm) {
  pgm.dropTable('team_members');
};
