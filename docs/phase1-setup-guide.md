# Member Tracker - Phase 1 Setup Guide

## Overview

This guide documents the initial setup (Phase 1) of the Member Tracker application. The application is built with:
- **Backend**: Node.js + Express + PostgreSQL
- **Frontend**: React + Vite
- **Database**: PostgreSQL
- **Authentication**: JWT
- **File Storage**: AWS S3 (for ID cards)

## Project Structure

```
membertracker/
├── backend/                    # Node.js/Express backend
│   ├── src/
│   │   ├── config/            # Configuration files
│   │   │   └── database.js    # PostgreSQL connection pool
│   │   ├── controllers/       # Request handlers
│   │   ├── middleware/        # Auth, permissions, error handling
│   │   ├── models/            # Database models
│   │   ├── routes/            # API endpoints
│   │   ├── services/          # Business logic
│   │   ├── utils/             # Helper functions
│   │   └── app.js             # Express app setup
│   ├── uploads/               # Local uploads storage
│   │   └── id-cards/          # ID card images
│   ├── .env                   # Environment variables (DO NOT COMMIT)
│   ├── .env.example           # Environment variables template
│   ├── .gitignore             # Git ignore rules
│   ├── migrations-config.json # Migration configuration
│   ├── package.json           # Backend dependencies
│   └── server.js              # Server entry point
├── database/
│   ├── migrations/            # Database migrations
│   └── seeds/                 # Seed data scripts
├── frontend/                  # React frontend
│   ├── public/                # Static assets
│   ├── src/
│   │   ├── components/        # Reusable React components
│   │   ├── pages/             # Page components
│   │   ├── services/          # API client services
│   │   ├── hooks/             # Custom React hooks
│   │   ├── stores/            # Zustand state stores
│   │   ├── utils/             # Utility functions
│   │   ├── App.jsx            # Root component
│   │   ├── App.css            # App styles
│   │   ├── main.jsx           # React entry point
│   │   └── index.css          # Global styles
│   ├── .env                   # Frontend environment variables
│   ├── .env.example           # Environment variables template
│   ├── index.html             # HTML entry point
│   ├── package.json           # Frontend dependencies
│   └── vite.config.js         # Vite configuration
└── docs/                      # Documentation
    └── phase1-setup-guide.md  # This file
```

## Prerequisites

Before starting, ensure you have:
- Node.js (v18 or higher)
- npm (v9 or higher)
- PostgreSQL (v14 or higher)
- AWS Account (for S3 storage)
- Git

## Database Setup

### 1. Create PostgreSQL Database

```bash
# Login to PostgreSQL
sudo -u postgres psql

# Create database and user
CREATE DATABASE membertracker;
CREATE USER membertrackeruser WITH PASSWORD 'mupassword';

-- Grant all privileges on database
GRANT ALL PRIVILEGES ON DATABASE membertracker TO membertrackeruser;

-- Make user the database owner (recommended)
ALTER DATABASE membertracker OWNER TO membertrackeruser;

# Exit psql
\q
```

### 2. Verify Database Connection

```bash
# Test connection
psql -U membertrackeruser -d membertracker -h localhost
```

## Backend Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=membertracker
DB_USER=membertrackeruser
DB_PASSWORD=mupassword
DATABASE_URL=postgresql://membertrackeruser:mupassword@localhost:5432/membertracker

# JWT Configuration
JWT_SECRET=your_jwt_secret_key_here_use_random_string
JWT_EXPIRY=24h

# AWS S3 Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_aws_access_key_id
AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
S3_BUCKET_NAME=membertracker-id-cards

# CORS Configuration
FRONTEND_URL=http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**⚠️ Important**: Update `JWT_SECRET` with a strong random string for production!

### 3. Database Migrations

The project uses `node-pg-migrate` for database migrations. Migrations are stored in `/database/migrations` (at the project root level).

**Important**: Ensure your `DATABASE_URL` in `.env` matches your database credentials:
```env
DATABASE_URL=postgresql://membertrackeruser:your_password@localhost:5432/membertracker
```

Create and run migrations from the backend directory:

```bash
cd backend

# Create a new migration
npm run migrate:create <migration-name>

# Run pending migrations
npm run migrate:up

# Rollback last migration
npm run migrate:down
```

You should see output like:
```
No migrations to run!
Migrations complete!
```

