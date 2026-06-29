const db = require('../config/db');

// Get sales history
const getSales = async (req, res, next) => {
  try {
    const query = `
      SELECT s.id, s.invoice_number, s.customer_name, s.customer_phone, s.sale_date,
             s.total_amount, s.cgst, s.sgst, s.igst, s.discount,
             json_agg(
               json_build_object(
                 'medicine_name', m.name,
                 'generic_name', m.generic_name,
                 'batch_no', m.batch_no,
                 'quantity', si.quantity,
                 'selling_price', si.selling_price,
                 'gst_rate', m.gst_rate
               )
             ) as items
      FROM sales s
      LEFT JOIN sale_items si ON si.sale_id = s.id
      LEFT JOIN medicines m ON si.medicine_id = m.id
      GROUP BY s.id
      ORDER BY s.sale_date DESC;
    `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

// Checkout Sale (Create Invoice)
const createSale = async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    const { customer_name, customer_phone, items, discount = 0 } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ message: 'Cart items are required for checkout' });
    }

    await client.query('BEGIN');

    let totalTaxable = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    const validatedItems = [];

    // 1. Validate stock and calculate taxes
    for (const item of items) {
      const { medicine_id, quantity } = item;

      // Lock row to prevent race conditions in stock updates
      const medRes = await client.query(
        'SELECT id, name, quantity, reorder_level, selling_price, gst_rate, batch_no FROM medicines WHERE id = $1 FOR UPDATE',
        [medicine_id]
      );

      if (medRes.rows.length === 0) {
        throw new Error(`Medicine with ID ${medicine_id} not found.`);
      }

      const med = medRes.rows[0];

      if (med.quantity < quantity) {
        throw new Error(`Insufficient stock for ${med.name}. Available: ${med.quantity}, Requested: ${quantity}`);
      }

      const itemTotal = med.selling_price * quantity;
      const gstAmount = itemTotal * (med.gst_rate / 100.0);
      
      // Default to intra-state split (CGST 50%, SGST 50%)
      const cgst = gstAmount / 2.0;
      const sgst = gstAmount / 2.0;

      totalTaxable += itemTotal;
      totalCgst += cgst;
      totalSgst += sgst;

      validatedItems.push({
        id: med.id,
        name: med.name,
        batch_no: med.batch_no,
        quantity,
        selling_price: med.selling_price,
        gst_rate: med.gst_rate,
        reorder_level: med.reorder_level,
        old_qty: med.quantity
      });
    }

    const netAmount = totalTaxable + totalCgst + totalSgst - parseFloat(discount);

    // 2. Generate unique Invoice Number
    const invoiceNum = `INV-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    // 3. Insert Sale
    const saleRes = await client.query(`
      INSERT INTO sales (invoice_number, customer_name, customer_phone, total_amount, cgst, sgst, igst, discount)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *;
    `, [invoiceNum, customer_name || 'Generic Customer', customer_phone || '', netAmount, totalCgst, totalSgst, totalIgst, discount]);
    const saleId = saleRes.rows[0].id;

    // 4. Insert Sale Items and update inventory
    for (const item of validatedItems) {
      // Record Sale Item
      await client.query(`
        INSERT INTO sale_items (sale_id, medicine_id, quantity, selling_price)
        VALUES ($1, $2, $3, $4);
      `, [saleId, item.id, item.quantity, item.selling_price]);

      // Deduct stock
      const newQty = item.old_qty - item.quantity;
      await client.query(`
        UPDATE medicines 
        SET quantity = $1
        WHERE id = $2;
      `, [newQty, item.id]);

      // Trigger low-stock alert if applicable
      if (newQty <= item.reorder_level) {
        await client.query(`
          INSERT INTO notifications (title, message)
          VALUES ('Low Stock Alert', 'Stock for ' || $1 || ' (Batch ' || $2 || ') has fallen below reorder level. Current: ' || $3 || ' units.');
        `, [item.name, item.batch_no, newQty]);
      }
    }

    // 5. Audit Log
    await client.query(`
      INSERT INTO audit_logs (user_id, action, description)
      VALUES ($1, 'STOCK_SALE', 'Generated invoice ' || $2 || ' with total amount ' || $3);
    `, [req.user.id, invoiceNum, netAmount]);

    // 6. Alert Sales summary (optional notification)
    await client.query(`
      INSERT INTO notifications (title, message)
      VALUES ('Sales Summary Alert', 'New invoice ' || $1 || ' generated. Total: ₹' || $2);
    `, [invoiceNum, netAmount.toFixed(2)]);

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Sale finalized successfully.',
      saleId,
      invoice_number: invoiceNum,
      total_amount: netAmount,
      items: validatedItems
    });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(400).json({ message: error.message });
  } finally {
    client.release();
  }
};

module.exports = {
  getSales,
  createSale
};
