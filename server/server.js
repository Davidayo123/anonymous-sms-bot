require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { getDatabase, closeDatabase } = require('./config/database');
const { initTwilio } = require('./services/smsProvider');

const authRoutes = require('./routes/auth');
const smsRoutes = require('./routes/sms');
const messagesRoutes = require('./routes/messages');

const app = express();
const PORT = process.env.PORT || 3000;

// ========================
// Middleware
// ========================

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
    }
  }
}));

// CORS
app.use(cors());

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Rate limiting — General
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { success: false, error: 'Too many requests. Please try again later.' }
});
app.use('/api/', generalLimiter);

// Rate limiting — SMS sending (stricter)
const smsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  message: { success: false, error: 'SMS rate limit reached. Try again in an hour.' }
});
app.use('/api/sms/', smsLimiter);

// Rate limiting — Auth (prevent brute force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { success: false, error: 'Too many login attempts. Please try again later.' }
});
app.use('/api/auth/', authLimiter);

// ========================
// Static Files
// ========================
app.use(express.static(path.join(__dirname, '..', 'public')));

// ========================
// API Routes
// ========================
app.use('/api/auth', authRoutes);
app.use('/api/sms', smsRoutes);
app.use('/api/messages', messagesRoutes);

// ========================
// SPA Fallback
// ========================
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'dashboard.html'));
});

// ========================
// Error Handler
// ========================
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error.' });
});

// ========================
// Start Server
// ========================
function startServer() {
  // Initialize database
  getDatabase();
  console.log('✅ Database initialized');

  // Initialize Twilio
  initTwilio();

  app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════╗
║                                              ║
║   🔐 Anonymous SMS Bot — Server Running      ║
║                                              ║
║   📡 http://localhost:${PORT}                   ║
║   📊 Dashboard: http://localhost:${PORT}        ║
║                                              ║
╚══════════════════════════════════════════════╝
    `);
  });
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', () => {
  closeDatabase();
  process.exit(0);
});

startServer();

module.exports = app;
