# ProjectSphere

A full-stack, real-time collaborative project management app built for **CodeAlpha — Full
Stack Development Internship, Task 3 (Project Management Tool)**. It is a Trello/Asana-style
Kanban workspace: create projects, invite teammates, organise work on drag-and-drop boards,
discuss tasks with @mentions, upload attachments, and receive live updates.

## Screenshots

No images are committed yet. Add them under [`docs/`](docs/README.md); `docs/README.md`
lists the suggested screens and file names.

## Features (mapped to the CodeAlpha task)

| Task requirement | Status | Where |
| --- | --- | --- |
| Authentication (register / login / logout) | Done | `backend/controllers/authController.js`, JWT in an httpOnly cookie |
| Users & profiles | Done | `backend/controllers/userController.js`, `frontend/src/pages/Profile.jsx` |
| Projects (create / edit / delete) | Done | `backend/controllers/projectController.js`, `Projects.jsx` |
| Invite members + roles | Done | owner / admin / member, `POST /api/projects/:id/members` |
| Kanban board with columns | Done | create/rename/reorder/delete columns, `@dnd-kit` drag-and-drop |
| Tasks (full detail) | Done | title, description, assignees, priority, due date, labels, checklist, attachments |
| Comments + @mentions | Done | `backend/controllers/taskController.js`, `TaskModal` |
| Activity log | Done | `backend/services/activityService.js`, per-task history |
| Real-time notifications | Done | Socket.IO, unread badge, `Notifications.jsx` |
| Real-time board sync | Done | Socket.IO project rooms, `task:*` / `column:*` events |
| Dashboard (my tasks, deadlines) | Done | `backend/controllers/dashboardController.js`, `Dashboard.jsx` |
| Responsive UI, dark mode, toasts | Done | Tailwind layout, skeleton/empty states |

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, Tailwind CSS 3, React Router 6, Axios, `@dnd-kit`, Socket.IO client |
| Backend | Node.js, Express 4, Socket.IO, express-validator, helmet, CORS, express-rate-limit |
| Database | MongoDB + Mongoose 8 |
| Auth | JWT (httpOnly cookie) + bcryptjs |
| Uploads | Multer (images only, max 5 MB), stored in `backend/uploads` |

## Project structure

```text
CodeAlpha_ProjectManagementTool/
├── backend/                 # Express + Mongoose API + Socket.IO
│   ├── config/              # env.js, db.js
│   ├── controllers/         # auth, users, projects, columns, tasks, dashboard, ...
│   ├── middleware/          # auth, validate, upload, error
│   ├── models/              # User, Project, ProjectMember, Column, Task, Comment, Activity, Notification
│   ├── routes/              # REST routes mounted under /api
│   ├── services/            # activityService, notificationService
│   ├── sockets/             # socket auth + project rooms
│   ├── uploads/             # local upload storage
│   ├── seed.js              # guarded demo-data generator
│   └── .env.example
├── frontend/                # React + Vite single-page app
│   ├── src/
│   │   ├── api/             # axios client + endpoint wrappers
│   │   ├── components/      # Sidebar, TaskCard, TaskModal, BoardColumn, ...
│   │   ├── context/         # Auth, Socket, Notification, Toast, Theme
│   │   └── pages/           # Login, Dashboard, Projects, ProjectBoard, Notifications, Profile
│   └── .env.example
├── docs/                    # screenshots + the original assignment brief
├── package.json             # root scripts (auto-install, dev, seed, build, start)
└── README.md
```

## Setup and run (tested on Windows PowerShell, Node 18+)

```powershell
# 1. Install everything (root + backend + frontend via postinstall)
npm install

# 2. Create the backend env file, then set MONGODB_URI and JWT_SECRET
Copy-Item backend/.env.example backend/.env
notepad backend/.env

# 3. Seed demo data into an EMPTY database
npm run seed

# 4. Start API (http://localhost:5000) and client (http://localhost:5173)
npm run dev
```

Open <http://localhost:5173>. API health: <http://localhost:5000/api/health>.

| Command | Description |
| --- | --- |
| `npm run dev` | API + client together |
| `npm run dev:server` | API only (nodemon) |
| `npm run dev:client` | Vite client only |
| `npm run seed` | Seed an empty database |
| `npm run seed:force` | Reset an existing database and re-seed |
| `npm run build` | Production build of the client |
| `npm start` | Start the API |

> The seed script **refuses to run** when the target database already contains users (and
> when `NODE_ENV=production`) unless you explicitly pass `--force` or set `SEED_FORCE=true`.
> Use `npm run seed:force`, or `SEED_FORCE=true npm run seed`, to reset a non-empty database.
> This prevents accidentally wiping real data.

## Environment variables

### `backend/.env`

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime mode |
| `PORT` | `5000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/codealpha_pm` | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | `dev_secret_change_me` | **Change this** |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS / socket origin |

### `frontend/.env` (optional)

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | API base URL (keep `/api` to use the Vite proxy) |
| `VITE_SOCKET_URL` | — | Only if the socket server is on a different origin |

## Demo accounts (after `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Owner | `alice@example.com` | `password123` |
| Admin | `bob@example.com` | `password123` |
| Member | `carol@example.com` | `password123` |
| Member | `dave@example.com` | `password123` |

