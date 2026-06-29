const db = require('../config/db');

// Helper to log actions
const logAction = async (userId, action, description) => {
  try {
    await db.query(
      'INSERT INTO audit_logs (user_id, action, description) VALUES ($1, $2, $3)',
      [userId, action, description]
    );
  } catch (error) {
    console.error('Failed to log audit action:', error);
  }
};

// Get all medicines with pagination, search and filtering
const getMedicines = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', category = '', stockStatus = '' } = req.query;
    const offset = (page - 1) * limit;

    let queryStr = 'SELECT * FROM medicines WHERE 1=1';
    let countQueryStr = 'SELECT COUNT(*) FROM medicines WHERE 1=1';
    let params = [];
    let paramIndex = 1;

    if (search) {
      queryStr += ` AND (name ILIKE $${paramIndex} OR generic_name ILIKE $${paramIndex} OR batch_no ILIKE $${paramIndex})`;
      countQueryStr += ` AND (name ILIKE $${paramIndex} OR generic_name ILIKE $${paramIndex} OR batch_no ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (category) {
      queryStr += ` AND category = $${paramIndex}`;
      countQueryStr += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    if (stockStatus) {
      if (stockStatus === 'low') {
        queryStr += ' AND quantity <= reorder_level';
        countQueryStr += ' AND quantity <= reorder_level';
      } else if (stockStatus === 'out') {
        queryStr += ' AND quantity = 0';
        countQueryStr += ' AND quantity = 0';
      } else if (stockStatus === 'good') {
        queryStr += ' AND quantity > reorder_level';
        countQueryStr += ' AND quantity > reorder_level';
      }
    }

    queryStr += ` ORDER BY name ASC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    const limitOffsetParams = [...params, parseInt(limit), offset];

    const countRes = await db.query(countQueryStr, params);
    const medicinesRes = await db.query(queryStr, limitOffsetParams);

    const totalItems = parseInt(countRes.rows[0].count);
    const totalPages = Math.ceil(totalItems / limit);

    // Get categories for filtering convenience
    const categoriesRes = await db.query('SELECT DISTINCT category FROM medicines ORDER BY category ASC');
    const categories = categoriesRes.rows.map(r => r.category);

    res.json({
      medicines: medicinesRes.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalItems,
        totalPages
      },
      categories
    });
  } catch (error) {
    next(error);
  }
};

// Add Medicine
const addMedicine = async (req, res, next) => {
  try {
    const {
      name, generic_name, category, manufacturer, batch_no,
      purchase_price, selling_price, quantity, reorder_level,
      manufacture_date, expiry_date, gst_rate
    } = req.body;

    if (!name || !generic_name || !category || !batch_no || purchase_price === undefined || selling_price === undefined || quantity === undefined || !manufacture_date || !expiry_date) {
      return res.status(400).json({ message: 'Missing required medicine fields.' });
    }

    const result = await db.query(`
      INSERT INTO medicines (
        name, generic_name, category, manufacturer, batch_no,
        purchase_price, selling_price, quantity, reorder_level,
        manufacture_date, expiry_date, gst_rate
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *;
    `, [
      name, generic_name, category, manufacturer, batch_no,
      purchase_price, selling_price, quantity, reorder_level || 10,
      manufacture_date, expiry_date, gst_rate || 12.00
    ]);

    const newMed = result.rows[0];
    await logAction(req.user.id, 'MEDICINE_ADD', `Added medicine: ${newMed.name} (Batch: ${newMed.batch_no})`);

    // Check if added stock is already low or expired, trigger notifications
    if (newMed.quantity <= newMed.reorder_level) {
      await db.query(
        'INSERT INTO notifications (title, message) VALUES ($1, $2)',
        ['Low Stock Alert', `${newMed.name} (Batch ${newMed.batch_no}) has low stock of ${newMed.quantity} units.`]
      );
    }
    const expDate = new Date(newMed.expiry_date);
    const today = new Date();
    if (expDate <= today) {
      await db.query(
        'INSERT INTO notifications (title, message) VALUES ($1, $2)',
        ['Expired Stock Alert', `${newMed.name} (Batch ${newMed.batch_no}) is expired.`]
      );
    }

    res.status(201).json(newMed);
  } catch (error) {
    next(error);
  }
};

