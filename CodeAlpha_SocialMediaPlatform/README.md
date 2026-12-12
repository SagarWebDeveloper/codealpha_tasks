# ConnectSphere

A full-stack social media platform built for **CodeAlpha - Full Stack Development Internship, Task 2 (Social Media Platform)**.
Internship, Task 2 (Social Media Platform)**.

ConnectSphere combines a familiar social feed (posts, comments, likes, bookmarks,
follows, hashtags and search) with direct messaging, online presence, notifications
and an admin moderation dashboard. It is a complete MERN application.

## Screenshots

No images are committed yet. Add them to [`docs/`](docs/README.md) before submitting
— `docs/README.md` lists the suggested screens.

## Features (mapped to the CodeAlpha task)

| Task requirement | Status | Where |
| --- | --- | --- |
| User registration & login | Done | `server/controllers/authController.js`, `client/src/pages/Register.jsx`, `Login.jsx` |
| User profiles | Done | `server/controllers/userController.js`, `client/src/pages/Profile.jsx`, `EditProfile.jsx` |
| Create / edit / delete posts | Done | `server/controllers/postController.js`, `CreatePost.jsx`, `PostDetail.jsx` |
| Likes & comments | Done | `postController.js`, `commentController.js`, `PostDetail.jsx` |
| Follow / unfollow users | Done | `userController.js`, `client/src/pages/Profile.jsx` |
| Home feed & explore | Done | `GET /api/posts/feed`, `GET /api/posts/explore`, `Home.jsx`, `Explore.jsx` |
| Search (users, posts, tags) | Done | `searchController.js`, `Search`/`Explore` pages |
| Notifications | Done | `notificationController.js`, `Notifications.jsx` |
| Direct messaging | Done (REST + Socket.IO) | `messageController.js`, `server/sockets/index.js`, `Messages.jsx` |
| Admin moderation | Done | `adminController.js`, `client/src/pages/Admin.jsx` |

Extras that also work: bookmarks, hashtag pages, reported-content moderation, email
verification and password reset flows, avatar/cover uploads (local disk or Cloudinary),
and online-presence indicators.

## Tech stack

- **Frontend:** React 18, React Router, Vite, Tailwind CSS, Axios, Socket.IO client,
  react-hot-toast, lucide-react, date-fns
- **Backend:** Node.js, Express 4, Mongoose (MongoDB), JWT cookies, bcryptjs,
  express-validator, helmet, rate limiting, multer, Socket.IO
- **Optional services:** Cloudinary (image hosting), SMTP (email delivery)

## Project structure

```text
CodeAlpha_SocialMediaPlatform/
├── client/                  # React + Vite single-page app
│   ├── src/
│   │   ├── components/      # reusable UI
│   │   ├── context/         # auth + socket context
│   │   ├── hooks/
│   │   ├── layouts/         # app shell + auth shell
│   │   ├── pages/           # 18 screens (feed, profile, messages, admin, ...)
│   │   └── services/        # API + socket clients
│   └── .env.example
├── server/                  # Express + Mongoose API + Socket.IO
│   ├── config/              # env + database
│   ├── controllers/         # auth, users, posts, comments, messages, admin, ...
│   ├── middleware/          # auth, validation, uploads, rate limits, errors
│   ├── models/              # 10 Mongoose models
│   ├── routes/              # REST routes mounted under /api
│   ├── seed/                # demo data generator
│   ├── services/            # counters, email, notifications, uploads
│   ├── sockets/             # real-time chat + presence
│   ├── uploads/             # local upload fallback
│   └── .env.example
├── package.json             # npm workspaces + root scripts
└── README.md
```

## Setup and run (tested on Windows PowerShell, Node 18+)

```powershell
# 1. Install all workspace dependencies
npm install

# 2. Create the server env file, then set MONGODB_URI and JWT_SECRET
Copy-Item server/.env.example server/.env
notepad server/.env

# 3. Load demo users, posts, comments, follows and messages
npm run seed

# 4. Start API (http://localhost:5000) and client (http://localhost:5173)
npm run dev
```

