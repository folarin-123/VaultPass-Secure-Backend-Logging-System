const express = require('express');
const {
  register,
  login,
  getProfile,
  getReports,
  deleteUser,
  promoteUser,
} = require('../controllers/user.controllers');
const { protect, authorize } = require('../middleware/isAuthentication');

const router = express.Router();

router.get('/public/message', (req, res) => {
  res.json({ message: 'This route is public' });
});

router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/user/profile', protect, getProfile);
router.get('/moderator/reports', protect, authorize('moderator', 'admin'), getReports);
router.delete('/admin/user/:id', protect, authorize('admin'), deleteUser);
router.post('/admin/promote/:id', protect, authorize('admin'), promoteUser);

module.exports = router;
