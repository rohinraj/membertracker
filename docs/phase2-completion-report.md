# Phase 2 - Database Schema & Migrations - Completion Report

## Overview

Phase 2 has been successfully completed! All database tables, relationships, indexes, and initial data have been created and verified.

## Completed Tasks

### 1. Database Migrations Created ✅

Created 9 migration files in `/database/migrations/`:

| Migration | Description | Tables/Objects Created |
|-----------|-------------|----------------------|
| `1711605600000_create-organizations-table.js` | Organizations table | organizations |
| `1711605700000_create-users-table.js` | System users table | users |
| `1711605800000_create-members-table.js` | Tracked members table | members |
| `1711605900000_create-teams-table.js` | Teams table | teams |
| `1711606000000_create-team-members-table.js` | Team-member junction table | team_members |
| `1711606100000_create-tasks-table.js` | Tasks table | tasks |
| `1711606200000_create-task-assignments-table.js` | Task-team assignments | task_assignments |
| `1711606300000_create-task-progress-table.js` | Member task progress | task_progress |
| `1711606400000_add-database-indexes.js` | Performance indexes | 22 indexes |

### 2. Database Schema

**Organizations Table**
- id (PK)
- name
- created_at, updated_at

**Users Table** (System users who login)
- id (PK)
- email (unique)
- password_hash
- full_name
- org_emp_id (unique, alphanumeric)
- role (Admin, OrgLead, TeamCaptain, Member)
- phone
- org_id (FK to organizations)
- created_at, updated_at

**Members Table** (Tracked individuals, no login)
- id (PK)
- email
- full_name
- org_emp_id (unique, alphanumeric)
- phone
- id_card_s3_url
- id_card_info (JSONB)
- org_id (FK to organizations)
- created_at, updated_at

**Teams Table**
- id (PK)
- name
- org_id (FK to organizations)
- captain_id (FK to users)
- created_at, updated_at
- Unique constraint: (org_id, name)

**Team_Members Table** (Many-to-many)
- id (PK)
- team_id (FK to teams)
- member_id (FK to members)
- joined_at
- Unique constraint: (team_id, member_id)

**Tasks Table**
- id (PK)
- title
- description
- org_id (FK to organizations)
- created_by (FK to users)
- scope (everyone | specific_teams)
- status (pending | in_progress | completed)
- due_date
- created_at, updated_at

**Task_Assignments Table**
- id (PK)
- task_id (FK to tasks)
- team_id (FK to teams)
- created_at
- Unique constraint: (task_id, team_id)

**Task_Progress Table**
- id (PK)
- task_id (FK to tasks)
- member_id (FK to members)
- status (pending | in_progress | completed)
- notes
- updated_by (FK to users)
- created_at, updated_at
- Unique constraint: (task_id, member_id)

### 3. Database Indexes Created ✅

22 indexes created for optimal query performance:

**Users**: role, org_id, email
**Members**: org_id, org_emp_id  
**Teams**: captain_id, org_id
**Team Members**: team_id, member_id
**Tasks**: org_id, created_by, scope, status, due_date
**Task Assignments**: task_id, team_id
**Task Progress**: task_id, member_id, status, updated_by, (task_id + status), (member_id + status)

### 4. Seed Data Created ✅

Initial data seeded successfully:

- **Organization**: "Member Tracker Organization" (ID: 1)
- **Admin User**:
  - Email: `admin@membertracker.com`
  - Password: `Admin@123`
  - Name: System Administrator
  - Role: Admin
  - Org Emp ID: ADMIN001

### 5. NPM Scripts Added ✅

New scripts added to `backend/package.json`:

```json
{
  "migrate:up": "node-pg-migrate up -m ../database/migrations",
  "migrate:down": "node-pg-migrate down -m ../database/migrations",
  "migrate:create": "node-pg-migrate create -m ../database/migrations",
  "seed": "node ../database/seeds/seed-initial-data.mjs",
  "migrate:fresh": "npm run migrate:down && npm run migrate:up && npm run seed"
}
```

### 6. Environment Variables Added ✅

Added to `backend/.env`:

```env
# Initial Admin User (for seeding)
ADMIN_EMAIL=admin@membertracker.com
ADMIN_PASSWORD=Admin@123
ADMIN_NAME=System Administrator
ORG_NAME=Member Tracker Organization
```

## Verification Results ✅

### Database Tables
```
 Schema |       Name       | Type  |       Owner       
--------+------------------+-------+-------------------
 public | members          | table | membertrackeruser
 public | organizations    | table | membertrackeruser
 public | pgmigrations     | table | membertrackeruser
 public | task_assignments | table | membertrackeruser
 public | task_progress    | table | membertrackeruser
 public | tasks            | table | membertrackeruser
 public | team_members     | table | membertrackeruser
 public | teams            | table | membertrackeruser
 public | users            | table | membertrackeruser
```

