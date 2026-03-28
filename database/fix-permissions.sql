-- Fix PostgreSQL Database Permissions for Member Tracker
-- Run this script as the postgres superuser

-- Connect to the membertracker database
\c membertracker

-- Grant schema permissions (required for PostgreSQL 15+)
GRANT ALL ON SCHEMA public TO membertrackeruser;
GRANT USAGE ON SCHEMA public TO membertrackeruser;
GRANT CREATE ON SCHEMA public TO membertrackeruser;

-- Grant table and sequence permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO membertrackeruser;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO membertrackeruser;

-- Set default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO membertrackeruser;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO membertrackeruser;

-- Alternative: Make the user the database owner (recommended)
ALTER DATABASE membertracker OWNER TO membertrackeruser;

-- Verify permissions
\du membertrackeruser
\l membertracker
