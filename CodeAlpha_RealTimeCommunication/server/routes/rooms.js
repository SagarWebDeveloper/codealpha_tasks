const express = require('express');
const crypto = require('crypto');
const store = require('../config/store');
const { authMiddleware } = require('../middleware/auth');
const { isValidRoomId } = require('../middleware/validate');

const router = express.Router();

// POST /api/rooms - create a new room (protected)
router.post('/', authMiddleware, async (req, res) => {
  try {
    // Short, URL-friendly room id; share the full invite link from the client.
    let roomId = crypto.randomUUID().slice(0, 8);
    for (let i = 0; i < 5; i += 1) {
      const exists = await store.findRoomById(roomId);
      if (!exists) break;
      roomId = crypto.randomUUID().slice(0, 8);
    }

    const room = await store.createRoom({
      roomId,
      host: String(req.user.id || req.user._id),
      hostName: req.user.name
    });

    return res.status(201).json({
      roomId: room.roomId,
      host: { id: room.host, name: room.hostName },
      createdAt: room.createdAt
    });
  } catch (err) {
    console.error('[rooms/create]', err.message);
    return res.status(500).json({ error: 'Could not create room.' });
  }
});

// GET /api/rooms/:id - validate and get details (protected)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidRoomId(id)) return res.status(400).json({ error: 'Invalid room id.' });

    const room = await store.findRoomById(id);
    if (!room) return res.status(404).json({ error: 'Room not found.' });

    return res.json({
      roomId: room.roomId,
      host: { id: room.host, name: room.hostName },
      createdAt: room.createdAt,
      active: room.active
    });
  } catch (err) {
    console.error('[rooms/get]', err.message);
    return res.status(500).json({ error: 'Could not fetch room.' });
  }
});

module.exports = router;
