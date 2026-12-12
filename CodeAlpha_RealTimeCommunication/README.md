# MeetSphere

**MeetSphere** is a real-time video conferencing and collaboration platform built with **WebRTC**, **Socket.IO**, **Node.js/Express**, and **JWT**. It provides multi-party video, screen sharing, an encrypted peer-to-peer file transfer system, a synchronized whiteboard, and in-call chat — with authentication and room access control.

The application is designed to run end to end with **zero external services**. MongoDB is optional; without configuration, the server uses an in-memory data store and works immediately. (Redis is not a dependency of this project; it is only mentioned as a scaling option for the Socket.IO adapter.)

> CodeAlpha Full Stack Development Internship — **Task 4: Real-Time Communication App**  
> Author: **SAGAR**

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running the Application](#running-the-application)
  - [First Session Walkthrough](#first-session-walkthrough)
- [Configuration](#configuration)
  - [Environment Variables](#environment-variables)
  - [Optional MongoDB Persistence](#optional-mongodb-persistence)
  - [Optional TURN Server](#optional-turn-server)
  - [HTTPS and Secure Context](#https-and-secure-context)
- [Feature Details](#feature-details)
  - [Authentication and Rooms](#authentication-and-rooms)
  - [Multi-Party Video (Mesh)](#multi-party-video-mesh)
  - [Screen Sharing](#screen-sharing)
  - [Shared Whiteboard](#shared-whiteboard)
  - [In-Call Chat](#in-call-chat)
  - [Encrypted File Transfer](#encrypted-file-transfer)
  - [Presence and Media State](#presence-and-media-state)
- [WebRTC Signaling Flow](#webrtc-signaling-flow)
- [API Reference](#api-reference)
  - [Conventions](#conventions)
  - [Authentication Endpoints](#authentication-endpoints)
  - [Room Endpoints](#room-endpoints)
  - [ICE Configuration](#ice-configuration)
  - [Health Check](#health-check)
  - [HTTP Error Responses](#http-error-responses)
- [Socket.IO Reference](#socketio-reference)
  - [Handshake Authentication](#handshake-authentication)
  - [Event Summary](#event-summary)
  - [Event Payloads](#event-payloads)
- [Data Model](#data-model)
- [Security](#security)
- [Testing and Verification](#testing-and-verification)
- [Deployment](#deployment)
- [Scaling and Limitations](#scaling-and-limitations)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)

---

## Overview

The server authenticates users, manages rooms, and relays small signaling messages (SDP and ICE). Audio, video, and file data flow **directly between browsers** over encrypted WebRTC channels, keeping the server lightweight.

| Capability | Summary |
| --- | --- |
| Video conferencing | Mesh WebRTC for up to four participants, responsive layout, per-user mute and camera controls |
| Screen sharing | Native screen capture with camera restoration, dedicated presenter tiles, and room-wide indicators |
| Collaboration | Synchronized whiteboard with pen, eraser, color, and size controls; in-call text chat |
| File sharing | Chunked, AES-GCM-encrypted peer-to-peer transfer with progress, download links, and a Socket.IO fallback |
| Security | JWT authentication, bcrypt password hashing, Helmet CSP, rate limiting, input sanitization, and same-room signaling checks |
| Operations | Health endpoint, structured error responses, optional MongoDB persistence, HTTPS-ready configuration |

**Task requirements → implementation**

| CodeAlpha requirement | Where it is implemented |
| --- | --- |
| User registration and login | `client/js/auth.js`, `server/routes/auth.js`, `server/middleware/auth.js` |
| Create / join a meeting room | `server/routes/rooms.js`, `client/js/auth.js` (lobby), `client/room.html` |
| Audio and video calling | `client/js/webrtc.js` (mesh `RTCPeerConnection`), `server/sockets/signaling.js` |
| Screen sharing | `client/js/webrtc.js` (`getDisplayMedia`, `replaceTrack`) |
| Real-time chat | `client/js/ui.js`, `server/sockets/signaling.js` |
| File sharing | `client/js/fileTransfer.js` (chunked AES-GCM over RTCDataChannel) |
| Shared whiteboard | `client/js/whiteboard.js`, `server/sockets/signaling.js` |

---

## Key Features

- **Stateless-friendly deployment** — no Redis or MongoDB is required for the demo; an in-memory store is used automatically.
- **JWT-secured REST and Socket.IO** — the same token authorizes API calls and the WebSocket handshake.
- **Room lifecycle management** — rooms are created through a protected API, validated before joining, and enforce a participant limit.
- **Peer-to-peer media** — DTLS-SRTP encrypts audio/video and SCTP data channels by default.
- **Application-layer file encryption** — AES-GCM with per-chunk IVs on top of the transport encryption.
- **Late-joiner synchronization** — new participants receive the existing whiteboard history.
- **Graceful media fallbacks** — if a camera is unavailable, the client joins audio-only; if no microphone exists, it still supports chat, whiteboard, and files.
- **TURN-ready** — optional TURN credentials can be supplied through environment variables for restrictive networks.

---

## Screenshots

Screenshots are stored in [`docs/screenshots/`](docs/screenshots) and embedded in [`docs/README.md`](docs/README.md). Add captures for the lobby, an active multi-party call, screen sharing, the whiteboard, chat, and file transfer before publishing a portfolio copy.

> No screenshots are committed by default so the repository stays lightweight. The `docs/` folder contains the placeholder guide.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript (no build step), WebRTC, Web Crypto API |
| Backend | Node.js 18+, Express 4, Socket.IO 4 |
| Authentication | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| Persistence | MongoDB with Mongoose (optional), in-memory fallback |
| Security | Helmet, `express-rate-limit`, input sanitization, HTTPS/WSS support |
| Media | Mesh topology with Google STUN servers and optional TURN |
| Tooling | npm, `node --watch` for development |

> **Why Vanilla JavaScript?** The client is small and media-driven. Avoiding a framework keeps direct access to the WebRTC APIs, removes build tooling, and makes the project easy to review, run, and deploy.

---

## Architecture

```text
+---------------------------------------------------------------------------+
|                              Browser (Client)                             |
|                                                                           |
|  index.html   ->  auth.js        (registration, login, lobby)              |
|  room.html    ->  ui.js          (tiles, chat, toasts, file list)          |
|                   webrtc.js      (peer connections, media, signaling)      |
|                   whiteboard.js  (shared canvas)                           |
|                   fileTransfer.js(encrypted chunk transfer)               |
+------------------------------------+--------------------------------------+
                                     |
                    HTTPS (REST) + WSS (Socket.IO)
                    JWT in Authorization header / socket handshake
                                     |
                                     v
+---------------------------------------------------------------------------+
|                       Node.js + Express + Socket.IO                       |
|                                                                           |
|  routes/auth.js        register / login / me                              |
|  routes/rooms.js       create room / validate room                        |
|  routes/config.js      STUN/TURN configuration                            |
|  middleware/auth.js    JWT verification (HTTP and socket)                 |
|  sockets/signaling.js  membership, SDP/ICE relay, chat, whiteboard,       |
|                        screen share and file events                       |
|  config/store.js       MongoDB (Mongoose) or in-memory data store         |
+--------------------+-----------------------------+------------------------+
                     |                             |
                     v                             v
          +----------------------+       +-------------------------+
          | MongoDB (optional)   |       | Peer connections        |
          | users, rooms, chat   |       | media + data (P2P)      |
          +----------------------+       +-------------------------+
```

**Signaling path.** The client and server exchange only room membership, Session Description Protocol (SDP) offers/answers, ICE candidates, and collaboration events.

**Media path.** Once ICE completes, audio and video stream directly between browsers. File bytes travel over per-peer RTCDataChannel connections, with Socket.IO used only as a fallback.

**Room state.** Active membership and whiteboard history are kept in the server process. Durable records (users, rooms, chat and file metadata) are stored in MongoDB when configured, or in memory otherwise.

---

## Project Structure

```text
CodeAlpha_RealTimeCommunication/
|-- package.json
|-- package-lock.json
|-- .env.example
|-- .gitignore
|-- README.md
|
|-- server/
|   |-- server.js                 # Express, HTTP(S), Socket.IO, security middleware
|   |-- config/
|   |   |-- env.js                # Environment parsing and defaults
|   |   |-- db.js                 # Optional MongoDB connection
|   |   +-- store.js              # MongoDB or in-memory data access layer
|   |-- middleware/
|   |   |-- auth.js               # JWT signing, HTTP middleware, socket verification
|   |   +-- validate.js           # Sanitization and validators
|   |-- models/
|   |   |-- User.js
|   |   |-- Room.js
|   |   +-- Message.js
|   |-- routes/
|   |   |-- auth.js
|   |   |-- rooms.js
|   |   +-- config.js
|   +-- sockets/
|       +-- signaling.js          # Signaling and collaboration hub
|
+-- client/
    |-- index.html                # Authentication and lobby
    |-- room.html                 # Call room
    |-- css/
    |   +-- styles.css
    +-- js/
        |-- auth.js               # Registration, login, lobby actions
        |-- ui.js                 # Video tiles, toasts, chat, file list
        |-- webrtc.js             # Peer connections, media, screen share
        |-- whiteboard.js         # Shared canvas
        +-- fileTransfer.js       # Chunked AES-GCM file transfer
```

---

## Getting Started

### Prerequisites

- **Node.js 18 or newer** (`node -v`)
- **npm** (bundled with Node.js)
- A modern browser: Chrome, Edge, Firefox, or Safari
- A **secure context** for camera, microphone, and screen capture:
  - `http://localhost` is treated as secure for local development.
  - Remote access requires HTTPS.

### Installation

From the project root:

```bash
npm install
```

If you prefer a clean, lockfile-driven install:

```bash
npm ci
```

### Running the Application

```bash
npm start
```

Then open <http://localhost:3000>.

For development with automatic restarts:

```bash
npm run dev
```

That is all that is required. **MongoDB and Redis are not needed** for the demo.

### First Session Walkthrough

1. Open <http://localhost:3000> and register a user.
2. Click **Create room** and copy the invite link.
3. Open the invite link in a second browser or an incognito window.
   - If you are not signed in, you are redirected to the lobby with the room code prefilled.
4. Register a second user and join the room.
5. Allow camera and microphone access.
6. Verify video, mute/unmute, camera on/off, screen sharing, the whiteboard, chat, and file transfer.
7. Leave from one tab; the other tab removes the participant tile and shows a departure notice.

> Two tabs of the same browser may share the same session. Use an incognito window or a different browser profile so each participant has a distinct token and user.

---

## Configuration

Copy the example environment file to create your local configuration:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

All variables are optional for local development. The application starts with sensible defaults when no `.env` file exists.

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP or HTTPS port |
| `NODE_ENV` | `development` | `production` enables HTTPS redirects and production warnings |
| `CLIENT_ORIGIN` | *(same origin)* | Comma-separated list of trusted client origins; leave empty for strict same-origin |
| `JWT_SECRET` | Development value | **Set a long, random value in production** |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `MONGO_URI` | *(empty)* | Optional MongoDB connection string; empty uses the in-memory store |
| `TURN_URL` | *(empty)* | Optional TURN URL, for example `turn:turn.example.com:3478` |
| `TURN_USERNAME` | *(empty)* | TURN username |
| `TURN_CREDENTIAL` | *(empty)* | TURN credential |
| `MAX_ROOM_SIZE` | `4` | Maximum participants per room (minimum enforced value is 2) |
| `USE_HTTPS` | `false` | Serve TLS directly from Node.js |
| `SSL_KEY_PATH` | *(empty)* | Path to the PEM private key when `USE_HTTPS=true` |
| `SSL_CERT_PATH` | *(empty)* | Path to the PEM certificate when `USE_HTTPS=true` |

Generate a strong JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Optional MongoDB Persistence

To persist users, rooms, and chat/file metadata, set:

```env
MONGO_URI=mongodb://127.0.0.1:27017/codealpha_realtime
```

If MongoDB is configured but unreachable, the server logs a warning and falls back to the in-memory store instead of failing to start. When MongoDB is available, the same data-access interface uses the Mongoose models automatically.

### Optional TURN Server

STUN alone works on most networks. For users behind symmetric NAT or corporate firewalls, configure TURN:

```env
TURN_URL=turn:turn.example.com:3478
TURN_USERNAME=your-username
TURN_CREDENTIAL=your-credential
```

The `/api/config/ice` endpoint returns these servers to authenticated clients. In production, prefer short-lived TURN credentials.

### HTTPS and Secure Context

Browsers require a secure context for `getUserMedia` and `getDisplayMedia`. You have two options:

1. **Recommended:** terminate TLS at a reverse proxy (nginx, Caddy, or Traefik).
2. Serve TLS directly from Node.js:

   ```env
   USE_HTTPS=true
   SSL_KEY_PATH=./certs/privkey.pem
   SSL_CERT_PATH=./certs/fullchain.pem
   ```

When `NODE_ENV=production`, the server redirects HTTP requests to HTTPS so that WebSocket connections upgrade to WSS.

---

## Feature Details

### Authentication and Rooms

- Registration validates the display name, email format, and a minimum password length of eight characters.
- Passwords are hashed with **bcrypt** (cost factor 12).
- Login returns a signed JWT containing the user ID, email, and display name.
- Every protected REST request requires `Authorization: Bearer <token>`.
- The Socket.IO handshake validates the same token before any room event is accepted.
- Rooms are created through `POST /api/rooms` and identified by a short, URL-safe code.
- A room must exist in the data store before a socket can join it.
- The server enforces the maximum room size and returns descriptive errors.

### Multi-Party Video (Mesh)

- Each participant maintains one `RTCPeerConnection` per other participant. Four users produce six connections.
- The **newest participant is the offerer** for every existing peer, which avoids offer glare during joins.
- ICE candidates are exchanged incrementally. Candidates that arrive before the remote description are queued and applied afterward.
- The interface provides a responsive grid, participant count, per-peer mute and camera indicators, and a leave control.
- If camera access fails, the client continues with microphone-only; if microphone access also fails, chat, whiteboard, and file sharing remain available.

### Screen Sharing

- Capture uses `getDisplayMedia`.
- The outgoing video track is replaced with `replaceTrack`, so no full renegotiation is required when a video sender already exists.
- If a peer has no video sender yet, the screen track is added and the connection is renegotiated.
- The presenter and remote participants receive dedicated screen tiles.
- Remote camera tiles become placeholders while a participant is presenting.
- Stopping through the application or the browser's native "Stop sharing" control restores the camera track.
- Screen-share audio is intentionally not captured; camera and microphone audio continue normally.

### Shared Whiteboard

- The canvas has an internal resolution of `1200 x 800` and scales responsively with CSS.
- Pointer events produce line segments that are broadcast as `whiteboard-draw` events.
- Tools include pen, eraser, color selection, size selection, and a clear action.
- The server validates coordinates, color, size, and tool, and stores up to 5,000 strokes per room.
- Late joiners receive `whiteboard-sync` with the current stroke history so the board is restored.
- `whiteboard-clear` clears the board for everyone and resets server history.

### In-Call Chat

- Messages are broadcast to all room participants, including the sender.
- Text is sanitized and limited to 1,000 characters.
- When MongoDB is enabled, chat and file metadata are persisted as `Message` documents.
- Persistence failures never interrupt real-time delivery.

### Encrypted File Transfer

Files are transferred **peer to peer**; the server does not store file bytes.

1. The sender splits the file into **16 KiB chunks**.
2. Each chunk is encrypted with **AES-GCM** using the Web Crypto API.
3. The encryption key is derived from the room identifier with SHA-256.
4. Every chunk uses a fresh 12-byte initialization vector.
5. Chunks are sent over an ordered `RTCDataChannel` named `files`.
6. If a peer's data channel is not open within approximately six seconds, chunks are relayed through Socket.IO as a fallback.
7. The room is notified with `file-meta` (name, size, MIME type, and chunk count).
8. Receivers reassemble chunks in order, decrypt them, build a `Blob`, and expose a download link.
9. A 100 MB limit keeps browser memory usage predictable.

**Wire format per chunk:**

```text
[ transferId : uint32 big-endian ]
[ seq        : uint32 big-endian ]
[ iv         : 12 bytes         ]
[ AES-GCM ciphertext and tag    ]
```

**Transfer controls:**

| Control | Value |
| --- | --- |
| Plaintext chunk size | 16 KiB |
| Backpressure high-water mark | 1 MiB |
| Backpressure low-water mark | 256 KiB |
| Maximum file size | 100 MB |
| Fallback wait before Socket.IO relay | Approximately 6 seconds |
| Maximum relayed chunk size | 200,000 base64 characters |

> DTLS already protects RTCDataChannel traffic. AES-GCM adds application-layer encryption. The demo derives the key from the room ID; a production system should negotiate a per-session secret, for example with ECDH, so that knowledge of the room code alone is not sufficient.

### Presence and Media State

- `user-joined` and `user-left` keep participant tiles in sync.
- `media-state` broadcasts microphone and camera changes so remote indicators stay accurate.
- `screen-share-started` and `screen-share-stopped` drive presentation tiles and notices.
- Leaving or disconnecting removes the participant, closes peer connections, and cleans up room state.

---

## WebRTC Signaling Flow

```text
Newcomer B                    Signaling Server                    Existing A
    |                                  |                                |
    |  join-room { roomId } (JWT)      |                                |
    +--------------------------------->|                                |
    |  room-users { users: [A] }       |  user-joined { B }             |
    |<---------------------------------+------------------------------->|
    |                                  |                                |
    |  1. createOffer()                |                                |
    |     setLocalDescription(offer)   |                                |
    |  offer { to: A, sdp }            |                                |
    +--------------------------------->|  offer { from: B, sdp }        |
    |                                  +------------------------------->|
    |                                  |  2. setRemoteDescription(offer)|
    |                                  |     createAnswer()             |
    |                                  |     setLocalDescription(answer)|
    |  answer { from: A, sdp }         |  answer { to: B, sdp }         |
    |<---------------------------------+--------------------------------+
    |  3. setRemoteDescription(answer) |                                |
    |                                  |                                |
    |  4. Trickle ICE candidates in both directions                     |
    |<----------------------------------------------------------------->|
    |                                  |                                |
    |  5. ICE completes: DTLS-SRTP media and SCTP data flow P2P        |
```

Implementation notes (`client/js/webrtc.js`):

1. The newcomer offers to every existing peer.
2. `setLocalDescription` starts ICE gathering; candidates are emitted as they are discovered.
3. The answerer applies the offer, creates an answer, applies it locally, and sends it back.
4. Pending candidates are flushed after the remote description is applied.
5. Screen sharing uses `replaceTrack`; new tracks trigger renegotiation.
6. `user-left` or a disconnect closes the peer connection, data channel, and tile.

---

## API Reference

### Conventions

- Base URL: `http://localhost:3000` for local development.
- All responses are JSON.
- Protected routes require `Authorization: Bearer <token>`.
- Request bodies must be valid JSON and are limited to 200 KB.

### Authentication Endpoints

#### `POST /api/auth/register`

Creates a user account and returns a token.

**Request**

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "password123"
}
```

**Response — `201 Created`**

```json
{
  "token": "<jwt>",
  "user": {
    "id": "<user-id>",
    "name": "Ada Lovelace",
    "email": "ada@example.com"
  }
}
```

**Validation**

| Field | Rule |
| --- | --- |
| `name` | At least 2 characters, maximum 60 |
| `email` | Valid address, maximum 254 characters |
| `password` | At least 8 characters |

#### `POST /api/auth/login`

**Request**

```json
{
  "email": "ada@example.com",
  "password": "password123"
}
```

**Response — `200 OK`**

```json
{
  "token": "<jwt>",
  "user": {
    "id": "<user-id>",
    "name": "Ada Lovelace",
    "email": "ada@example.com"
  }
}
```

#### `GET /api/auth/me`

Requires authentication. Returns the current user.

**Response — `200 OK`**

```json
{
  "user": {
    "id": "<user-id>",
    "name": "Ada Lovelace",
    "email": "ada@example.com"
  }
}
```

### Room Endpoints

#### `POST /api/rooms`

Requires authentication. Creates a room.

**Response — `201 Created`**

```json
{
  "roomId": "5d3f1625",
  "host": {
    "id": "<user-id>",
    "name": "Ada Lovelace"
  },
  "createdAt": "2026-01-01T12:00:00.000Z"
}
```

#### `GET /api/rooms/:id`

Requires authentication. Validates and returns room details.

**Response — `200 OK`**

```json
{
  "roomId": "5d3f1625",
  "host": {
    "id": "<user-id>",
    "name": "Ada Lovelace"
  },
  "createdAt": "2026-01-01T12:00:00.000Z",
  "active": true
}
```

Room identifiers must be 6 to 64 characters and may contain letters, digits, and hyphens.

### ICE Configuration

#### `GET /api/config/ice`

Requires authentication. Returns the STUN and TURN servers used by `RTCPeerConnection`.

**Response — `200 OK`**

```json
{
  "iceServers": [
    { "urls": "stun:stun.l.google.com:19302" },
    { "urls": "stun:stun1.l.google.com:19302" }
  ]
}
```

When TURN is configured, an additional entry containing `urls`, `username`, and `credential` is included.

### Health Check

#### `GET /api/health`

Unauthenticated liveness probe.

**Response — `200 OK`**

```json
{
  "ok": true,
  "uptime": 123.45
}
```

### HTTP Error Responses

Errors use a consistent shape:

```json
{
  "error": "Human-readable message."
}
```

| Status | Meaning |
| --- | --- |
| `400` | Invalid input, malformed JSON, or invalid room identifier |
| `401` | Missing, invalid, or expired token |
| `404` | Room or route not found |
| `409` | Email is already registered |
| `429` | Rate limit exceeded |
| `500` | Unexpected server error |

**Rate limits**

| Scope | Limit |
| --- | --- |
| Authentication routes | 30 requests per 15 minutes per IP |
| General API routes | 300 requests per 15 minutes per IP |

**Example: register and create a room**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","password":"password123"}'

curl -X POST http://localhost:3000/api/rooms \
  -H "Authorization: Bearer <jwt>"
```

> On Windows PowerShell, use `curl.exe` for these examples.

---

## Socket.IO Reference

### Handshake Authentication

The client connects with the JWT in the handshake:

```js
const socket = io({ auth: { token } });
```

The server verifies the token in `io.use(...)` before processing any room event. Invalid or missing tokens are rejected.

Every relayed signaling event is checked so that the sender and recipient belong to the same room.

### Event Summary

| Event | Direction | Purpose |
| --- | --- | --- |
| `join-room` | Client to server | Join a validated room |
| `room-users` | Server to client | Existing peers for the newcomer |
| `user-joined` | Server to client | A participant joined |
| `user-left` | Server to client | A participant left or disconnected |
| `offer` | Client to server, then relayed | SDP offer |
| `answer` | Client to server, then relayed | SDP answer |
| `ice-candidate` | Client to server, then relayed | Trickle ICE candidate |
| `media-state` | Client to server, then relayed | Microphone and camera indicators |
| `screen-share-started` | Client to server, then relayed | Presentation started |
| `screen-share-stopped` | Client to server, then relayed | Presentation stopped |
| `whiteboard-draw` | Client to server, then relayed | Draw a line segment |
| `whiteboard-clear` | Client to server, then relayed | Clear the board |
| `whiteboard-sync` | Server to client | Full board history for late joiners |
| `chat-message` | Client to server, then broadcast | In-call text message |
| `file-meta` | Client to server, then broadcast | File announcement |
| `file-chunk` | Client to server, then relayed | Encrypted chunk fallback |
| `leave-room` | Client to server | Explicit leave |
| `room-full` | Server to client | Room size limit reached |
| `room-not-found` | Server to client | Room does not exist |
| `error-message` | Server to client | Generic signaling error |

### Event Payloads

**Join and presence**

```json
// join-room (client to server)
{ "roomId": "5d3f1625" }

// room-users (server to client)
{
  "roomId": "5d3f1625",
  "users": [{ "id": "<user-id>", "name": "Ada", "socketId": "<socket-id>" }],
  "self": { "id": "<user-id>", "name": "Grace", "socketId": "<socket-id>" }
}

// user-joined (server to client)
{ "socketId": "<socket-id>", "user": { "id": "<user-id>", "name": "Grace" } }

// user-left (server to client)
{ "socketId": "<socket-id>", "name": "Grace" }
```

**WebRTC signaling**

```json
// offer (client to server)
{ "to": "<socket-id>", "sdp": { "type": "offer", "sdp": "..." } }

// offer (server to client)
{
  "from": "<socket-id>",
  "sdp": { "type": "offer", "sdp": "..." },
  "fromUser": { "id": "<user-id>", "name": "Grace" }
}

// answer
{ "to": "<socket-id>", "sdp": { "type": "answer", "sdp": "..." } }

// ice-candidate
{ "to": "<socket-id>", "candidate": { "candidate": "...", "sdpMid": "0", "sdpMLineIndex": 0 } }
```

**Collaboration**

```json
// whiteboard-draw
{
  "x0": 120,
  "y0": 240,
  "x1": 180,
  "y1": 300,
  "color": "#1f6feb",
  "size": 3,
  "tool": "pen"
}

// whiteboard-sync (server to client)
{ "strokes": [ /* array of whiteboard-draw payloads */ ] }

// chat-message (client to server)
{ "text": "Hello, everyone." }

// chat-message (broadcast)
{
  "from": "<socket-id>",
  "senderId": "<user-id>",
  "senderName": "Ada",
  "text": "Hello, everyone.",
  "ts": 1767268800000
}
```

**Files**

```json
// file-meta (client to server)
{
  "id": 3141592653,
  "name": "report.pdf",
  "size": 204800,
  "type": "application/pdf",
  "chunkSize": 16384,
  "totalChunks": 13
}

// file-meta (broadcast)
{
  "from": "<socket-id>",
  "senderName": "Ada",
  "id": 3141592653,
  "name": "report.pdf",
  "size": 204800,
  "mime": "application/pdf",
  "chunkSize": 16384,
  "totalChunks": 13
}

// file-chunk (client to server)
{
  "to": "<socket-id>",
  "id": 3141592653,
  "seq": 0,
  "chunk": "<base64-encoded encrypted frame>"
}
```

**Server validation highlights**

| Area | Rules |
| --- | --- |
| Room IDs | 6 to 64 alphanumeric or hyphen characters; room must exist |
| Names | Sanitized and limited to 60 characters |
| Chat | Sanitized and limited to 1,000 characters |
| Whiteboard | Numeric coordinates, color limited to 24 characters, size limited to 1 to 40 |
| Files | Filename limited to 120 characters, MIME type to 100, chunk count capped |
| Signaling | Relayed only between sockets in the same room |

---

## Data Model

Mongoose schemas are used when MongoDB is enabled. The in-memory store mirrors the same fields.

**User**

| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, trimmed, maximum 60 characters |
| `email` | String | Required, unique, lowercased, indexed |
| `passwordHash` | String | bcrypt hash |
| `createdAt` | Date | Defaults to the current time |

**Room**

| Field | Type | Notes |
| --- | --- | --- |
| `roomId` | String | Required, unique, indexed |
| `host` | ObjectId | References a `User` |
| `hostName` | String | Display name captured at creation |
| `createdAt` | Date | Defaults to the current time |
| `active` | Boolean | Defaults to `true` |

**Message**

| Field | Type | Notes |
| --- | --- | --- |
| `roomId` | String | Required and indexed |
| `senderId` | String | Required |
| `senderName` | String | Required |
| `type` | String | `chat` or `file` |
| `text` | String | Chat content |
| `fileName` | String | File metadata |
| `fileSize` | Number | File metadata |
| `fileType` | String | File metadata |
| `createdAt` | Date | Defaults to the current time |

> File **contents** are never stored. Only chat messages and file metadata are persisted when MongoDB is enabled. In-memory mode retains at most 2,000 message records.

---

## Security

| Area | Implementation |
| --- | --- |
| Password storage | bcrypt with cost factor 12 |
| Session tokens | Signed JWTs, verified on protected REST routes and Socket.IO handshakes |
| Transport | HTTPS/WSS in production; DTLS-SRTP for media; SCTP for data channels |
| Headers | Helmet with a restrictive Content Security Policy |
| Rate limiting | Separate limits for authentication and general API traffic |
| Input handling | Length limits, control-character stripping, angle-bracket removal, and `textContent` rendering to prevent XSS |
| Authorization | Room existence checks, participant limits, and same-room signaling validation |
| File safety | Browser-side encryption, chunk limits, and a 100 MB cap; no server-side file storage |
| Secrets | Environment-variable configuration; `.env` excluded from version control |

**Production recommendations**

- Replace the development `JWT_SECRET` with a long random value.
- Use HTTPS/WSS for all public deployments.
- Prefer `httpOnly`, `Secure`, `SameSite` cookies over `localStorage` for token storage, with CSRF protection.
- Negotiate per-session file encryption keys instead of deriving them from the room ID.
- Provide TURN credentials through a secure secret store or ephemeral credentials.
- Enable authentication and encryption at rest for MongoDB.

---

## Testing and Verification

### Health Check

```bash
curl http://localhost:3000/api/health
```

### Manual QA Checklist

- [ ] Register a user and confirm a token is returned.
- [ ] Log in with valid and invalid credentials.
- [ ] Create a room and open its invite link in a second session.
- [ ] Validate that an unknown room code is rejected.
- [ ] Join with two participants and confirm bidirectional video and audio.
- [ ] Join with a third and fourth participant and confirm the mesh and grid layout.
- [ ] Attempt a fifth join and confirm the room-full response.
- [ ] Mute and unmute; confirm the remote indicator updates.
- [ ] Disable and enable the camera; confirm the remote placeholder updates.
- [ ] Start and stop screen sharing; confirm presenter and remote screen tiles.
- [ ] Draw on the whiteboard and confirm real-time synchronization.
- [ ] Join late and confirm the whiteboard history is restored.
- [ ] Send chat messages and confirm delivery, sanitization, and timestamps.
- [ ] Send a file and confirm progress, decryption, and the download link.
- [ ] Leave from one participant and confirm tile removal and the departure notice.
- [ ] Restart the server in in-memory mode and confirm data resets as documented.

---

## Deployment

1. **Terminate TLS** at a reverse proxy (recommended) or serve it directly with `USE_HTTPS=true` and certificate paths.
2. Set `NODE_ENV=production` so HTTP requests redirect to HTTPS.
3. Set a strong `JWT_SECRET`.
4. Configure `MONGO_URI` for durable storage.
5. Add a **TURN** server for users on restrictive networks.
6. Run the process under a supervisor such as systemd, PM2, or a container orchestrator.
7. Set `CLIENT_ORIGIN` if the client is hosted on a different origin.
8. For multiple Node.js instances, add the Socket.IO **Redis adapter** with sticky sessions so room state and signaling are shared.
9. Monitor the `/api/health` endpoint.

Example production environment:

```env
NODE_ENV=production
PORT=3000
JWT_SECRET=<long-random-value>
MONGO_URI=mongodb://127.0.0.1:27017/codealpha_realtime
CLIENT_ORIGIN=https://meet.example.com
TURN_URL=turn:turn.example.com:3478
TURN_USERNAME=...
TURN_CREDENTIAL=...
MAX_ROOM_SIZE=4
```

---

## Scaling and Limitations

The default topology is a **mesh**: every participant sends one stream to every other participant. Bandwidth and CPU therefore grow linearly per client and quadratically overall. The default limit of four participants keeps this efficient.

To support larger meetings, replace media distribution with an **SFU** such as mediasoup or LiveKit:

- Each client publishes its camera, microphone, and screen once to the SFU.
- The SFU forwards streams to subscribers instead of requiring N-1 uploads per client.
- Socket.IO remains useful for membership, chat, whiteboard, and file metadata.
- SFUs also enable simulcast, bandwidth adaptation, recording, and regional scaling.

**Current limitations**

- Mesh media is limited to small rooms.
- Room presence and whiteboard history live in the server process and are lost on restart.
- File encryption uses a room-derived key; production should use a negotiated session key.
- JWTs are stored in `localStorage`, which is acceptable for a demo but not ideal for production.
- Screen-share audio is not captured.
- No recording, breakout rooms, or persistent whiteboard storage is included.

---

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| Camera or microphone prompt never appears | Use `http://localhost` or HTTPS and check browser site permissions |
| Remote video is black | Verify ICE connectivity; configure TURN for strict NAT environments |
| "Room not found" | Create the room on the same server instance; in-memory mode forgets rooms on restart |
| File transfer stalls | Wait for the data channel; the Socket.IO fallback activates after approximately six seconds |
| Two tabs share one user | Use an incognito window or a different browser profile |
| MongoDB unavailable | Leave `MONGO_URI` empty or start MongoDB; the server falls back automatically |
| Socket connection rejected | Sign in again; the token may be missing, invalid, or expired |
| HTTPS redirect loop behind a proxy | Ensure the proxy sets `X-Forwarded-Proto` correctly |

---

## Roadmap

- Add automated REST and Socket.IO integration tests to the repository.
- Introduce an optional Redis adapter for horizontally scaled signaling.
- Migrate authentication to secure, `httpOnly` cookies with CSRF protection.
- Add per-session ECDH key agreement for file encryption.
- Integrate an SFU for larger meetings and simulcast.
- Add recording, breakout rooms, and persistent whiteboard storage.

---

**Status:** Feature-complete demo. Runs end to end without MongoDB or Redis. Validated with REST, Socket.IO signaling, and browser-based manual testing.