### Admin User
```
 id |          email          |      full_name       | role  | org_emp_id 
----+-------------------------+----------------------+-------+------------
  1 | admin@membertracker.com | System Administrator | Admin | ADMIN001
```

## Key Features Implemented

1. **Role-Based Access Control**
   - 4 roles: Admin, OrgLead, TeamCaptain, Member
   - Enforced at database level with CHECK constraints

2. **Multi-team Membership**
   - Members can belong to multiple teams
   - Junction table with unique constraints prevents duplicates

3. **Task Scoping**
   - Tasks can be scoped to "everyone" or "specific_teams"
   - Task assignments table handles team-specific tasks

4. **Progress Tracking**
   - Individual member progress tracked per task
   - Notes field for detailed progress updates
   - Tracks who updated the progress (accountability)

5. **Data Integrity**
   - Foreign key constraints with CASCADE/RESTRICT as appropriate
   - Unique constraints prevent duplicate data
   - CHECK constraints enforce valid enum values

## Database Relationships

```
organizations (1) ----< users (many)
organizations (1) ----< members (many)
organizations (1) ----< teams (many)
organizations (1) ----< tasks (many)

users (1) ----< teams (many) [as captain]
users (1) ----< tasks (many) [as creator]
users (1) ----< task_progress (many) [as updater]

teams (many) >----< members (many) [via team_members]
teams (many) >----< tasks (many) [via task_assignments]

members (1) ----< task_progress (many)
tasks (1) ----< task_progress (many)
tasks (1) ----< task_assignments (many)
```

## Files Created/Modified

### Created
- `/database/migrations/1711605600000_create-organizations-table.js`
- `/database/migrations/1711605700000_create-users-table.js`
- `/database/migrations/1711605800000_create-members-table.js`
- `/database/migrations/1711605900000_create-teams-table.js`
- `/database/migrations/1711606000000_create-team-members-table.js`
- `/database/migrations/1711606100000_create-tasks-table.js`
- `/database/migrations/1711606200000_create-task-assignments-table.js`
- `/database/migrations/1711606300000_create-task-progress-table.js`
- `/database/migrations/1711606400000_add-database-indexes.js`
- `/database/seeds/seed-initial-data.mjs`

### Modified
- `/backend/package.json` - Added migration and seed scripts
- `/backend/.env` - Added admin user credentials

## Usage Guide

### Run Migrations
```bash
cd backend
npm run migrate:up      # Apply all pending migrations
npm run migrate:down    # Rollback last migration
```

### Seed Database
```bash
cd backend
npm run seed            # Create organization and admin user
```

### Fresh Migration (Reset)
```bash
cd backend
npm run migrate:fresh   # Drop all, recreate, and seed
```

### Verify Schema
```bash
# List all tables
psql -U membertrackeruser -d membertracker -h localhost -c "\dt"

# View table structure
psql -U membertrackeruser -d membertracker -h localhost -c "\d users"

# View indexes
psql -U membertrackeruser -d membertracker -h localhost -c "\di"
```

## Admin Login Credentials

**⚠️ IMPORTANT: Change these credentials after first login!**

- **Email**: `admin@membertracker.com`
- **Password**: `Admin@123`

These credentials are defined in `backend/.env` and can be customized before seeding.

## Next Steps (Phase 3)

Phase 2 is complete! Ready to proceed to Phase 3:

1. ✅ Create JWT utilities (sign, verify functions)
2. ✅ Create auth middleware to verify JWT
3. ✅ Create permission middleware for role-based access
4. ✅ Create auth service with login logic
5. ✅ Create auth controller and routes
6. ✅ Add error handling middleware
7. ✅ Test login endpoint with admin credentials

## Technical Notes

### Migration File Format
- Migrations use CommonJS format (`exports.up/exports.down`)
- This is required by node-pg-migrate when backend uses ES modules
- Migrations are executed in timestamp order

### Seed File Format
- Seed script uses ES module format (`.mjs` extension)
- Imports from backend's node_modules using relative paths
- Uses bcrypt to hash admin password (10 salt rounds)

### Index Strategy
- Single-column indexes on frequently queried fields
- Composite indexes for common query patterns
- Indexed foreign keys for JOIN performance

## Performance Considerations

- **Indexes**: 22 indexes created for optimal query performance
- **Connection Pooling**: PostgreSQL pool configured with 20 max connections
- **Constraints**: Database-level validation for data integrity
- **CASCADE Deletes**: Automatic cleanup of related records

---

**Phase 2 Status**: ✅ **COMPLETE**

**Last Updated**: March 28, 2026
