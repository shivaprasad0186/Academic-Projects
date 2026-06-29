const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getSalesReport,
  getProfitReport,
  getInventoryReport
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/dashboard', protect, authorize('admin', 'pharmacist', 'staff'), getDashboardStats);
router.get('/sales', protect, authorize('admin', 'pharmacist'), getSalesReport);
router.get('/profit', protect, authorize('admin'), getProfitReport);
router.get('/inventory', protect, authorize('admin', 'pharmacist', 'staff'), getInventoryReport);

module.exports = router;
