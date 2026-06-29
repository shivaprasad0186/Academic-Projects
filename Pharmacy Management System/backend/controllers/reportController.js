const db = require('../config/db');

// Get Dashboard Stats and Chart Data
const getDashboardStats = async (req, res, next) => {
  try {
    const isStaff = req.user.role === 'staff';

    // 1. Cards Data
    const medicinesCountRes = await db.query('SELECT COUNT(*) as total_meds, SUM(quantity) as total_stock FROM medicines');
    const expiredCountRes = await db.query('SELECT COUNT(*) as expired_meds FROM medicines WHERE expiry_date <= CURRENT_DATE');
    const nearExpiryRes = await db.query("SELECT COUNT(*) as near_expiry FROM medicines WHERE expiry_date > CURRENT_DATE AND expiry_date <= CURRENT_DATE + INTERVAL '90 days'");
    
    // Today's Sales
    const todaySalesRes = isStaff ? { rows: [{ today_sales: 0 }] } : await db.query("SELECT COALESCE(SUM(total_amount), 0) as today_sales FROM sales WHERE sale_date >= CURRENT_DATE");
    
    // Monthly Revenue
    const monthlyRevenueRes = isStaff ? { rows: [{ monthly_revenue: 0 }] } : await db.query("SELECT COALESCE(SUM(total_amount), 0) as monthly_revenue FROM sales WHERE sale_date >= DATE_TRUNC('month', CURRENT_DATE)");
    
    // Total Suppliers
    const suppliersCountRes = await db.query('SELECT COUNT(*) as total_suppliers FROM suppliers');

    const cards = {
      totalMedicines: parseInt(medicinesCountRes.rows[0].total_meds || 0),
      availableStock: parseInt(medicinesCountRes.rows[0].total_stock || 0),
      expiredMedicines: parseInt(expiredCountRes.rows[0].expired_meds || 0),
      nearExpiryMedicines: parseInt(nearExpiryRes.rows[0].near_expiry || 0),
      todaySales: parseFloat(todaySalesRes.rows[0].today_sales || 0),
      monthlyRevenue: parseFloat(monthlyRevenueRes.rows[0].monthly_revenue || 0),
      totalSuppliers: parseInt(suppliersCountRes.rows[0].total_suppliers || 0)
    };

    // 2. Monthly Sales Trend (Last 6 Months)
    let salesTrend = [];
    if (!isStaff) {
      const salesTrendRes = await db.query(`
        SELECT TO_CHAR(sale_date, 'YYYY-MM') as month, SUM(total_amount) as revenue
        FROM sales
        WHERE sale_date >= CURRENT_DATE - INTERVAL '6 months'
        GROUP BY TO_CHAR(sale_date, 'YYYY-MM')
        ORDER BY month ASC;
      `);
      salesTrend = salesTrendRes.rows;
    }

    // 3. Top Selling Medicines (Top 5)
    let topSelling = [];
    if (!isStaff) {
      const topSellingRes = await db.query(`
        SELECT m.name as medicine_name, SUM(si.quantity) as quantity_sold, SUM(si.quantity * si.selling_price) as total_sales
        FROM sale_items si
        JOIN medicines m ON si.medicine_id = m.id
        GROUP BY m.name
        ORDER BY quantity_sold DESC
        LIMIT 5;
      `);
      topSelling = topSellingRes.rows;
    }

    // 4. Stock Status Chart
    const stockStatusRes = await db.query(`
      SELECT 
        COUNT(CASE WHEN quantity = 0 THEN 1 END) as out_of_stock,
        COUNT(CASE WHEN quantity > 0 AND quantity <= reorder_level THEN 1 END) as low_stock,
        COUNT(CASE WHEN quantity > reorder_level THEN 1 END) as good_stock
      FROM medicines;
    `);

    // 5. Category Distribution
    const categoryDistributionRes = await db.query(`
      SELECT category, COUNT(*) as count, SUM(quantity) as stock
      FROM medicines
      GROUP BY category
      ORDER BY count DESC
      LIMIT 5;
    `);

    res.json({
      cards,
      salesTrend,
      topSelling,
      stockStatus: {
        outOfStock: parseInt(stockStatusRes.rows[0].out_of_stock || 0),
        lowStock: parseInt(stockStatusRes.rows[0].low_stock || 0),
        goodStock: parseInt(stockStatusRes.rows[0].good_stock || 0)
      },
      categoryDistribution: categoryDistributionRes.rows
    });
  } catch (error) {
    next(error);
  }
};

