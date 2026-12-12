/**
 * Socket.io signaling + collaboration hub.
 *
 * Responsibilities:
 *  - Authenticate every socket with a JWT before it can join a room.
 *  - Relay WebRTC signaling (offer / answer / ICE candidates) between peers.
 *  - Track room membership and whiteboard history (in memory per process).
 *  - Broadcast chat messages and file metadata, relay file chunks (fallback path),
 *    and announce screen-sharing state changes.
 *
 * NOTE: room membership + whiteboard state live in this process. Scaling beyond
 * one Node instance requires a shared adapter (Redis) and an SFU for media.
 */
const config = require('../config/env');
const store = require('../config/store');
const { sanitizeText, isValidRoomId, isFiniteNumber } = require('../middleware/validate');
const { verifySocketToken } = require('../middleware/auth');

// Maximum number of whiteboard strokes kept for late joiners.
const MAX_BOARD_STROKES = 5000;
// Maximum size of a single relayed file chunk (base64 chars) on the socket path.
const MAX_RELAY_CHUNK = 200000;

// roomId -> { users: Map<socketId, {id,name,socketId}>, board: stroke[] }
const rooms = new Map();

function getRoom(roomId) {
  if (!rooms.has(roomId)) rooms.set(roomId, { users: new Map(), board: [] });
  return rooms.get(roomId);
}