### 4. Start Backend Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The backend server will start on `http://localhost:5000`.

### 5. Verify Backend is Running

Visit `http://localhost:5000/health` - you should see:

```json
{
  "status": "OK",
  "message": "Member Tracker API is running",
  "timestamp": "2026-03-28T..."
}
```

## Frontend Setup

### 1. Install Dependencies

```bash
cd frontend
npm install
```

**Note**: If you encounter issues with Vite installation due to Node version, the project files have been created manually and you can proceed with npm install using the existing package.json.

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Start Frontend Development Server

```bash
npm run dev
```

The frontend will start on `http://localhost:5173`.

### 4. Verify Frontend is Running

Visit `http://localhost:5173` - you should see the Member Tracker welcome page.

## AWS S3 Setup

### 1. Create S3 Bucket

1. Login to AWS Console
2. Navigate to S3
3. Create a new bucket named `membertracker-id-cards`
4. Configure bucket settings:
   - Block all public access: **Enabled**
   - Versioning: Optional
   - Encryption: Recommended

### 2. Create IAM User

1. Navigate to IAM → Users
2. Create new user: `membertracker-s3-user`
3. Attach policy: `AmazonS3FullAccess` (or create a custom policy with limited permissions)
4. Generate Access Keys
5. Copy `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` to backend `.env`

### 3. Configure CORS for S3 Bucket

Add CORS configuration to your S3 bucket:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["http://localhost:5173", "http://localhost:5000"],
    "ExposeHeaders": ["ETag"]
  }
]
```

## Testing the Setup

### 1. Backend Health Check

```bash
curl http://localhost:5000/health
```

Expected output:
```json
{
  "status": "OK",
  "message": "Member Tracker API is running",
  "timestamp": "2026-03-28T..."
}
```

### 2. Database Connection Test

Check backend console logs. You should see:
```
✅ Connected to PostgreSQL database
✅ Database connection successful
🚀 Server is running on port 5000
📍 Environment: development
🔗 Health check: http://localhost:5000/health
```

### 3. Frontend Test

1. Open browser at `http://localhost:5173`
2. Verify the Member Tracker page loads
3. Check console for any errors

## Common Issues and Solutions

### Issue: Database Connection Fails

**Error**: `password authentication failed for user "membertrackeruser"`

**Solution**:
1. Verify PostgreSQL is running: `sudo systemctl status postgresql`
2. Check credentials in `.env` match database user
3. Ensure database exists: `psql -l | grep membertracker`

### Issue: Permission Denied for Schema Public

**Error**: `permission denied for schema public`

**Solution**:
Run the permission fix script:
```bash
sudo -u postgres psql -f database/fix-permissions.sql
```

Or manually grant permissions:
```bash
sudo -u postgres psql
\c membertracker
ALTER DATABASE membertracker OWNER TO membertrackeruser;
\q
```

### Issue: Port Already in Use

**Error**: `Error: listen EADDRINUSE: address already in use :::5000`

**Solution**:
```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>

# Or use a different port in .env
PORT=5001
```

### Issue: Frontend Can't Connect to Backend

**Error**: Network error or CORS issues

**Solution**:
1. Verify backend is running on correct port
2. Check `FRONTEND_URL` in backend `.env` matches frontend URL
3. Verify `VITE_API_URL` in frontend `.env` is correct

### Issue: Node Version Too Old for Vite

**Error**: `Unsupported engine` when creating Vite project

**Solution**:
The frontend has been created manually with compatible versions. Just run `npm install` in the frontend directory.

## Environment Variables Summary

### Backend (.env)

| Variable | Description | Example |
|----------|-------------|---------|
| DATABASE_URL | PostgreSQL connection string | postgresql://user:pass@host:port/db |
| PORT | Backend server port | 5000 |
| NODE_ENV | Environment | development |
| DB_HOST | PostgreSQL host | localhost |
| DB_PORT | PostgreSQL port | 5432 |
| DB_NAME | Database name | membertracker |
| DB_USER | Database user | membertrackeruser |
| DB_PASSWORD | Database password | your_password |
| JWT_SECRET | JWT signing secret | random_string_here |
| JWT_EXPIRY | Token expiration | 24h |
| AWS_REGION | AWS region | us-east-1 |
| AWS_ACCESS_KEY_ID | AWS access key | AKIA... |
| AWS_SECRET_ACCESS_KEY | AWS secret key | secret... |
| S3_BUCKET_NAME | S3 bucket name | membertracker-id-cards |
| FRONTEND_URL | Frontend URL for CORS | http://localhost:5173 |

