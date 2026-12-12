const express = require('express');
const config = require('../config/env');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/config/ice - returns STUN/TURN servers for RTCPeerConnection (protected)
router.get('/ice', authMiddleware, (req, res) => {
  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];

  if (config.turn.url && config.turn.username && config.turn.credential) {
    iceServers.push({
      urls: config.turn.url,
      username: config.turn.username,
      credential: config.turn.credential
    });
  }

  res.json({ iceServers });
});

module.exports = router;
