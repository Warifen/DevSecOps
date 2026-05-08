const router = require('express').Router();
const { body, param } = require('express-validator');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  listEntries, getEntry, getDecryptedPassword,
  createEntry, updateEntry, deleteEntry,
} = require('../controllers/vault.controller');

router.use(authenticate);

// Custom URL validator that allows empty string
const optionalUrl = (value) => {
  if (!value || value.trim() === '') return true;
  try { new URL(value); return true; } catch { throw new Error('Invalid URL'); }
};

const createRules = [
  body('site_name').trim().notEmpty().withMessage('site_name is required').isLength({ max: 255 }),
  body('site_url').optional({ checkFalsy: true }).custom(optionalUrl).isLength({ max: 500 }),
  body('username').optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  body('password').notEmpty().withMessage('password is required'),
  body('category').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body('notes').optional({ checkFalsy: true }).trim().isLength({ max: 2000 }),
];

const updateRules = [
  body('site_name').trim().notEmpty().withMessage('site_name is required').isLength({ max: 255 }),
  body('site_url').optional({ checkFalsy: true }).custom(optionalUrl).isLength({ max: 500 }),
  body('username').optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  body('password').optional({ checkFalsy: true }).isLength({ min: 1 }),
  body('category').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body('notes').optional({ checkFalsy: true }).trim().isLength({ max: 2000 }),
];

const idParam = param('id').isInt({ min: 1 }).withMessage('Invalid id');

router.get('/', listEntries);
router.get('/:id', [idParam, validate], getEntry);
router.get('/:id/password', [idParam, validate], getDecryptedPassword);
router.post('/', [...createRules, validate], createEntry);
router.put('/:id', [idParam, ...updateRules, validate], updateEntry);
router.delete('/:id', [idParam, validate], deleteEntry);

module.exports = router;
