/** Strip control chars and angle brackets, trim, and cap length. */
function sanitizeText(str, maxLen = 2000) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/[\x00-\x1F\x7F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidRoomId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9-]{6,64}$/.test(id);
}

function isFiniteNumber(n) {
  return typeof n === 'number' && Number.isFinite(n);
}

module.exports = { sanitizeText, isValidEmail, isValidRoomId, isFiniteNumber };
