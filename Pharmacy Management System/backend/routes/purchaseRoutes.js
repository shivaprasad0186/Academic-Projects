const express = require('express');
const router = express.Router();
const { getPurchases, createPurchase } = require('../controllers/purchaseController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getPurchases)
  .post(protect, authorize('admin', 'pharmacist', 'staff'), createPurchase);

module.exports = router;
