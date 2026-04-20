const express = require('express');
const authMiddleware = require('../middleware/auth');
const { getDatabase } = require('../config/database');
const { sendSMS } = require('../services/smsProvider');
const { validatePhoneNumber, validateMessage, validateSenderId } = require('../utils/validators');

const router = express.Router();

// All SMS routes require authentication
router.use(authMiddleware);

/**
 * POST /api/sms/send
 * Send an SMS message
 * Body: { to, message, senderId }
 */
router.post('/send', async (req, res) => {
  try {
    const { to, message, senderId } = req.body;

    // Validate inputs
    const phoneResult = validatePhoneNumber(to);
    if (!phoneResult.valid) {
      return res.status(400).json({ success: false, error: phoneResult.error });
    }

    const messageResult = validateMessage(message);
    if (!messageResult.valid) {
      return res.status(400).json({ success: false, error: messageResult.error });
    }

    const senderResult = validateSenderId(senderId);
    if (!senderResult.valid) {
      return res.status(400).json({ success: false, error: senderResult.error });
    }

    // Send SMS
    const result = await sendSMS(phoneResult.cleaned, messageResult.trimmed, senderResult.senderId);

    // Log to database
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO messages (user_id, recipient, message, sender_id, status, twilio_sid, error_message)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      req.user.id,
      phoneResult.cleaned,
      messageResult.trimmed,
      senderResult.senderId,
      result.status || (result.success ? 'sent' : 'failed'),
      result.sid || null,
      result.error || null
    );

    if (result.success) {
      res.json({
        success: true,
        message: 'SMS sent successfully!',
        data: {
          sid: result.sid,
          status: result.status,
          to: phoneResult.cleaned,
          senderId: senderResult.senderId,
          simulated: result.simulated || false
        }
      });
    } else {
      res.status(502).json({
        success: false,
        error: result.error || 'Failed to send SMS.',
        status: 'failed'
      });
    }
  } catch (err) {
    console.error('SMS send error:', err);
    res.status(500).json({ success: false, error: 'Internal server error.' });
  }
});

module.exports = router;
