const db = require('../config/db');

// Get all notifications
const getNotifications = async (req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM notifications ORDER BY status DESC, created_at DESC LIMIT 50');
    
    const unreadCountRes = await db.query("SELECT COUNT(*) FROM notifications WHERE status = 'unread'");
    const unreadCount = parseInt(unreadCountRes.rows[0].count);

    res.json({
      notifications: result.rows,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
};

// Mark notification as read
const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      "UPDATE notifications SET status = 'read' WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// Mark all as read
const markAllAsRead = async (req, res, next) => {
  try {
    await db.query("UPDATE notifications SET status = 'read' WHERE status = 'unread'");
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