// Edit Medicine
const updateMedicine = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name, generic_name, category, manufacturer, batch_no,
      purchase_price, selling_price, quantity, reorder_level,
      manufacture_date, expiry_date, gst_rate
    } = req.body;

    const checkRes = await db.query('SELECT * FROM medicines WHERE id = $1', [id]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ message: 'Medicine not found' });
    }
    const oldMed = checkRes.rows[0];

    const result = await db.query(`
      UPDATE medicines SET
        name = $1, generic_name = $2, category = $3, manufacturer = $4, batch_no = $5,
        purchase_price = $6, selling_price = $7, quantity = $8, reorder_level = $9,
        manufacture_date = $10, expiry_date = $11, gst_rate = $12
      WHERE id = $13
      RETURNING *;
    `, [
      name, generic_name, category, manufacturer, batch_no,
      purchase_price, selling_price, quantity, reorder_level,
      manufacture_date, expiry_date, gst_rate, id
    ]);

    const updatedMed = result.rows[0];
    if (req.user) {
      await logAction(req.user.id, 'MEDICINE_UPDATE', `Updated medicine: ${updatedMed.name} (Batch: ${updatedMed.batch_no})`);
    }

    // Check if stock changes trigger or clear alerts
    if (updatedMed.quantity <= updatedMed.reorder_level) {
      await db.query(
        'INSERT INTO notifications (title, message) VALUES ($1, $2)',
        ['Low Stock Alert', `${updatedMed.name} (Batch ${updatedMed.batch_no}) is low on stock (${updatedMed.quantity} left).`]
      );
    }

    res.json(updatedMed);
  } catch (error) {
    next(error);
  }
};

// Delete Medicine
const deleteMedicine = async (req, res, next) => {
  try {
    const { id } = req.params;
    const checkRes = await db.query('SELECT name, batch_no FROM medicines WHERE id = $1', [id]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    await db.query('DELETE FROM medicines WHERE id = $1', [id]);
    if (req.user) {
      await logAction(req.user.id, 'MEDICINE_DELETE', `Deleted medicine: ${checkRes.rows[0].name} (Batch: ${checkRes.rows[0].batch_no})`);
    }

    res.json({ message: 'Medicine deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Expiry Management
const getExpiryStatus = async (req, res, next) => {
  try {
    const query = `
      SELECT id, name, generic_name, batch_no, quantity, expiry_date,
      CASE
        WHEN expiry_date <= CURRENT_DATE THEN 'expired'
        WHEN expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'expiring_30'
        WHEN expiry_date <= CURRENT_DATE + INTERVAL '60 days' THEN 'expiring_60'
        WHEN expiry_date <= CURRENT_DATE + INTERVAL '90 days' THEN 'expiring_90'
        ELSE 'safe'
      END as status
      FROM medicines
      WHERE expiry_date <= CURRENT_DATE + INTERVAL '90 days'
      ORDER BY expiry_date ASC;
    `;
    const result = await db.query(query);
    
    // Categorize
    const expired = result.rows.filter(m => m.status === 'expired');
    const within30 = result.rows.filter(m => m.status === 'expiring_30');
    const within60 = result.rows.filter(m => m.status === 'expiring_60');
    const within90 = result.rows.filter(m => m.status === 'expiring_90');

    res.json({
      expired,
      within30,
      within60,
      within90,
      allMonitored: result.rows
    });
  } catch (error) {
    next(error);
  }
};

// Low Stock Alert System
const getLowStockAlerts = async (req, res, next) => {
  try {
    const query = `
      SELECT id, name, generic_name, batch_no, quantity, reorder_level, category
      FROM medicines
      WHERE quantity <= reorder_level
      ORDER BY quantity ASC;
    `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMedicines,
  addMedicine,
  updateMedicine,
  deleteMedicine,
  getExpiryStatus,
  getLowStockAlerts
};
