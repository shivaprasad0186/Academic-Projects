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

// Get Suppliers
const getSuppliers = async (req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM suppliers ORDER BY company_name ASC');
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

// Add Supplier
const addSupplier = async (req, res, next) => {
  try {
    const { company_name, contact_person, mobile, email, address, gst_number } = req.body;
    if (!company_name || !mobile) {
      return res.status(400).json({ message: 'Company name and mobile number are required.' });
    }

    const result = await db.query(`
      INSERT INTO suppliers (company_name, contact_person, mobile, email, address, gst_number)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `, [company_name, contact_person, mobile, email, address, gst_number]);

    const supplier = result.rows[0];
    await logAction(req.user.id, 'SUPPLIER_ADD', `Added supplier: ${supplier.company_name}`);

    res.status(201).json(supplier);
  } catch (error) {
    next(error);
  }
};

// Update Supplier
const updateSupplier = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { company_name, contact_person, mobile, email, address, gst_number } = req.body;

    const checkRes = await db.query('SELECT * FROM suppliers WHERE id = $1', [id]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ message: 'Supplier not found' });
    }

    const result = await db.query(`
      UPDATE suppliers SET
        company_name = $1, contact_person = $2, mobile = $3, email = $4, address = $5, gst_number = $6
      WHERE id = $7
      RETURNING *;
    `, [company_name, contact_person, mobile, email, address, gst_number, id]);

    const updated = result.rows[0];
    await logAction(req.user.id, 'SUPPLIER_UPDATE', `Updated supplier: ${updated.company_name}`);

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

// Delete Supplier
const deleteSupplier = async (req, res, next) => {
  try {
    const { id } = req.params;
    const checkRes = await db.query('SELECT company_name FROM suppliers WHERE id = $1', [id]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ message: 'Supplier not found' });
    }

    await db.query('DELETE FROM suppliers WHERE id = $1', [id]);
    await logAction(req.user.id, 'SUPPLIER_DELETE', `Deleted supplier: ${checkRes.rows[0].company_name}`);

    res.json({ message: 'Supplier deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Get Supplier Purchase History
const getSupplierHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT p.id as purchase_id, p.invoice_number, p.purchase_date, p.total_amount,
             json_agg(
               json_build_object(
                 'medicine_name', m.name,
                 'generic_name', m.generic_name,
                 'quantity', pi.quantity,
                 'rate', pi.rate
               )
             ) as items
      FROM purchases p
      LEFT JOIN purchase_items pi ON pi.purchase_id = p.id
      LEFT JOIN medicines m ON pi.medicine_id = m.id
      WHERE p.supplier_id = $1
      GROUP BY p.id
      ORDER BY p.purchase_date DESC;
    `;
    const result = await db.query(query, [id]);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSuppliers,
  addSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierHistory
};
