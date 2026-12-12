/**
 * Data access layer with a MongoDB (Mongoose) backend and an automatic
 * in-memory fallback. This keeps the project runnable with ZERO external
 * services: start `npm start` and everything works. If MONGO_URI is set and
 * reachable, the same API persists to MongoDB instead.
 */
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Room = require('../models/Room');
const Message = require('../models/Message');

const memory = {
  users: new Map(),        // id -> user
  usersByEmail: new Map(), // email -> user
  rooms: new Map(),        // roomId -> room
  messages: []             // bounded chat/file metadata log
};

const MAX_MEMORY_MESSAGES = 2000;

function dbReady() {
  return mongoose.connection.readyState === 1;
}

function normalizeUser(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id || obj.id),
    name: obj.name,
    email: obj.email,
    passwordHash: obj.passwordHash,
    createdAt: obj.createdAt
  };
}

function normalizeRoom(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    roomId: obj.roomId,
    host: String(obj.host && obj.host._id ? obj.host._id : obj.host || ''),
    hostName: obj.hostName || (obj.host && obj.host.name) || '',
    createdAt: obj.createdAt,
    active: obj.active !== false
  };
}

/* ------------------------------- Users -------------------------------- */
async function findUserByEmail(email) {
  if (dbReady()) {
    const doc = await User.findOne({ email }).lean();
    return normalizeUser(doc);
  }
  return memory.usersByEmail.get(email) || null;
}

async function findUserById(id) {
  if (dbReady()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await User.findById(id).lean();
    return normalizeUser(doc);
  }
  return memory.users.get(id) || null;
}

async function createUser({ name, email, passwordHash }) {
  if (dbReady()) {
    const doc = await User.create({ name, email, passwordHash });
    return normalizeUser(doc);
  }
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash,
    createdAt: new Date()
  };
  memory.users.set(user.id, user);
  memory.usersByEmail.set(user.email, user);
  return user;
}

/* ------------------------------- Rooms -------------------------------- */
async function createRoom({ roomId, host, hostName }) {
  if (dbReady()) {
    const doc = await Room.create({ roomId, host, hostName });
    return normalizeRoom(doc);
  }
  const room = { roomId, host, hostName: hostName || '', createdAt: new Date(), active: true };
  memory.rooms.set(roomId, room);
  return room;
}

async function findRoomById(roomId) {
  if (dbReady()) {
    const doc = await Room.findOne({ roomId }).populate('host', 'name').lean();
    return normalizeRoom(doc);
  }
  return memory.rooms.get(roomId) || null;
}

/* ------------------------------ Messages ------------------------------ */
async function createMessage(data) {
  if (dbReady()) {
    return Message.create(data);
  }
  memory.messages.push({ ...data, createdAt: new Date() });
  if (memory.messages.length > MAX_MEMORY_MESSAGES) {
    memory.messages.splice(0, memory.messages.length - MAX_MEMORY_MESSAGES);
  }
  return data;
}

module.exports = {
  dbReady,
  findUserByEmail,
  findUserById,
  createUser,
  createRoom,
  findRoomById,
  createMessage
};
