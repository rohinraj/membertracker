# Plan: Organization Member Tracking Application

## TL;DR
Build a member tracking application for a single organization where Admin/Org Leads/Team Captains manage member records, create tasks, and track progress. Regular members are data records (no login) with ID cards. Uses Node.js/Express backend, React frontend, PostgreSQL database, JWT auth, and S3 for ID card storage.

## Steps

### Phase 1: Project Setup & Infrastructure
1. Initialize backend (Express + PostgreSQL + JWT) and frontend (React + Vite) projects with folder structure
2. Set up PostgreSQL database with connection pooling (pg library)
3. Configure AWS S3 bucket for ID card storage with appropriate IAM permissions
4. Create environment configuration files (.env.example for both frontend/backend)
5. Set up database migration tool (node-pg-migrate or Knex)

**Verification**: Run backend server, connect to database successfully, verify S3 credentials

### Phase 2: Database Schema & Migrations
6. Create migration for `organizations` table (single org, but structured for potential expansion)
7. Create migration for `users` table with columns: id, email, password_hash, full_name, org_emp_id (contain alphabet and numbers), role (Admin/OrgLead/TeamCaptain/Member), phone, created_at, updated_at
8. Create migration for `members` table (non-login users) with columns: id, email, full_name, org_emp_id (contain alphabet and numbers), phone, id_card_s3_url, id_card_info (a json containing all data in id card), created_at, updated_at
9. Create migration for `teams` table with columns: id, org_id, name, captain_id (FK to users), created_at
10. Create migration for `team_members` junction table (team_id, member_id) for many-to-many relationship
11. Create migration for `tasks` table with columns: id, org_id, title, description, created_by (FK to users), scope (everyone/specific_teams), due_date, created_at, updated_at
12. Create migration for `task_assignments` table (task_id, team_id) for scoping tasks to teams
13. Create migration for `task_progress` table (task_id, member_id, status (pending/in_progress/completed), notes, updated_by (FK to users), updated_at)
14. Add indexes: users(role), teams(captain_id), team_members(team_id, member_id), task_progress(task_id), task_progress(member_id)
15. Create seed script to insert organization and initial admin user (bcrypt hashed password)

**Verification**: Run migrations successfully, verify schema in PostgreSQL, seed admin user and login

### Phase 3: Backend Authentication & Authorization
16. Install dependencies: express, pg, bcrypt, jsonwebtoken, cors, dotenv, multer, aws-sdk, helmet, express-validator
17. Create JWT utilities (sign, verify functions) in `src/utils/jwt.js`
18. Create auth middleware `src/middleware/auth.js` to verify JWT from Authorization header
19. Create permission middleware `src/middleware/permissions.js` with `requireRole(...roles)` function
20. Create auth service `src/services/auth.service.js` with login logic (bcrypt compare, JWT generation)
21. Create auth controller `src/controllers/auth.controller.js` with login/logout endpoints
22. Create auth routes `src/routes/auth.routes.js` - POST /api/auth/login, POST /api/auth/logout
23. Add error handling middleware to catch 401/403 errors

**Verification**: Test login endpoint with admin credentials, verify JWT token returned, test protected endpoints with/without token

### Phase 4: Backend - User & Member Management (*parallel with Phase 5*)
24. Create user service `src/services/user.service.js` - CRUD operations for system users (Admin/OrgLead/TeamCaptain)
25. Create member service `src/services/member.service.js` - CRUD operations for members (tracked people)
26. Create S3 upload utility `src/utils/s3.js` with functions: uploadFile, getSignedUrl, deleteFile
27. Create file upload middleware using multer for memory storage (buffer to S3, not disk)
28. Create user controller `src/controllers/user.controller.js` - endpoints for managing system users
29. Create member controller `src/controllers/member.controller.js` with ID card upload endpoint
30. Create user routes - GET /api/users (list), POST /api/users (create), PATCH /api/users/:id (update), DELETE /api/users/:id
31. Create member routes - GET /api/members (list with pagination), POST /api/members (create), PATCH /api/members/:id (update), DELETE /api/members/:id, POST /api/members/:id/upload-id-card
32. Add permission checks: Admin can do all operations; OrgLead can view all but only update members; TeamCaptain can only update members in their teams

**Verification**: Test creating members, uploading ID cards to S3, retrieving signed URLs, test role-based access

### Phase 5: Backend - Team Management (*parallel with Phase 4*)
33. Create team service `src/services/team.service.js` - CRUD for teams, add/remove members
34. Create team controller `src/controllers/team.controller.js` 
35. Create team routes - GET /api/teams (list), POST /api/teams (create), GET /api/teams/:id/members, POST /api/teams/:id/members (add member), DELETE /api/teams/:id/members/:memberId, PATCH /api/teams/:id/captain (change captain)
36. Add permission checks: Admin/OrgLead can create/manage all teams; TeamCaptain can only view their own team and update member details

