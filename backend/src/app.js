const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth.routes');
const vaultRoutes = require('./routes/vault.routes');
const { register, metricsMiddleware } = require('./utils/metrics');
const app = express();

// Trust the first proxy (Nginx in the frontend container) so X-Forwarded-For
// is honored and rate-limiter sees real client IPs.
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS — only allow configured frontend origin
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost',
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(metricsMiddleware);
// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use(globalLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vault', vaultRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
// 404
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Global error handler — never leak stack traces to client
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
