const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');
const {
  getAdminStats,
  getAllUsersAdmin,
  updateVerificationStatus,
  toggleBlockUser,
  deleteUserAdmin,
  getReportsAdmin,
  updateReportStatus,
} = require('../controllers/adminController');

router.use(authMiddleware, adminOnly);

router.get('/stats', getAdminStats);
router.get('/users', getAllUsersAdmin);
router.patch('/users/:id/verify', updateVerificationStatus);
router.patch('/users/:id/block', toggleBlockUser);
router.delete('/users/:id', deleteUserAdmin);
router.get('/reports', getReportsAdmin);
router.patch('/reports/:id', updateReportStatus);

module.exports = router;
