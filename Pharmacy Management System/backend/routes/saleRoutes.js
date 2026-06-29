const express = require('express');
const router = express.Router();
const { getSales, createSale } = require('../controllers/saleController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getSales)
  .post(protect, authorize('admin', 'pharmacist'), createSale);

module.exports = router;
router.route('/')
  .get(protect, getSales)