const jwt = require('jsonwebtoken');
const config = require('../config/env');
const store = require('../config/store');

/** Create a signed JWT for a user ({ id, email, name }). */
function signToken(user) {
  const id = String(user.id || user._id);
  return jwt.sign(
    { sub: id, email: user.email, name: user.name },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

/** Express middleware: requires `Authorization: Bearer <token>`. */
async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Missing authentication token.' });

    const payload = jwt.verify(token, config.jwtSecret);
    const user = await store.findUserById(payload.sub);
    if (!user) return res.status(401).json({ error: 'User no longer exists.' });

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

/** Verify a JWT for a Socket.io handshake. Throws on failure. */
function verifySocketToken(token) {
  const payload = jwt.verify(token, config.jwtSecret);
  return { id: payload.sub, email: payload.email, name: payload.name };
}

module.exports = { authMiddleware, signToken, verifySocketToken };
