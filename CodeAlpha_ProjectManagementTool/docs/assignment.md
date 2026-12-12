You are a senior full-stack engineer. Build a complete, production-quality collaborative
project management web application called "CodeAlpha_ProjectManagement" (Trello/Asana clone).

TECH STACK

- Frontend: React 18 + Vite + Tailwind CSS + React Router + Axios (ES6+).
- Backend: Node.js + Express.js.
- Database: MongoDB with Mongoose.
- Auth: JWT (httpOnly cookies) + bcrypt password hashing.
- Real-time: Socket.io (server + client).
- File upload (task attachments / avatars): Multer, store locally in /uploads.
- Drag & drop: @dnd-kit/core + @dnd-kit/sortable (or react-beautiful-dnd).

FEATURES TO IMPLEMENT

1. Authentication: register, login, logout; JWT-protected API and protected frontend routes.
2. Users & Profiles: view own profile, edit name/avatar; search users to invite.
3. Projects (group projects):
   - Create, edit, delete a project (name, description, color).
   - Invite members by username/email; member roles: owner, admin, member.
   - Remove members, leave project; only owner/admin can manage members.
4. Boards (Kanban):
   - Each project has one board with columns (To Do, In Progress, Review, Done).
   - Create/rename/reorder/delete columns.
   - Drag-and-drop task cards between columns and reorder within a column.
5. Tasks:
   - Create task: title, description, column, assignees (multiple), priority
     (low/medium/high/urgent), due date, labels/tags, checklist items.
   - Edit task, move task, mark complete, delete task.
   - Task detail modal/drawer with all fields, comments, and activity.
6. Comments & communication:
   - Add and delete comments on tasks; show author avatar + time.
   - @mention members inside comments.
   - Activity log per task (created, moved, assigned, commented, completed).
7. Notifications (REAL-TIME):
   - Notify on task assigned, comment added, task moved to Done, added to project.
   - Unread badge + notifications page; delivered live via Socket.io.
8. Real-time board sync:
   - Socket.io rooms per project; when any member creates/moves/edits a task or
     column, all connected members see the update live (no refresh).
9. Dashboard:
   - "My Tasks" across all projects, upcoming/overdue deadlines, recent activity.
10. UX:
    - Modern responsive UI (sidebar + board), dark mode, toasts, loading skeletons,
      empty states, avatars, priority/label color chips, like-button style micro animations.

DATABASE MODELS

- User: username (unique), email (unique), passwordHash, name, avatarUrl, createdAt.
- Project: name, description, color, ownerId, createdAt, updatedAt.
- ProjectMember: projectId, userId, role (owner|admin|member), joinedAt;
  unique compound index (projectId, userId).
- Column: projectId, title, order (position index).
- Task: projectId, columnId, title, description, assignees [userIds],
  priority, dueDate, labels [String], checklist [{ text, done }],
  order (position), createdById, completedAt, createdAt, updatedAt.
- Comment: taskId, authorId, text, createdAt.
- Activity: projectId, taskId, actorId, action (enum), meta (object), createdAt.
- Notification: recipientId, actorId, type (enum), projectId, taskId, read (bool), createdAt.

API ENDPOINTS (all JSON, consistent { success, message, data } shape)
AUTH:

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
  USERS:
- GET /api/users/search?q=
- PUT /api/users/me (edit name/avatar)
  PROJECTS:
- GET /api/projects (my projects)
- POST /api/projects
- GET /api/projects/:id
- PUT /api/projects/:id
- DELETE /api/projects/:id
- GET /api/projects/:id/members
- POST /api/projects/:id/members (invite by username/email)
- DELETE /api/projects/:id/members/:userId
  COLUMNS:
- GET /api/projects/:id/columns
- POST /api/projects/:id/columns
- PUT /api/columns/:id (rename / reorder)
- DELETE /api/columns/:id
  TASKS:
- GET /api/projects/:id/tasks
- POST /api/tasks
- GET /api/tasks/:id
- PUT /api/tasks/:id (edit fields / move column / reorder)
- DELETE /api/tasks/:id
  COMMENTS:
- GET /api/tasks/:id/comments
- POST /api/tasks/:id/comments
- DELETE /api/comments/:id
  NOTIFICATIONS:
- GET /api/notifications
- PUT /api/notifications/:id/read
- PUT /api/notifications/read-all
  DASHBOARD:
- GET /api/dashboard/my-tasks
- GET /api/dashboard/activity

SOCKET.IO EVENTS

- Client joins room "project:<projectId>" after auth.
- Server emits: "task:created", "task:updated", "task:moved", "task:deleted",
  "column:created", "column:updated", "column:deleted", "notification:new".
- Socket auth via JWT (middleware); only members of a project receive its events.

PROJECT STRUCTURE
/backend
server.js
config/ (db.js, env.js)
models/ (User, Project, ProjectMember, Column, Task, Comment, Activity, Notification)
routes/ (auth, users, projects, columns, tasks, comments, notifications, dashboard)
controllers/
middleware/ (auth.js, upload.js, validate.js, error.js)
sockets/ (index.js)
services/ (notificationService.js, activityService.js)
uploads/
/frontend
index.html
src/ (main.jsx, App.jsx, api/, components/, pages/, context/, hooks/)
pages: Login, Register, Dashboard, Projects, ProjectBoard, TaskModal,
Notifications, Profile, NotFound
components: Sidebar, Navbar, BoardColumn, TaskCard, TaskModal, CommentList,
MemberList, NotificationBell, Avatar, Modal, Toast, ProtectedRoute
tailwind + vite config

QUALITY REQUIREMENTS

- JWT auth on all protected routes; only project members can access a project.
- Only owner/admin can edit/delete project and manage members.
- Only task creator/project owner/admin can delete a task; any member can comment.
- Validate file types (jpg/png/webp/gif) and size (max 5MB) for uploads.
- Prevent duplicate ProjectMember rows (unique compound index) and duplicate likes/joins.
- Pagination where lists can grow (tasks in project, notifications, activity).
- Consistent JSON error responses with correct HTTP status codes (400/401/403/404/409/500).
- Centralized error handler, express-validator, helmet, cors, rate limiting.
- Responsive, accessible, clean modern UI; dark mode; smooth drag-and-drop.
- Seed script with demo users, one project, members, columns, and tasks.

DELIVERABLES

- Complete working source code in a monorepo (/backend + /frontend).
- Root package.json with scripts: dev (run both via concurrently), dev:server,
  dev:client, seed, build, start.
- .env.example for backend and frontend.
- README.md: setup, feature list, API docs, socket events, screenshots placeholder.
- .gitignore: node_modules, .env, uploads, dist.
- Step-by-step run instructions:
  1. cd backend && npm install
  2. copy .env.example -> .env and set MONGODB_URI, JWT_SECRET, PORT, CLIENT_URL
  3. npm run seed
  4. npm run dev (backend on :5000)
  5. cd frontend && npm install && npm run dev (on :5173)
  6. open http://localhost:5173, register/login, create a project, drag tasks.
