const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

async function seed() {
  console.log('Starting database seeding...');
  
  try {
    // 1. Read and run schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('Running schema.sql...');
    await pool.query(schemaSql);
    console.log('Schema created successfully');

    // 2. Hash passwords
    console.log('Hashing passwords...');
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const pharmacistPasswordHash = await bcrypt.hash('pharmacist123', 10);
    const staffPasswordHash = await bcrypt.hash('staff123', 10);

    // 3. Seed Users
    console.log('Seeding Users...');
    const userRes = await pool.query(`
      INSERT INTO users (name, email, password, role)
      VALUES 
        ('Admin User', 'admin@pharmacy.com', $1, 'admin'),
        ('Pharmacist User', 'pharmacist@pharmacy.com', $2, 'pharmacist'),
        ('Staff User', 'staff@pharmacy.com', $3, 'staff')
      RETURNING id, name, role;
    `, [adminPasswordHash, pharmacistPasswordHash, staffPasswordHash]);
    
    const adminUser = userRes.rows.find(u => u.role === 'admin');
    const pharmacistUser = userRes.rows.find(u => u.role === 'pharmacist');
    const staffUser = userRes.rows.find(u => u.role === 'staff');

    // 4. Seed Suppliers
    console.log('Seeding Suppliers...');
    const supplierRes = await pool.query(`
      INSERT INTO suppliers (company_name, contact_person, mobile, email, address, gst_number)
      VALUES 
        ('Apex Healthcare', 'Rohan Sharma', '9876543210', 'rohan@apexhealth.com', '102 Medical Park, Mumbai, MH', '27AAAAA1111A1Z1'),
        ('Sun Pharma Distributors', 'Amit Patel', '9812345678', 'sales@sunpharma.com', 'A-40 GIDC, Ahmedabad, GJ', '24BBBBB2222B2Z2'),
        ('Cipla Distribution', 'Sanjay Dutt', '9911223344', 'contact@cipla.com', 'Block C, Bandra Kurla Complex, Mumbai, MH', '27CCCCC3333C3Z3'),
        ('Reddy Labs Inc', 'Dr. Satish Reddy', '9000111222', 'info@drreddy.com', 'Jubilee Hills, Hyderabad, TS', '36DDDDD4444D4Z4')
      RETURNING id, company_name;
    `);
    
    const suppliers = supplierRes.rows;

    // 5. Seed Medicines
    console.log('Seeding Medicines...');
    const currentDate = new Date();
    
    const dateHelper = (daysOffset) => {
      const d = new Date(currentDate);
      d.setDate(d.getDate() + daysOffset);
      return d.toISOString().split('T')[0];
    };

    const medicinesData = [
      // Good stock, standard expiry
      { name: 'Paracetamol 650mg', generic: 'Paracetamol', cat: 'Analgesics', mfr: 'Apex Labs', batch: 'PR650-01', pPrice: 1.20, sPrice: 2.00, qty: 150, reorder: 30, mDate: dateHelper(-90), eDate: dateHelper(400), gst: 12 },
      { name: 'Amoxicillin 500mg', generic: 'Amoxicillin', cat: 'Antibiotics', mfr: 'Cipla Ltd', batch: 'AMX500-03', pPrice: 3.50, sPrice: 6.00, qty: 80, reorder: 20, mDate: dateHelper(-60), eDate: dateHelper(300), gst: 12 },
      
      // Low stock
      { name: 'Metformin 500mg', generic: 'Metformin Hydrochloride', cat: 'Antidiabetics', mfr: 'Sun Pharma', batch: 'MET500-12', pPrice: 0.80, sPrice: 1.50, qty: 8, reorder: 15, mDate: dateHelper(-120), eDate: dateHelper(250), gst: 12 },
      { name: 'Atorvastatin 10mg', generic: 'Atorvastatin', cat: 'Cardiovascular', mfr: 'Reddy Labs', batch: 'AT10-99', pPrice: 2.10, sPrice: 4.00, qty: 5, reorder: 10, mDate: dateHelper(-180), eDate: dateHelper(180), gst: 12 },
      
      // Near Expiry (within 30, 60, 90 days)
      { name: 'Cetirizine 10mg', generic: 'Cetirizine', cat: 'Antihistamines', mfr: 'Alkem Labs', batch: 'CET10-04', pPrice: 0.50, sPrice: 1.00, qty: 100, reorder: 20, mDate: dateHelper(-300), eDate: dateHelper(15), gst: 12 }, // Expires in 15 days
      { name: 'Ibuprofen 400mg', generic: 'Ibuprofen', cat: 'Analgesics', mfr: 'Abbott', batch: 'IBU400-02', pPrice: 1.00, sPrice: 1.80, qty: 120, reorder: 25, mDate: dateHelper(-280), eDate: dateHelper(45), gst: 12 }, // Expires in 45 days
      { name: 'Pantoprazole 40mg', generic: 'Pantoprazole', cat: 'Gastrointestinal', mfr: 'Cipla Ltd', batch: 'PAN40-08', pPrice: 1.50, sPrice: 3.00, qty: 200, reorder: 30, mDate: dateHelper(-250), eDate: dateHelper(75), gst: 12 }, // Expires in 75 days
      
      // Expired Medicine
      { name: 'Azithromycin 500mg', generic: 'Azithromycin', cat: 'Antibiotics', mfr: 'Pfizer', batch: 'AZT500-01', pPrice: 5.00, sPrice: 9.00, qty: 45, reorder: 15, mDate: dateHelper(-400), eDate: dateHelper(-10), gst: 12 }, // Expired 10 days ago
      
      // Vitamin C
      { name: 'Vitamin C 500mg', generic: 'Ascorbic Acid', cat: 'Vitamins', mfr: 'GlaxoSmithKline', batch: 'VITC-07', pPrice: 0.40, sPrice: 0.90, qty: 300, reorder: 50, mDate: dateHelper(-150), eDate: dateHelper(360), gst: 12 }
    ];

    const medicineRes = [];
    for (const med of medicinesData) {
      const res = await pool.query(`
        INSERT INTO medicines (name, generic_name, category, manufacturer, batch_no, purchase_price, selling_price, quantity, reorder_level, manufacture_date, expiry_date, gst_rate)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *;
      `, [med.name, med.generic, med.cat, med.mfr, med.batch, med.pPrice, med.sPrice, med.qty, med.reorder, med.mDate, med.eDate, med.gst]);
      medicineRes.push(res.rows[0]);
    }
    
    console.log(`Successfully seeded ${medicineRes.length} medicines.`);

    // 6. Seed Purchases
    console.log('Seeding Purchases...');
    // Purchase 1: From Apex Healthcare
    const p1Res = await pool.query(`
      INSERT INTO purchases (supplier_id, invoice_number, purchase_date, total_amount)
      VALUES ($1, 'PUR-2026-0001', $2, $3)
      RETURNING id;
    `, [suppliers[0].id, dateHelper(-20), 450.00]);
    const p1Id = p1Res.rows[0].id;
    
    await pool.query(`
      INSERT INTO purchase_items (purchase_id, medicine_id, quantity, rate)
      VALUES 
        ($1, $2, 100, 1.20),
        ($1, $3, 50, 3.50),
        ($1, $4, 194, 0.80) -- Metformin
    `, [p1Id, medicineRes[0].id, medicineRes[1].id, medicineRes[2].id]);

    // Purchase 2: From Sun Pharma
    const p2Res = await pool.query(`
      INSERT INTO purchases (supplier_id, invoice_number, purchase_date, total_amount)
      VALUES ($1, 'PUR-2026-0002', $2, $3)
      RETURNING id;
    `, [suppliers[1].id, dateHelper(-10), 320.00]);
    const p2Id = p2Res.rows[0].id;
    
    await pool.query(`
      INSERT INTO purchase_items (purchase_id, medicine_id, quantity, rate)
      VALUES 
        ($1, $2, 150, 1.00), -- Ibuprofen rate
        ($1, $3, 100, 1.50) -- Pantoprazole rate
    `, [p2Id, medicineRes[5].id, medicineRes[6].id]);

    // 7. Seed Sales (Mock daily sales for last 30 days to build trend charts)
    console.log('Seeding Sales...');
    
    // We will generate sales for the last 15 days
    // Sale 1: 15 days ago
    const s1Res = await pool.query(`
      INSERT INTO sales (invoice_number, customer_name, customer_phone, sale_date, total_amount, cgst, sgst, igst, discount)
      VALUES ('INV-2026-0001', 'Rahul Verma', '9876543222', $1, 89.60, 4.80, 4.80, 0.00, 10.00)
      RETURNING id;
    `, [dateHelper(-15)]);
    const s1Id = s1Res.rows[0].id;
    await pool.query(`
      INSERT INTO sale_items (sale_id, medicine_id, quantity, selling_price)
      VALUES 
        ($1, $2, 10, 2.00), -- Paracetamol
        ($1, $3, 10, 6.00)  -- Amoxicillin
    `, [s1Id, medicineRes[0].id, medicineRes[1].id]);

    // Sale 2: 10 days ago
    const s2Res = await pool.query(`
      INSERT INTO sales (invoice_number, customer_name, customer_phone, sale_date, total_amount, cgst, sgst, igst, discount)
      VALUES ('INV-2026-0002', 'Priya Sharma', '9811223344', $1, 22.40, 1.20, 1.20, 0.00, 0.00)
      RETURNING id;
    `, [dateHelper(-10)]);
    const s2Id = s2Res.rows[0].id;
    await pool.query(`
      INSERT INTO sale_items (sale_id, medicine_id, quantity, selling_price)
      VALUES 
        ($1, $2, 10, 2.00) -- Paracetamol
    `, [s2Id, medicineRes[0].id]);

    // Sale 3: 5 days ago
    const s3Res = await pool.query(`
      INSERT INTO sales (invoice_number, customer_name, customer_phone, sale_date, total_amount, cgst, sgst, igst, discount)
      VALUES ('INV-2026-0003', 'John Doe', '9900887766', $1, 145.60, 7.80, 7.80, 0.00, 5.00)
      RETURNING id;
    `, [dateHelper(-5)]);
    const s3Id = s3Res.rows[0].id;
    await pool.query(`
      INSERT INTO sale_items (sale_id, medicine_id, quantity, selling_price)
      VALUES 
        ($1, $2, 20, 6.00), -- Amoxicillin
        ($1, $3, 10, 1.50)  -- Metformin
    `, [s3Id, medicineRes[1].id, medicineRes[2].id]);

    // Sale 4: Today
    const s4Res = await pool.query(`
      INSERT INTO sales (invoice_number, customer_name, customer_phone, sale_date, total_amount, cgst, sgst, igst, discount)
      VALUES ('INV-2026-0004', 'Aarav Gupta', '9123456789', $1, 62.72, 3.36, 3.36, 0.00, 2.00)
      RETURNING id;
    `, [dateHelper(0)]);
    const s4Id = s4Res.rows[0].id;
    await pool.query(`
      INSERT INTO sale_items (sale_id, medicine_id, quantity, selling_price)
      VALUES 
        ($1, $2, 8, 2.00), -- Paracetamol
        ($1, $3, 5, 9.00)  -- Azithromycin
    `, [s4Id, medicineRes[0].id, medicineRes[7].id]);

    // 8. Seed Notifications
    console.log('Seeding Notifications...');
    await pool.query(`
      INSERT INTO notifications (title, message, status)
      VALUES 
        ('Low Stock Alert', 'Metformin 500mg is low in stock. Current quantity: 8 (Reorder level: 15).', 'unread'),
        ('Low Stock Alert', 'Atorvastatin 10mg is low in stock. Current quantity: 5 (Reorder level: 10).', 'unread'),
        ('Near Expiry Alert', 'Cetirizine 10mg (Batch CET10-04) is expiring in 15 days.', 'unread'),
        ('Expired Stock Alert', 'Azithromycin 500mg (Batch AZT500-01) has expired.', 'unread')
    `);

    // 9. Seed Audit Logs
    console.log('Seeding Audit Logs...');
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, description)
      VALUES 
        ($1, 'DATABASE_SEED', 'Successfully seeded the database with initial users, suppliers, medicines, and notifications.'),
        ($1, 'USER_CREATION', 'Created admin, pharmacist, and staff roles for testing.')
    `, [adminUser.id]);

    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error during database seeding:', error);
  } finally {
    await pool.end();
  }
}

seed();