## API reference

All responses use the shape `{ success, message, data }`. Protected routes require the auth
cookie. Errors use the matching HTTP status (`400/401/403/404/409/500`).

### Auth — `/api/auth`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/register` | Create an account and start a session |
| POST | `/login` | Log in |
| POST | `/logout` | Clear the auth cookie |
| GET | `/me` | Current authenticated user |

### Users — `/api/users`

| Method | Path | Description |
| --- | --- | --- |
| GET | `/search?q=` | Search users to invite |
| GET | `/me` | Current profile |
| PUT | `/me` | Update profile (name, username, email, bio, avatar) |
| GET | `/:id` | Public user by id |

### Projects — `/api/projects`

| Method | Path | Description |
| --- | --- | --- |
| GET | `/` | Projects I belong to (with counts) |
| POST | `/` | Create project (owner gets default columns) |
| GET | `/:id` | Project details |
| PUT | `/:id` | Update project (owner/admin) |
| DELETE | `/:id` | Delete project and related data (owner/admin) |
| GET | `/:id/members` | List members |
| POST | `/:id/members` | Invite by username or email (owner/admin) |
| DELETE | `/:id/members/:userId` | Remove member / leave project |
| GET | `/:id/columns` | List board columns |
| POST | `/:id/columns` | Create a column |
| GET | `/:id/tasks` | Tasks for a project (ordered) |

### Columns — `/api/columns`

| Method | Path | Description |
| --- | --- | --- |
| PUT | `/:id` | Rename / reorder a column |
| DELETE | `/:id` | Delete a column (and its tasks) |

### Tasks & comments — `/api`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/tasks` | Create task |
| GET | `/tasks/:id` | Task detail + activity |
| PUT | `/tasks/:id` | Edit / move / reorder task |
| DELETE | `/tasks/:id` | Delete (creator or owner/admin) |
| GET | `/tasks/:id/comments` | List comments |
| POST | `/tasks/:id/comments` | Add comment (@mentions notify) |
| DELETE | `/comments/:id` | Delete own comment (or owner/admin) |

### Notifications & dashboard

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/notifications` | Notifications + unread count |
| PUT | `/api/notifications/:id/read` | Mark one read |
| PUT | `/api/notifications/read-all` | Mark all read |
| GET | `/api/dashboard/my-tasks` | My tasks across projects + stats |
| GET | `/api/dashboard/activity` | Recent activity across my projects |

### Uploads — `/api/uploads`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/` | Multipart upload, field name `file` (jpg/png/webp/gif, max 5 MB) |

## Socket.IO events

The client authenticates with the same JWT cookie (or `auth.token` / `Authorization: Bearer`)
and joins a room per project: `project:<projectId>`. Membership is verified server-side.

Client → server:

| Event | Payload | Description |
| --- | --- | --- |
| `project:join` | `{ projectId }` | Join a project room (members only) |
| `project:leave` | `{ projectId }` | Leave a project room |

Server → client:

| Event | Description |
| --- | --- |
| `task:created` / `task:updated` / `task:moved` / `task:deleted` | Task changes |
| `column:created` / `column:updated` / `column:deleted` | Column changes |
| `comment:created` / `comment:deleted` | Comment changes |
| `activity:created` | New activity entry |
| `member:added` / `member:removed` | Membership changes |
| `project:updated` / `project:deleted` | Project changes |
| `notification:new` | A notification for the current user (per-user room) |

## Data models (summary)

| Model | Key fields |
| --- | --- |
| **User** | `username` (unique), `email` (unique), `passwordHash`, `name`, `avatarUrl` |
| **Project** | `name`, `description`, `color`, `ownerId` |
| **ProjectMember** | `projectId`, `userId`, `role` (`owner`/`admin`/`member`), unique compound index |
| **Column** | `projectId`, `title`, `order` |
| **Task** | `projectId`, `columnId`, title/description, `assignees[]`, `priority`, `dueDate`, `labels[]`, `checklist[]`, `order`, `createdById`, `completedAt` |
| **Comment** | `taskId`, `authorId`, `text` |
| **Activity** | `projectId`, `taskId`, `actorId`, `action`, `meta` |
| **Notification** | `recipientId`, `actorId`, `type`, `projectId`, `taskId`, `read` |

## Known limitations

- **MongoDB is required.** The default URI points at a local MongoDB, and MongoDB Atlas is
  also supported. There is no SQLite fallback; this is a deliberate deviation from the
  file-based database suggestion and must be configured before use.
- **Seeding is destructive by design**, but guarded: it refuses to wipe a non-empty database
  unless you pass `--force` / `SEED_FORCE=true`.
- Uploaded files are stored on local disk under `backend/uploads` and served at `/uploads`;
  use object storage for production.
- Socket.IO rooms and rate limits are in-memory, so the setup assumes a single API instance.
- Task completion is driven by the **Done** column: moving a task in sets `completedAt`,
  moving it out reopens it.
- No automated test suite is included; the app was verified with manual and API checks.

## Author

**SAGAR** — CodeAlpha Full Stack Development Intern