**Verification**: Test team creation, adding members to teams, retrieving team members, changing captains

### Phase 6: Backend - Task Management
37. Create task service `src/services/task.service.js` - create tasks, assign to teams, get tasks based on role
38. Create task progress service `src/services/taskProgress.service.js` - update member progress, add notes
39. Create task controller `src/controllers/task.controller.js` with role-based filtering logic
40. Create task routes:
    - POST /api/tasks (create task, Admin/OrgLead only)
    - GET /api/tasks (list tasks based on role: Admin/OrgLead see all, TeamCaptain sees their team's tasks)
    - GET /api/tasks/:id (task details)
    - PATCH /api/tasks/:id (update task, creator/Admin/OrgLead only)
    - DELETE /api/tasks/:id (delete task, Admin only)
    - GET /api/tasks/:id/progress (get all member progress for task)
    - PATCH /api/tasks/:id/progress/:memberId (update specific member's progress with notes)
41. Implement logic: when task scope='everyone', auto-create task_progress entries for all members; when scope='specific_teams', only for members in assigned teams
42. Add permission checks: TeamCaptain can only update progress for members in their team(s)

Note : If a task is assigned to a team,each members progress can be Updated not only for team progress. 
**Verification**: Create tasks with different scopes, verify auto-population of task_progress, test updating progress with notes, verify role-based filtering

### Phase 7: Frontend - Setup & Authentication
43. Initialize React app with Vite (npm create vite@latest frontend -- --template react)
44. Install dependencies: react-router-dom, axios, @tanstack/react-query, react-hook-form, zustand (state management)
45. Create folder structure: src/components, src/pages, src/services, src/hooks, src/stores, src/utils
46. Create Axios instance with baseURL and interceptor to add JWT from localStorage
47. Create auth store `src/stores/useAuthStore.js` with Zustand (login, logout, user state)
48. Create auth service `src/services/authService.js` wrapping login/logout API calls
49. Create ProtectedRoute component that checks auth state and redirects to login
50. Create RoleBasedRoute component that checks user.role and shows 403 for unauthorized
51. Create Login page `src/pages/Login.jsx` with form (email, password) using react-hook-form
52. Set up React Router with routes structure

**Verification**: Login successfully, JWT stored in localStorage, protected routes redirect when not authenticated

### Phase 8: Frontend - Member Management UI
53. Create member service `src/services/memberService.js` - API calls for member CRUD
54. Create MemberList page `src/pages/MemberList.jsx` with table/grid view, search, pagination
55. Create MemberForm component `src/components/MemberForm.jsx` for create/edit with ID card upload
56. Create useMembers hook with React Query for fetching/mutating members
57. Add file upload component for ID card with preview and S3 upload progress
58. Create MemberDetail page showing member info and ID card image (signed URL from S3)
59. Add conditional rendering based on role: Admin/OrgLead can edit all; TeamCaptain can only edit team members

**Verification**: View member list, create new member with ID card upload, edit member, verify role-based access

### Phase 9: Frontend - Team Management UI
60. Create team service `src/services/teamService.js` - API calls for team operations
61. Create TeamList page `src/pages/TeamList.jsx` showing all teams with captain names
62. Create TeamForm component for creating/editing teams
63. Create TeamDetail page showing team members with add/remove functionality
64. Create member selection component for adding members to teams (multi-select dropdown or modal)
65. Add change captain functionality (dropdown of eligible users: existing TeamCaptains or promote member)
66. Create useTeams hook with React Query

**Verification**: Create team, assign captain, add members to team, remove members, view team details

### Phase 10: Frontend - Task Management UI
67. Create task service `src/services/taskService.js` - API calls for task operations
68. Create TaskList page `src/pages/TaskList.jsx` with filters (scope, status, date)
69. Create TaskForm component for creating tasks with scope selection (everyone vs specific teams)
70. If scope is specific_teams, add team multi-select component
71. Create TaskDetail page showing task info and progress table (member name, status, notes, updated by, updated at)
72. Create task progress update component (status dropdown + notes textarea) - only show to TeamCaptain for their team members, OrgLead/Admin for all
73. Add progress status indicators (pending/in_progress/completed with colors)
74. Create useTasks hook with React Query for fetching/mutating tasks
75. Add dashboard/overview page showing task summary statistics

**Verification**: Create task scoped to everyone, create task for specific teams, update member progress with notes, verify role-based editing

### Phase 11: Frontend - Dashboard & Navigation
76. Create navigation component `src/components/Navigation.jsx` with role-based menu items
77. Create Dashboard page with cards showing: total members, total tasks, pending tasks, completed tasks
78. Add quick actions on dashboard (create member, create task, view recent activity)
79. Create user profile dropdown showing logged-in user info and logout button
80. Add 404 page and 403 Forbidden page
81. Implement loading states and error boundaries

**Verification**: Navigate between all pages, verify menu items show/hide based on role, dashboard shows correct counts

### Phase 12: Polish & Security
82. Add input validation on backend using express-validator for all POST/PATCH endpoints
83. Add helmet.js middleware for security headers
84. Add rate limiting middleware to prevent brute force attacks on login
85. Add request logging middleware (morgan or winston)
86. Add comprehensive error messages on frontend with toast notifications (react-hot-toast or similar)
87. Add confirmation dialogs for destructive actions (delete member, delete task)
88. Add data export functionality (CSV) for members and task reports
89. Test all permission boundaries: ensure TeamCaptain cannot access other teams, OrgLead cannot delete users, etc.

**Verification**: Attempt unauthorized operations (verify 403), test validation errors, export data to CSV

### Phase 13: Deployment Preparation
90. Create Docker setup (optional but recommended): Dockerfile for backend, frontend build process
91. Create production environment configuration (separate .env files)
92. Set up CORS properly for production domains
93. Configure S3 bucket policies and CloudFront CDN for ID card images (optional)
94. Create backup strategy for PostgreSQL database
95. Write README with setup instructions
96. Document API endpoints (Swagger/Postman collection optional)

**Verification**: Deploy to staging environment, test full workflow end-to-end

## Relevant Files (to be created)

**Backend**:
- `/backend/src/app.js` - Express app setup with middleware
- `/backend/src/middleware/auth.js` - JWT verification middleware
- `/backend/src/middleware/permissions.js` - Role-based access control
- `/backend/src/services/task.service.js` - Task creation, scope handling, auto-populate task_progress
- `/backend/src/services/member.service.js` - Member CRUD with team-scoped queries
- `/backend/src/utils/s3.js` - S3 upload/download/signed URL utilities
- `/backend/src/config/database.js` - PostgreSQL connection pool
- `/backend/migrations/` - All database schema migrations

**Frontend**:
- `/frontend/src/stores/useAuthStore.js` - Zustand auth store with JWT persistence
- `/frontend/src/components/ProtectedRoute.jsx` - Auth check and redirect
- `/frontend/src/components/RoleBasedRoute.jsx` - Role-based rendering
- `/frontend/src/pages/TaskDetail.jsx` - Task progress table with update capability
- `/frontend/src/components/MemberForm.jsx` - Member form with ID card upload
- `/frontend/src/services/api.js` - Axios instance with JWT interceptor
- `/frontend/src/hooks/useMembers.js` - React Query hooks for member data

## Decisions & Assumptions

1. **Single Organization**: All users/members belong to one organization (org_id still in schema for future multi-org support)
2. **Members Don't Login**: Regular members are passive data records tracked by Admin/OrgLead/TeamCaptain
3. **JWT Authentication**: Stateless auth with token in localStorage, 24-hour expiry
4. **Multi-team Membership**: Members can belong to multiple teams via junction table
5. **Task Scope Auto-population**: When task is created with scope='everyone', automatically create task_progress records for all members; for 'specific_teams', only members in assigned teams
6. **Team Captain Constraints**: Can only update member details and task progress for members in their team(s)
7. **ID Card Storage**: S3 with signed URLs (15-minute expiry) for security
8. **Soft Deletes Not Implemented**: Hard deletes with CASCADE for simplicity (can add later if needed)
9. **No Email Notifications**: Can be added in future phase
10. **Admin Seed**: Initial admin user created via database seed script with credentials in .env

## Further Considerations

1. **User Management for System Users**: Should Admin be able to create/edit/delete OrgLead and TeamCaptain users through UI, or only through database? 
   - **Recommendation**: Add user management UI for Admin to create OrgLead/TeamCaptain accounts (Phase 4 includes this)

2. **Task Reassignment**: Can tasks be reassigned to different teams after creation?
   - **Recommendation**: Allow Admin/OrgLead to edit task_assignments after creation

3. **Audit Log**: Do you need to track who made what changes (beyond task progress notes)?
   - **Recommendation**: Start without full audit log; task_progress.updated_by provides accountability for task updates

4. **Member Deactivation**: Should members be deactivatable instead of deleted (e.g., when they leave organization)?
   - **Recommendation**: Add `is_active` boolean column to members table for soft deactivation

5. **Password Reset**: How should password reset work for system users?
   - **Recommendation**: Admin can reset passwords for OrgLead/TeamCaptain; implement self-service password reset in future phase
