const express = require('express');
const router = express.Router();
const {
  getMedicines,
  addMedicine,
  updateMedicine,
  deleteMedicine,
  getExpiryStatus,
  getLowStockAlerts
} = require('../controllers/medicineController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Get stock alerts and expiry status
router.get('/medicines', getMedicines);
router.post('/medicine')
router.put('/medicines/:id', updateMedicine);
router.get('/expiry', protect, getExpiryStatus);
router.get('/low-stock', protect, getLowStockAlerts);

// Standard CRUD operations
router.route('/')
  .get(protect, getMedicines)
  .post(protect, authorize('admin', 'staff', 'pharmacist'), addMedicine);

router.route('/:id')
  .put(protect, authorize('admin', 'staff', 'pharmacist'), updateMedicine)
  .delete(protect, authorize('admin'), deleteMedicine);

module.exports = router;
router.post('/medicines', (req, res) => {
    res.json({
        message: 'Medicine added successfully'
    });
});
router.put('/medicines/:id', (req, res) => {
    const { id } = req.params;

    res.json({
        message: `Medicine ${id} updated successfully`
    });
});
