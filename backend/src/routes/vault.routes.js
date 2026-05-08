const router = require('express').Router();
const { body, param } = require('express-validator');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  listEntries, getDecryptedPassword, createEntry, updateEntry, deleteEntry,
} = require('../controllers/vault.controller');

// All vault routes require a valid JWT
router.use(authenticate);

const entryRules = [
  body('site_name').trim().notEmpty().withMessage('site_name is required').isLength({ max: 255 }),
  body('site_url').optional().isURL().withMessage('Invalid URL').isLength({ max: 500 }),
  body('username').optional().trim().isLength({ max: 255 }),
  body('password').trim().notEmpty().withMessage('password is required'),
  body('category').optional().trim().isLength({ max: 100 }),
  body('notes').optional().trim().isLength({ max: 2000 }),
];

const idParam = param('id').isInt({ min: 1 }).withMessage('Invalid id');

router.get('/', listEntries);
router.get('/:id/password', [idParam, validate], getDecryptedPassword);
router.post('/', [...entryRules, validate], createEntry);
router.put('/:id', [idParam, ...entryRules.map(r => r.optional()), validate], updateEntry);
router.delete('/:id', [idParam, validate], deleteEntry);

module.exports = router;
