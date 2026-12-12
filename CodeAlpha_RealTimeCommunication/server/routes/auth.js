const express = require('express');
const bcrypt = require('bcryptjs');
const store = require('../config/store');
const { authMiddleware, signToken } = require('../middleware/auth');
const { sanitizeText, isValidEmail } = require('../middleware/validate');

const router = express.Router();

function publicUser(user) {
  return { id: String(user.id || user._id), name: user.name, email: user.email };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const name = sanitizeText(req.body.name, 60);
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');

    if (name.length < 2) return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    if (!isValidEmail(email)) return res.status(400).json({ error: 'A valid email is required.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

    const existing = await store.findUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'Email is already registered.' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await store.createUser({ name, email, passwordHash });
    const token = signToken(user);
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth/register]', err.message);
    return res.status(500).json({ error: 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');
    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await store.findUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password.' });

    const token = signToken(user);
    return res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth/login]', err.message);
    return res.status(500).json({ error: 'Login failed.' });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