### Frontend (.env)

| Variable | Description | Example |
|----------|-------------|---------|
| VITE_API_URL | Backend API URL | http://localhost:5000/api |

## NPM Scripts

### Backend

| Script | Command | Description |
|--------|---------|-------------|
| dev | `npm run dev` | Start dev server with auto-reload |
| start | `npm start` | Start production server |
| migrate:create | `npm run migrate:create <name>` | Create new migration |
| migrate:up | `npm run migrate:up` | Run pending migrations (from backend dir) |
| migrate:down | `npm run migrate:down` | Rollback last migration (from backend dir) |

### Frontend

| Script | Command | Description |
|--------|---------|-------------|
| dev | `npm run dev` | Start Vite dev server |
| build | `npm run build` | Build for production |
| preview | `npm run preview` | Preview production build |

## Installed Dependencies

### Backend Dependencies

- **express** (v4.18+) - Web framework
- **pg** (v8.11+) - PostgreSQL client
- **bcrypt** (v5.1+) - Password hashing
- **jsonwebtoken** (v9.0+) - JWT authentication
- **cors** (v2.8+) - CORS middleware
- **dotenv** (v16.3+) - Environment variables
- **helmet** (v7.1+) - Security headers
- **express-validator** (v7.0+) - Input validation
- **morgan** (v1.10+) - HTTP request logger
- **multer** (v1.4+) - File upload handling
- **@aws-sdk/client-s3** (v3.0+) - AWS S3 SDK
- **@aws-sdk/s3-request-presigner** (v3.0+) - S3 signed URLs
- **express-rate-limit** (v7.1+) - Rate limiting

### Backend Dev Dependencies

- **nodemon** (v3.0+) - Auto-restart on file changes
- **node-pg-migrate** (v6.2+) - Database migrations

### Frontend Dependencies

- **react** (v18.2+) - React library
- **react-dom** (v18.2+) - React DOM
- **react-router-dom** (v6.20+) - Routing
- **axios** (v1.6+) - HTTP client
- **@tanstack/react-query** (v5.8+) - Data fetching/caching
- **react-hook-form** (v7.48+) - Form handling
- **zustand** (v4.4+) - State management

### Frontend Dev Dependencies

- **vite** (v5.0+) - Build tool
- **@vitejs/plugin-react** (v4.2+) - React plugin for Vite

## Next Steps (Phase 2)

After completing Phase 1 setup, the next steps are:

1. **Database Schema & Migrations** (Phase 2)
   - Create migrations for organizations, users, members, teams, tasks tables
   - Create seed script for initial admin user

2. **Backend Authentication** (Phase 3)
   - Implement JWT authentication
   - Create auth middleware
   - Build login/logout endpoints

3. **Backend APIs** (Phase 4-6)
   - User management APIs
   - Member management APIs  
   - Team management APIs
   - Task management APIs

4. **Frontend UI** (Phase 7-11)
   - Authentication pages
   - Member management UI
   - Team management UI
   - Task management UI
   - Dashboard

## Quick Reference

### Start Development Environment

```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev

# Terminal 3: PostgreSQL (if needed)
sudo systemctl start postgresql
```

### Stop Development Environment

```bash
# Stop backend: Ctrl+C in Terminal 1
# Stop frontend: Ctrl+C in Terminal 2
```

## Security Notes

1. **Never commit `.env` files** to version control
2. Use strong, unique passwords for database and JWT secret
3. Rotate AWS access keys regularly
4. Enable SSL/TLS in production
5. Use environment-specific configuration files
6. Keep dependencies updated: `npm update`

## Support and Resources

- **Express Documentation**: https://expressjs.com/
- **React Documentation**: https://react.dev/
- **Vite Documentation**: https://vitejs.dev/
- **PostgreSQL Documentation**: https://www.postgresql.org/docs/
- **AWS S3 Documentation**: https://docs.aws.amazon.com/s3/

---

**Phase 1 Status**: ✅ Complete

**Last Updated**: March 28, 2026
