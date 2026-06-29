const express = require('express');
const router = express.Router();
const {
  login,
  forgotPassword,
  getMe,
  getUsers,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public routes
router.post('/login', login);
router.post('/forgot-password', forgotPassword);

// Token verification route
router.get('/verify', protect, (req, res) => {
  res.status(200).json({
    message: 'Authorized and token provided successfully',
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role
    }
  });
});

// Protected profile route
router.get('/me', protect, getMe);

// Admin-only user management routes
router.route('/users')
  .get(protect, authorize('admin'), getUsers)
  .post(protect, authorize('admin'), createUser);

router.route('/users/:id')
  .put(protect, authorize('admin'), updateUser)
  .delete(protect, authorize('admin'), deleteUser);

module.exports = router;
