const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const {
  register, login, verify2FA, forgotPassword, resetPassword,
} = require('../controllers/auth.controller');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many code verification attempts.' },
});

const forgotLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1h window
  max: 3,
  message: { error: 'Too many reset requests. Try again later.' },
});

const emailRules = body('email').isEmail().withMessage('Invalid email').normalizeEmail();
const passwordRules = body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters');
const codeRules = body('code').trim().isLength({ min: 6, max: 6 }).withMessage('Code must be 6 digits').isNumeric();
const challengeRules = body('challenge_token').isString().notEmpty().withMessage('Challenge required');
const tokenRules = body('token').isString().isLength({ min: 32 }).withMessage('Invalid token');

router.post('/register', [emailRules, passwordRules, validate], register);

// Login = 2 steps
router.post('/login',     loginLimiter,  [emailRules, passwordRules, validate], login);
router.post('/verify-2fa', verifyLimiter, [challengeRules, codeRules, validate], verify2FA);

// Password reset
router.post('/forgot-password', forgotLimiter, [emailRules, validate], forgotPassword);
router.post('/reset-password',  forgotLimiter, [tokenRules, passwordRules, validate], resetPassword);

module.exports = router;
