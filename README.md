# Member Tracker Application

A comprehensive member tracking application for organizations with role-based access control, team management, and task tracking capabilities.

## 🚀 Quick Start

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm (v9 or higher)

### Database Setup

1. Create PostgreSQL database and user:

```bash
sudo -u postgres psql

CREATE DATABASE membertracker;
CREATE USER membertrackeruser WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE membertracker TO membertrackeruser;
ALTER DATABASE membertracker OWNER TO membertrackeruser;
\q
```

2. Test database connection:

```bash
psql -U membertrackeruser -d membertracker -h localhost
```

### Backend Setup

1. Navigate to backend directory and install dependencies:

```bash
cd backend
npm install
```

2. Configure environment variables:

```bash
# Copy .env.example to .env
cp .env.example .env
```

3. **Update `.env` file** with your actual database password:

```env
DB_PASSWORD=your_secure_password
```

**⚠️ Important**: Replace `your_secure_password` with the actual password you used when creating the PostgreSQL user.

4. Test database connection:

```bash
node test-db-connection.js
```

You should see:
```
✅ Database connection successful!
✅ Query test successful!
🎉 All tests passed!
```

5. Start the backend server:

```bash
# Development mode (with auto-reload)
npm run dev

# Or production mode
npm start
```

The server will start on `http://localhost:5000`.

6. Verify the server is running:

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "OK",
  "message": "Member Tracker API is running",
  "timestamp": "2026-03-28T..."
}
```

### Frontend Setup

1. Navigate to frontend directory and install dependencies:

```bash
cd frontend
npm install
```

2. Start the frontend development server:

```bash
npm run dev
```

The frontend will start on `http://localhost:5173`.

3. Open your browser and visit `http://localhost:5173`

## 📁 Project Structure

```
membertracker/
├── backend/                 # Node.js/Express backend
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Auth, permissions, error handling
│   │   ├── models/         # Database models
│   │   ├── routes/         # API endpoints
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Helper functions
│   │   └── app.js          # Express app setup
│   ├── server.js           # Server entry point
│   ├── .env                # Environment variables
│   └── package.json        # Backend dependencies
├── database/
│   ├── migrations/         # Database migrations
│   └── seeds/              # Seed data scripts
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API client services
│   │   ├── hooks/          # Custom hooks
│   │   ├── stores/         # State management
│   │   └── utils/          # Utility functions
│   ├── .env                # Frontend environment variables
│   └── package.json        # Frontend dependencies
└── docs/                   # Documentation
    └── phase1-setup-guide.md
```

## 🔧 Common Issues and Solutions

### Issue: Database Connection Failed

**Error**: `password authentication failed for user "membertrackeruser"`

**Solution**:
1. Verify your database password is correct in `.env`
2. Test connection manually: `psql -U membertrackeruser -d membertracker -h localhost`
3. If you forgot the password, reset it:
   ```bash
   sudo -u postgres psql
   ALTER USER membertrackeruser WITH PASSWORD 'new_password';
   ```
4. Update `DB_PASSWORD` in `.env` with the new password

### Issue: Port Already in Use

**Error**: `Error: listen EADDRINUSE: address already in use :::5000`

**Solution**:
```bash
# Find and kill the process using port 5000
lsof -i :5000
kill -9 <PID>

# Or change the port in .env
PORT=5001
```

### Issue: PostgreSQL Not Running

**Error**: `Connection refused`

**Solution**:
```bash
# Start PostgreSQL service
sudo systemctl start postgresql

# Enable auto-start on boot
sudo systemctl enable postgresql

# Check status
sudo systemctl status postgresql
```

## 📚 Documentation

For detailed setup instructions and troubleshooting, see:
- [Phase 1 Setup Guide](docs/phase1-setup-guide.md)

## 🛠 Available Scripts

### Backend

| Command | Description |
|---------|-------------|
| `npm start` | Start production server |
| `npm run dev` | Start development server with auto-reload |
| `npm run migrate:create <name>` | Create new database migration |
| `npm run migrate:up` | Run pending migrations |
| `npm run migrate:down` | Rollback last migration |

### Frontend

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |

## 🔐 Security Notes

1. **Never commit `.env` files** to version control
2. Use strong, unique passwords
3. Rotate JWT secret and database passwords regularly
4. Keep dependencies updated: `npm update`

## 📝 Environment Variables

### Backend (.env)

```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=membertracker
DB_USER=membertrackeruser
DB_PASSWORD=your_secure_password
DATABASE_URL=postgresql://membertrackeruser:your_secure_password@localhost:5432/membertracker
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRY=24h
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
S3_BUCKET_NAME=membertracker-id-cards
FRONTEND_URL=http://localhost:5173
```

### Frontend (.env)

```env
VITE_API_URL=http://localhost:5000/api
```

## 🏗 Tech Stack

- **Backend**: Node.js, Express.js, PostgreSQL
- **Frontend**: React, Vite
- **Authentication**: JWT
- **State Management**: Zustand
- **Data Fetching**: TanStack Query
- **Database Migrations**: node-pg-migrate
- **File Storage**: AWS S3

## 👥 Roles and Permissions

| Role | Access Level | Capabilities |
|------|--------------|--------------|
| **Admin** | Full Access | Manage all users, teams, tasks, and system settings |
| **Org Lead** | High Access | Create tasks, view all users/teams, verify progress |
| **Team Captain** | Mid Access | Update member details and task status for their team |
| **Member** | No Login | Tracked entities with profile and ID card |

## 🎯 Features

- **User Management**: System users (Admin, Org Lead, Team Captain) with authentication
- **Member Tracking**: Track members with profiles and ID card images
- **Team Organization**: Organize members into teams with captains
- **Task Management**: Create tasks, assign to teams or all members
- **Progress Tracking**: Track member progress on tasks with notes
- **Role-Based Access Control**: Granular permissions based on user roles

## 📦 Phase 1 Status

✅ **Completed**:
- Backend project structure
- Express server setup with middleware
- PostgreSQL database connection
- Environment configuration
- Migration tool setup
- Frontend React project structure
- Vite configuration
- Documentation

## 🚧 Next Steps (Phase 2)

- Database schema design and migrations
- Seed script for initial admin user
- Authentication endpoints (login/logout)
- JWT middleware implementation

## 📄 License

ISC

## 👤 Author

Member Tracker Team

---

**Last Updated**: March 28, 2026
