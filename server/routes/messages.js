const express = require('express');
const authMiddleware = require('../middleware/auth');
const { getDatabase } = require('../config/database');

const router = express.Router();

// All message routes require authentication
router.use(authMiddleware);

/**
 * GET /api/messages
 * Get user's message history with pagination and optional search
 * Query params: page (default 1), limit (default 20), search, status
 */
router.get('/', (req, res) => {
  try {
    const db = getDatabase();
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const status = req.query.status || '';

    let whereClause = 'WHERE user_id = ?';
    const params = [req.user.id];

    // Add search filter
    if (search) {
      whereClause += ' AND (recipient LIKE ? OR message LIKE ? OR sender_id LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    // Add status filter
    if (status && ['sent', 'delivered', 'failed', 'pending', 'queued'].includes(status)) {
      whereClause += ' AND status = ?';
      params.push(status);
    }

    // Get total count
    const countResult = db.prepare(`SELECT COUNT(*) as total FROM messages ${whereClause}`).get(...params);
    const total = countResult.total;

    // Get paginated results
    const messages = db.prepare(`
      SELECT id, recipient, message, sender_id, status, twilio_sid, error_message, created_at
      FROM messages
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    res.json({
      success: true,
      data: {
        messages,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (err) {
    console.error('Messages fetch error:', err);
    res.status(500).json({ success: false, error: 'Internal server error.' });
  }
});

/**
 * GET /api/messages/stats
 * Get usage statistics for the current user
 */
router.get('/stats', (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.id;

    // Total messages
    const totalResult = db.prepare('SELECT COUNT(*) as total FROM messages WHERE user_id = ?').get(userId);

    // Success count
    const successResult = db.prepare(
      "SELECT COUNT(*) as count FROM messages WHERE user_id = ? AND status IN ('sent', 'delivered', 'queued')"
    ).get(userId);

    // Failed count
    const failedResult = db.prepare(
      "SELECT COUNT(*) as count FROM messages WHERE user_id = ? AND status = 'failed'"
    ).get(userId);

    // Today's messages
    const todayResult = db.prepare(
      "SELECT COUNT(*) as count FROM messages WHERE user_id = ? AND DATE(created_at) = DATE('now')"
    ).get(userId);

    // Unique sender IDs used
    const senderIdsResult = db.prepare(
      'SELECT COUNT(DISTINCT sender_id) as count FROM messages WHERE user_id = ?'
    ).get(userId);

    // Success rate
    const total = totalResult.total;
    const successRate = total > 0 ? Math.round((successResult.count / total) * 100) : 0;

    // Recent activity (last 7 days)
    const recentActivity = db.prepare(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM messages
      WHERE user_id = ? AND created_at >= datetime('now', '-7 days')
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `).all(userId);

    res.json({
      success: true,
      data: {
        totalMessages: total,
        successCount: successResult.count,
        failedCount: failedResult.count,
        todayMessages: todayResult.count,
        activeSenderIds: senderIdsResult.count,
        successRate,
        recentActivity
      }
    });
  } catch (err) {
    console.error('Stats fetch error:', err);
    res.status(500).json({ success: false, error: 'Internal server error.' });
  }
});

module.exports = router;
