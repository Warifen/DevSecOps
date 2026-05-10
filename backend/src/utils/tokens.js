const crypto = require('crypto');

/**
 * 6-digit numeric code (cryptographically secure).
 * Used for 2FA email challenge.
 */
function generate2FACode() {
  // 0-999999, padded to 6 digits
  const n = crypto.randomInt(0, 1_000_000);
  return n.toString().padStart(6, '0');
}

/**
 * Long random URL-safe token for password reset.
 * Returns { token, hash } — store hash, send token.
 */
function generateResetToken() {
  const token = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hash };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Constant-time comparison.
 */
function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

module.exports = { generate2FACode, generateResetToken, hashToken, safeCompare };
