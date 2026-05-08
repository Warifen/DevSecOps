const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { register, login } = require('../controllers/auth.controller');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

const emailRules = body('email')
  .isEmail().withMessage('Invalid email')
  .normalizeEmail();

const passwordRules = body('password')
  .isLength({ min: 8 }).withMessage('Password must be at least 8 characters');

router.post('/register', [emailRules, passwordRules, validate], register);
router.post('/login', authLimiter, [emailRules, passwordRules, validate], login);

module.exports = router;
