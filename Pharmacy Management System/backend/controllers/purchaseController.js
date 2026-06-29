const db = require('../config/db');

// Get purchase history
const getPurchases = async (req, res, next) => {
  try {
    const query = `
      SELECT p.id, p.invoice_number, p.purchase_date, p.total_amount,
             s.company_name as supplier_name,
             json_agg(
               json_build_object(
                 'medicine_name', m.name,
                 'batch_no', m.batch_no,
                 'quantity', pi.quantity,
                 'rate', pi.rate
               )
             ) as items
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN purchase_items pi ON pi.purchase_id = p.id
      LEFT JOIN medicines m ON pi.medicine_id = m.id
      GROUP BY p.id, s.company_name
      ORDER BY p.purchase_date DESC;
    `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

// Create purchase order (Stock restock)
const createPurchase = async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    const { supplier_id, invoice_number, purchase_date, total_amount, items } = req.body;

    if (!supplier_id || !invoice_number || !total_amount || !items || !items.length) {
      return res.status(400).json({ message: 'Missing required fields or items' });
    }

    await client.query('BEGIN');

    // 1. Create Purchase record
    const purchaseRes = await client.query(`
      INSERT INTO purchases (supplier_id, invoice_number, purchase_date, total_amount)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `, [supplier_id, invoice_number, purchase_date || new Date(), total_amount]);
    const purchaseId = purchaseRes.rows[0].id;

    // 2. Add items and update inventory
    for (const item of items) {
      const { medicine_id, quantity, rate } = item;
      
      // Save item
      await client.query(`
        INSERT INTO purchase_items (purchase_id, medicine_id, quantity, rate)
        VALUES ($1, $2, $3, $4);
      `, [purchaseId, medicine_id, quantity, rate]);

      // Update medicine inventory
      const updateMedRes = await client.query(`
        UPDATE medicines 
        SET quantity = quantity + $1, purchase_price = $2
        WHERE id = $3
        RETURNING name, quantity, reorder_level;
      `, [quantity, rate, medicine_id]);

      if (updateMedRes.rows.length > 0) {
        const med = updateMedRes.rows[0];
        // If stock goes above reorder level, we could log that it's restocked
        console.log(`Updated inventory for ${med.name}: new qty = ${med.quantity}`);
      }
    }

    // 3. Create Audit Log
    await client.query(`
      INSERT INTO audit_logs (user_id, action, description)
      VALUES ($1, 'STOCK_PURCHASE', 'Recorded purchase invoice ' || $2 || ' with total amount ' || $3);
    `, [req.user.id, invoice_number, total_amount]);

    // 4. Create Notification for restock
    await client.query(`
      INSERT INTO notifications (title, message)
      VALUES ('New Purchase Alert', 'Received restock of medicines under invoice ' || $1 || '. Total items: ' || $2);
    `, [invoice_number, items.length]);

    await client.query('COMMIT');
    res.status(201).json({ message: 'Purchase recorded and stock updated successfully.', purchaseId });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

module.exports = {
  getPurchases,
  createPurchase
};