Open <http://localhost:5173>. API health: <http://localhost:5000/api/health>.

Useful scripts:

| Command | Description |
| --- | --- |
| `npm run dev` | Run API + client together |
| `npm run dev:server` | API only (nodemon) |
| `npm run dev:client` | Vite client only |
| `npm run seed` | Reset the database with demo data |
| `npm run build` | Production build of the client |
| `npm run start` | Run the API in production mode |
| `npm run lint` | ESLint on the client |

> `npm run seed` **deletes all existing data** in the target database before inserting
> demo content. Only run it against a development database.

## Environment variables

Configured in `server/.env` (see [`server/.env.example`](server/.env.example)). The
important ones:

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | **Yes** | MongoDB Atlas or local connection string |
| `JWT_SECRET` | **Yes** | Long random signing secret |
| `PORT` | No | API port (default `5000`) |
| `CLIENT_URL` / `CORS_ORIGINS` | No | Allowed frontend origins |
| `COOKIE_NAME`, `COOKIE_SECURE`, `COOKIE_SAME_SITE` | No | Auth cookie settings |
| `SEED_ON_START` | No | Seed automatically on boot (`false` recommended) |
| `CLOUDINARY_*` | No | Image hosting; falls back to `server/uploads` |
| `SMTP_*` / `MAIL_FROM` | No | Email delivery; without it emails are logged |
| `SEED_ADMIN_*` | No | Admin account created by `npm run seed` |

`client/.env.example` documents `VITE_API_URL` and `VITE_SOCKET_URL`; leave them empty
in development to use the Vite proxy.

## API endpoints

Base URL: `http://localhost:5000/api`. Auth uses an HTTP-only JWT cookie
(`connectsphere_token`).

### Auth

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create an account |
| POST | `/auth/login` | Public | Log in with email **or** username |
| POST | `/auth/logout` | Public | Clear the auth cookie |
| GET | `/auth/me` | User | Current user |
| PUT | `/auth/change-password` | User | Change password |
| POST | `/auth/forgot-password` | Public | Request a reset link |
| POST | `/auth/reset-password/:token` | Public | Reset password with token |
| GET | `/auth/verify-email/:token` | Public | Verify email address |
| POST | `/auth/resend-verification` | User | Resend verification email |

### Users

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/users/search?q=` | Optional | Search users |
| GET | `/users/suggested` | User | Suggested people to follow |
| PUT | `/users/profile` | User | Update profile (supports avatar/cover upload) |
| GET | `/users/:username` | Optional | Profile |
| GET | `/users/:username/posts` | Optional | A user's posts |
| GET | `/users/:username/followers` | Optional | Followers |
| GET | `/users/:username/following` | Optional | Following |
| POST | `/users/:id/follow` | User | Follow |
| DELETE | `/users/:id/follow` | User | Unfollow |

### Posts, comments, likes, bookmarks

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/posts/feed` | User | Personalized feed |
| GET | `/posts/explore` | Optional | Explore posts |
| GET | `/posts/trending` | Optional | Trending posts |
| GET | `/posts/search?q=` | Optional | Search posts |
| GET | `/posts/bookmarks` | User | Bookmarked posts |
| GET | `/posts/tag/:tag` | Optional | Posts by hashtag |
| POST | `/posts` | User | Create post (text + images) |
| GET | `/posts/:id` | Optional | Single post |
| PUT | `/posts/:id` | Owner | Edit post |
| DELETE | `/posts/:id` | Owner/Admin | Delete post |
| POST | `/posts/:id/like` | User | Like |
| DELETE | `/posts/:id/like` | User | Unlike |
| POST | `/posts/:id/bookmark` | User | Bookmark |
| DELETE | `/posts/:id/bookmark` | User | Remove bookmark |
| GET | `/posts/:id/comments` | Optional | List comments |
| POST | `/posts/:id/comments` | User | Add comment |
| DELETE | `/comments/:id` | Owner/Admin | Delete comment |

