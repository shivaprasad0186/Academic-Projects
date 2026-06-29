const db = require('../config/db');

// Get all audit logs with user information (Admin only)
const getAuditLogs = async (req, res, next) => {
  try {
    const query = `
      SELECT al.id, al.action, al.description, al.timestamp,
             u.name as user_name, u.email as user_email, u.role as user_role
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.timestamp DESC
      LIMIT 100;
    `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAuditLogs
};
