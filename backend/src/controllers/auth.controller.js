const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { generate2FACode, generateResetToken, hashToken, safeCompare } = require('../utils/tokens');
const { send2FACode, sendResetLink } = require('../utils/email');

const BCRYPT_ROUNDS = 12;
const TFA_TTL_MINUTES = 5;
const TFA_MAX_ATTEMPTS = 5;
const RESET_TTL_MINUTES = 60;

// ── REGISTER ─────────────────────────────────────────────
async function register(req, res) {
  const { email, password } = req.body;
  try {
    const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (rows.length > 0) return res.status(409).json({ error: 'Email already registered' });

    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const [result] = await pool.query(
      'INSERT INTO users (email, password) VALUES (?, ?)',
      [email, hash],
    );

    // Auto-login on register (no 2FA on first signup)
    const token = sessionToken(result.insertId);
    return res.status(201).json({ token });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ error: 'Registration failed' });
  }
}

// ── LOGIN STEP 1: validate password → send 2FA code ─────
async function login(req, res) {
  const { email, password } = req.body;
  try {
    const [rows] = await pool.query(
      'SELECT id, password, email FROM users WHERE email = ?',
      [email],
    );

    if (rows.length === 0) {
      await bcrypt.hash(password, BCRYPT_ROUNDS); // constant-time
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    // Generate 2FA code, hash it, store with expiry
    const code = generate2FACode();
    const codeHash = hashToken(code);
    const expires = new Date(Date.now() + TFA_TTL_MINUTES * 60 * 1000);

    await pool.query(
      `UPDATE users SET tfa_code_hash = ?, tfa_expires = ?, tfa_attempts = 0 WHERE id = ?`,
      [codeHash, expires, user.id],
    );

    // Fire-and-forget email send — never block the response on SMTP/API latency.
    // The code is already persisted in DB, and on failure it will at least be
    // visible in stdout via the email module's logger fallback.
    send2FACode(user.email, code).catch(e =>
      console.error('[2fa] email send failed:', e.message)
    );

    // Short-lived challenge token (proves user passed step 1)
    const challengeToken = jwt.sign(
      { userId: user.id, type: '2fa-challenge' },
      process.env.JWT_SECRET,
      { expiresIn: `${TFA_TTL_MINUTES}m` },
    );

    return res.json({
      requires_2fa: true,
      challenge_token: challengeToken,
      message: 'Code envoyé par email',
    });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
}

// ── LOGIN STEP 2: verify code → issue session JWT ────────
async function verify2FA(req, res) {
  const { challenge_token, code } = req.body;
  if (!challenge_token || !code) {
    return res.status(400).json({ error: 'Missing challenge or code' });
  }

  let payload;
  try {
    payload = jwt.verify(challenge_token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Challenge expired, please login again' });
  }
  if (payload.type !== '2fa-challenge') {
    return res.status(401).json({ error: 'Invalid challenge' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, tfa_code_hash, tfa_expires, tfa_attempts FROM users WHERE id = ?',
      [payload.userId],
    );
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' });

    const u = rows[0];
    if (!u.tfa_code_hash || !u.tfa_expires) {
      return res.status(401).json({ error: 'No active code, please login again' });
    }
    if (new Date(u.tfa_expires) < new Date()) {
      await pool.query('UPDATE users SET tfa_code_hash = NULL, tfa_expires = NULL WHERE id = ?', [u.id]);
      return res.status(401).json({ error: 'Code expired, please login again' });
    }
    if (u.tfa_attempts >= TFA_MAX_ATTEMPTS) {
      await pool.query('UPDATE users SET tfa_code_hash = NULL, tfa_expires = NULL WHERE id = ?', [u.id]);
      return res.status(429).json({ error: 'Too many attempts, please login again' });
    }

    const incomingHash = hashToken(String(code).trim());
    if (!safeCompare(incomingHash, u.tfa_code_hash)) {
      await pool.query('UPDATE users SET tfa_attempts = tfa_attempts + 1 WHERE id = ?', [u.id]);
      return res.status(401).json({ error: 'Invalid code' });
    }

    // Success — clear code, issue real JWT
    await pool.query(
      'UPDATE users SET tfa_code_hash = NULL, tfa_expires = NULL, tfa_attempts = 0 WHERE id = ?',
      [u.id],
    );
    const token = sessionToken(u.id);
    return res.json({ token });
  } catch (err) {
    console.error('verify2FA error:', err);
    return res.status(500).json({ error: 'Verification failed' });
  }
}

// ── FORGOT PASSWORD ──────────────────────────────────────
async function forgotPassword(req, res) {
  const { email } = req.body;
  // Always return 200 to prevent email enumeration
  try {
    const [rows] = await pool.query('SELECT id, email FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.json({ message: 'Si ce compte existe, un email a été envoyé.' });
    }
    const user = rows[0];

    const { token, hash } = generateResetToken();
    const expires = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000);
    await pool.query(
      'UPDATE users SET reset_token_hash = ?, reset_expires = ? WHERE id = ?',
      [hash, expires, user.id],
    );

    const baseUrl = process.env.FRONTEND_URL || 'http://localhost';
    const link = `${baseUrl.replace(/\/$/, '')}/reset-password?token=${token}`;

    sendResetLink(user.email, link).catch(e =>
      console.error('[reset] email send failed:', e.message)
    );

    return res.json({ message: 'Si ce compte existe, un email a été envoyé.' });
  } catch (err) {
    console.error('forgotPassword error:', err);
    return res.json({ message: 'Si ce compte existe, un email a été envoyé.' });
  }
}

// ── RESET PASSWORD ───────────────────────────────────────
async function resetPassword(req, res) {
  const { token, password } = req.body;
  if (!token || !password) return res.status(400).json({ error: 'Missing token or password' });
  if (password.length < 8) return res.status(422).json({ error: 'Password too short' });

  try {
    const tokenHash = hashToken(token);
    const [rows] = await pool.query(
      'SELECT id, reset_expires FROM users WHERE reset_token_hash = ?',
      [tokenHash],
    );
    if (rows.length === 0) return res.status(401).json({ error: 'Invalid or expired token' });

    const user = rows[0];
    if (new Date(user.reset_expires) < new Date()) {
      await pool.query(
        'UPDATE users SET reset_token_hash = NULL, reset_expires = NULL WHERE id = ?', [user.id],
      );
      return res.status(401).json({ error: 'Token expired' });
    }

    const newHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await pool.query(
      `UPDATE users SET password = ?, reset_token_hash = NULL, reset_expires = NULL,
        tfa_code_hash = NULL, tfa_expires = NULL WHERE id = ?`,
      [newHash, user.id],
    );

    return res.json({ message: 'Mot de passe réinitialisé avec succès' });
  } catch (err) {
    console.error('resetPassword error:', err);
    return res.status(500).json({ error: 'Reset failed' });
  }
}

// ── helpers ──────────────────────────────────────────────
function sessionToken(userId) {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' },
  );
}

module.exports = { register, login, verify2FA, forgotPassword, resetPassword };