### Messages & notifications

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/messages/unread-count` | User | Unread message count |
| GET | `/messages/conversations` | User | Conversation list |
| POST | `/messages/conversations` | User | Get or create conversation |
| GET | `/messages/conversations/:id/messages` | User | Messages in a conversation |
| POST | `/messages/conversations/:id/messages` | User | Send a message (REST) |
| PUT | `/messages/conversations/:id/read` | User | Mark conversation read |
| GET | `/notifications` | User | List notifications |
| GET | `/notifications/unread-count` | User | Unread count |
| PUT | `/notifications/read-all` | User | Mark all read |
| PUT | `/notifications/:id/read` | User | Mark one read |
| DELETE | `/notifications/:id` | User | Delete notification |
| POST | `/reports` | User | Report a user/post/comment |
| GET | `/search?q=` | Optional | Unified search |

### Admin

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/admin/stats` | Admin | Platform statistics |
| GET | `/admin/users` | Admin | List users |
| PATCH | `/admin/users/:id/ban` | Admin | Ban / unban |
| DELETE | `/admin/users/:id` | Admin | Delete user |
| GET | `/admin/posts` | Admin | List posts |
| PATCH | `/admin/posts/:id/visibility` | Admin | Hide / unhide |
| DELETE | `/admin/posts/:id` | Admin | Delete post |
| GET | `/admin/reports` | Admin | List reports |
| PATCH | `/admin/reports/:id` | Admin | Resolve report |

### Real-time (Socket.IO) events

Authenticated with the same HTTP-only cookie. Server → client:
`presence:init`, `presence:update`, `chat:message`, `chat:typing`, `chat:seen`,
`chat:notify`, `chat:conversation-updated`, `chat:error`. Client → server:
`presence:list`, `chat:join`, `chat:leave`, `chat:message`, `chat:typing`, `chat:seen`.

## Data models (summary)

| Model | Purpose |
| --- | --- |
| **User** | Account, profile fields, avatar/cover, followers/following counts, role, ban + email-verification state |
| **Post** | Author, content, images, hashtags, mentions, like/comment/bookmark counts, hidden flag |
| **Comment** | Post + author + content (+ parent for replies) |
| **Like** | Unique user↔post like |
| **Follow** | Unique follower↔following relationship |
| **Bookmark** | Saved posts per user |
| **Conversation** | Two participants, last message reference |
| **Message** | Conversation, sender, text, `readBy` |
| **Notification** | Recipient, actor, type, target |
| **Report** | Reporter, target type/id, reason, status |

## Demo data

`npm run seed` creates demo users, posts, comments, likes, follows, notifications,
conversations, messages and one admin account. Seeded credentials (local demos only):

- **Admin:** `admin@connectsphere.dev` / `Admin123!`
- **Demo users:** `alex@connectsphere.dev`, `maya@connectsphere.dev`,
  `sam@connectsphere.dev`, `luna@connectsphere.dev`, `noah@connectsphere.dev`,
  `priya@connectsphere.dev`, `ethan@connectsphere.dev` — all with password `Demo123!`

Override the admin/seed defaults via `SEED_ADMIN_*` in `server/.env`.

## Known limitations

- **MongoDB is required.** The project uses MongoDB/Mongoose, not SQLite. Provide a
  reachable `MONGODB_URI` (for example a free MongoDB Atlas cluster) before running.
  This is a deliberate deviation from the file-based database suggestion.
- **`npm run seed` is destructive** — it clears every collection in the target
  database before inserting demo data.
- Cloudinary and SMTP are optional. Without them, uploads are written to
  `server/uploads` (not durable on redeploys) and emails are logged to the console;
  in development the API also returns `devVerificationUrl` / `devResetUrl`.
- Online presence and rate limiting are held in memory, so they assume a single
  server instance.
- No automated test suite is included; the project was verified with manual and API
  checks.

## Author

**SAGAR** — CodeAlpha Full Stack Development Intern