module.exports = function registerSignaling(io) {
  // ---- JWT handshake authentication (before any event is processed) ----
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));
      socket.user = verifySocketToken(token); // { id, email, name }
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired token'));
    }
  });

  // Returns true when `targetId` is a live socket in the same room as `socket`.
  function sameRoom(socket, targetId) {
    if (typeof targetId !== 'string' || !targetId) return false;
    const target = io.sockets.sockets.get(targetId);
    return Boolean(target && target.data.roomId && target.data.roomId === socket.data.roomId);
  }

  io.on('connection', (socket) => {
    socket.data.roomId = null;

    function leaveCurrentRoom() {
      const roomId = socket.data.roomId;
      socket.data.roomId = null;
      if (!roomId) return;

      const room = rooms.get(roomId);
      if (room) {
        room.users.delete(socket.id);
        // Use io.to (not socket.to) because on `disconnect` the socket has
        // already left its rooms, so the broadcast must target the room id.
        io.to(roomId).emit('user-left', {
          socketId: socket.id,
          name: sanitizeText(socket.user.name, 60)
        });
        // Free memory once the room is empty (board history is per-session).
        if (room.users.size === 0) rooms.delete(roomId);
      }
      socket.leave(roomId);
    }

    // ----------------------------- join-room -----------------------------
    socket.on('join-room', async ({ roomId } = {}) => {
      try {
        if (!isValidRoomId(roomId)) {
          return socket.emit('error-message', { message: 'Invalid room id.' });
        }

        // Verify the room exists (created through the protected REST API).
        const roomRecord = await store.findRoomById(roomId);
        if (!roomRecord) {
          return socket.emit('room-not-found', { message: 'Room does not exist.' });
        }

        // A socket can only be in one room at a time.
        if (socket.data.roomId) leaveCurrentRoom();

        const room = getRoom(roomId);
        if (room.users.size >= config.maxRoomSize) {
          return socket.emit('room-full', {
            message: `Room is full (max ${config.maxRoomSize} participants).`
          });
        }

        socket.join(roomId);
        socket.data.roomId = roomId;
        const self = {
          id: socket.user.id,
          name: sanitizeText(socket.user.name, 60),
          socketId: socket.id
        };
        room.users.set(socket.id, self);

        // Give the newcomer the list of existing peers. The NEWCOMER then creates
        // an SDP offer to each existing peer (see client webrtc.js).
        const existingUsers = Array.from(room.users.values()).filter((u) => u.socketId !== socket.id);
        socket.emit('room-users', { roomId, users: existingUsers, self });

        // Current whiteboard state for late joiners.
        socket.emit('whiteboard-sync', { strokes: room.board });

        // Tell existing peers someone joined (they wait for the offer).
        socket.to(roomId).emit('user-joined', {
          socketId: socket.id,
          user: { id: self.id, name: self.name }
        });
      } catch (err) {
        console.error('[join-room]', err.message);
        socket.emit('error-message', { message: 'Could not join room.' });
      }
    });

    // --------------------- WebRTC signaling relay ------------------------
    // Offer: A -> server -> B. B answers and sends the answer back through us.
    socket.on('offer', ({ to, sdp } = {}) => {
      if (!sdp || !sameRoom(socket, to)) return;
      io.to(to).emit('offer', {
        from: socket.id,
        sdp,
        fromUser: { id: socket.user.id, name: sanitizeText(socket.user.name, 60) }
      });
    });

    socket.on('answer', ({ to, sdp } = {}) => {
      if (!sdp || !sameRoom(socket, to)) return;
      io.to(to).emit('answer', { from: socket.id, sdp });
    });

    socket.on('ice-candidate', ({ to, candidate } = {}) => {
      if (!candidate || !sameRoom(socket, to)) return;
      io.to(to).emit('ice-candidate', { from: socket.id, candidate });
    });

    // --------------------- Screen sharing notifications ------------------
    // Media itself is switched peer-to-peer via replaceTrack; these events only
    // drive the "screen sharing" UI/badges and separate screen tiles.
    socket.on('screen-share-started', () => {
      if (socket.data.roomId) socket.to(socket.data.roomId).emit('screen-share-started', { from: socket.id });
    });
    socket.on('screen-share-stopped', () => {
      if (socket.data.roomId) socket.to(socket.data.roomId).emit('screen-share-stopped', { from: socket.id });
    });

    // --------------------------- Media state -----------------------------
    socket.on('media-state', ({ audio, video } = {}) => {
      if (socket.data.roomId) {
        socket.to(socket.data.roomId).emit('media-state', {
          from: socket.id,
          audio: Boolean(audio),
          video: Boolean(video)
        });
      }
    });

    // ---------------------------- Whiteboard -----------------------------
    socket.on('whiteboard-draw', (stroke) => {
      const roomId = socket.data.roomId;
      if (!roomId || !stroke) return;

      const safeStroke = {
        x0: Number(stroke.x0),
        y0: Number(stroke.y0),
        x1: Number(stroke.x1),
        y1: Number(stroke.y1),
        color: sanitizeText(String(stroke.color || '#000000'), 24),
        size: Math.max(1, Math.min(40, Number(stroke.size) || 2)),
        tool: stroke.tool === 'eraser' ? 'eraser' : 'pen'
      };
      if (![safeStroke.x0, safeStroke.y0, safeStroke.x1, safeStroke.y1].every(isFiniteNumber)) return;

      const room = getRoom(roomId);
      room.board.push(safeStroke);
      if (room.board.length > MAX_BOARD_STROKES) room.board.shift();
      socket.to(roomId).emit('whiteboard-draw', safeStroke);
    });

    socket.on('whiteboard-clear', () => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      getRoom(roomId).board = [];
      socket.to(roomId).emit('whiteboard-clear');
    });

    // ------------------------------- Chat --------------------------------
    socket.on('chat-message', async ({ text } = {}) => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      const clean = sanitizeText(text, 1000);
      if (!clean) return;

      const payload = {
        from: socket.id,
        senderId: socket.user.id,
        senderName: sanitizeText(socket.user.name, 60),
        text: clean,
        ts: Date.now()
      };
      io.to(roomId).emit('chat-message', payload);

      try {
        await store.createMessage({
          roomId,
          senderId: payload.senderId,
          senderName: payload.senderName,
          type: 'chat',
          text: clean
        });
      } catch (err) {
        // Persistence is optional; never break real-time delivery because of it.
        console.warn('[chat persist]', err.message);
      }
    });

    // --------------------------- File sharing ----------------------------
    // Metadata is broadcast to the room; bytes normally travel over a per-peer
    // RTCDataChannel. `file-chunk` below is a socket relay fallback for peers
    // whose data channel is not open yet.
    socket.on('file-meta', async (meta = {}) => {
      const roomId = socket.data.roomId;
      if (!roomId) return;

      const payload = {
        from: socket.id,
        senderName: sanitizeText(socket.user.name, 60),
        id: Number.isFinite(Number(meta.id)) ? Number(meta.id) >>> 0 : 0,
        name: sanitizeText(String(meta.name || 'file'), 120),
        size: Math.max(0, Number(meta.size) || 0),
        mime: sanitizeText(String(meta.type || 'application/octet-stream'), 100),
        chunkSize: Math.max(1, Number(meta.chunkSize) || 16384),
        totalChunks: Math.max(1, Math.min(1000000, Number(meta.totalChunks) || 1))
      };

      socket.to(roomId).emit('file-meta', payload);

      try {
        await store.createMessage({
          roomId,
          senderId: socket.user.id,
          senderName: payload.senderName,
          type: 'file',
          fileName: payload.name,
          fileSize: payload.size,
          fileType: payload.mime
        });
      } catch (err) {
        console.warn('[file persist]', err.message);
      }
    });

    socket.on('file-chunk', ({ to, id, seq, chunk } = {}) => {
      if (!socket.data.roomId) return;
      if (typeof chunk !== 'string' || chunk.length === 0 || chunk.length > MAX_RELAY_CHUNK) return;
      if (!isFiniteNumber(Number(seq))) return;

      const payload = {
        from: socket.id,
        id: Number.isFinite(Number(id)) ? Number(id) >>> 0 : 0,
        seq: Number(seq) >>> 0,
        chunk
      };

      if (sameRoom(socket, to)) {
        io.to(to).emit('file-chunk', payload);
      } else {
        socket.to(socket.data.roomId).emit('file-chunk', payload);
      }
    });

    // ------------------------- Leave / disconnect ------------------------
    socket.on('leave-room', leaveCurrentRoom);
    socket.on('disconnect', leaveCurrentRoom);
  });
};