// Detailed Sales and GST Report
const getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    let query = `
      SELECT id, invoice_number, customer_name, customer_phone, sale_date,
             total_amount, cgst, sgst, igst, discount
      FROM sales
      WHERE 1=1
    `;
    let params = [];
    let paramIndex = 1;

    if (startDate) {
      query += ` AND sale_date >= $${paramIndex}`;
      params.push(startDate);
      paramIndex++;
    }
    if (endDate) {
      // Add one day to include the entire endDate
      query += ` AND sale_date <= $${paramIndex}::timestamp + interval '1 day'`;
      params.push(endDate);
      paramIndex++;
    }

    query += ' ORDER BY sale_date DESC';
    const result = await db.query(query, params);
    
    // Aggregates
    let totalSales = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalDiscount = 0;

    result.rows.forEach(r => {
      totalSales += parseFloat(r.total_amount);
      totalCgst += parseFloat(r.cgst);
      totalSgst += parseFloat(r.sgst);
      totalDiscount += parseFloat(r.discount);
    });

    res.json({
      sales: result.rows,
      summary: {
        totalSales,
        totalCgst,
        totalSgst,
        totalGst: totalCgst + totalSgst,
        totalDiscount
      }
    });
  } catch (error) {
    next(error);
  }
};

// Profit Margin Report
const getProfitReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    let query = `
      SELECT s.invoice_number, s.sale_date, m.name as medicine_name,
             si.quantity, si.selling_price as retail_price, m.purchase_price as cost_price,
             (si.selling_price * si.quantity) as total_retail,
             (m.purchase_price * si.quantity) as total_cost,
             ((si.selling_price - m.purchase_price) * si.quantity) as profit
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      JOIN medicines m ON si.medicine_id = m.id
      WHERE 1=1
    `;
    let params = [];
    let paramIndex = 1;

    if (startDate) {
      query += ` AND s.sale_date >= $${paramIndex}`;
      params.push(startDate);
      paramIndex++;
    }
    if (endDate) {
      query += ` AND s.sale_date <= $${paramIndex}::timestamp + interval '1 day'`;
      params.push(endDate);
      paramIndex++;
    }

    query += ' ORDER BY s.sale_date DESC';
    const result = await db.query(query, params);

    let totalRevenue = 0;
    let totalCost = 0;
    let totalProfit = 0;

    result.rows.forEach(r => {
      totalRevenue += parseFloat(r.total_retail);
      totalCost += parseFloat(r.total_cost);
      totalProfit += parseFloat(r.profit);
    });

    res.json({
      items: result.rows,
      summary: {
        totalRevenue,
        totalCost,
        totalProfit,
        profitPercentage: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0
      }
    });
  } catch (error) {
    next(error);
  }
};

// Inventory Valuation Report
const getInventoryReport = async (req, res, next) => {
  try {
    const query = `
      SELECT id, name, generic_name, category, batch_no, quantity, reorder_level,
             purchase_price, selling_price, expiry_date,
             (quantity * purchase_price) as cost_value,
             (quantity * selling_price) as retail_value,
             ((selling_price - purchase_price) * quantity) as potential_profit
      FROM medicines
      ORDER BY name ASC;
    `;
    const result = await db.query(query);

    let totalItems = 0;
    let totalStock = 0;
    let totalCostValue = 0;
    let totalRetailValue = 0;

    result.rows.forEach(r => {
      totalItems++;
      totalStock += r.quantity;
      totalCostValue += parseFloat(r.cost_value);
      totalRetailValue += parseFloat(r.retail_value);
    });

    res.json({
      inventory: result.rows,
      summary: {
        totalItems,
        totalStock,
        totalCostValue,
        totalRetailValue,
        potentialProfit: totalRetailValue - totalCostValue
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getSalesReport,
  getProfitReport,
  getInventoryReport
};
