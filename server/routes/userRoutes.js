const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const {
  getAllUsers,
  registerUser,
  sendVerificationCode,
  confirmEmailVerification,
  forgotPassword,
  resetPassword,
  loginUser,
  getProfile,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const {
  updateProfile,
  getPublicProfile,
  requestProfileVerification,
  getProfileAnalytics,
  getBlockedUsers,
  blockUser,
  unblockUser,
  reportUser,
} = require('../controllers/profileController');
const {
  getDiscoveryFeed,
  getSmartRecommendations,
} = require('../controllers/swipeController');
const { getActivityStats } = require('../controllers/matchController');
const {
  searchUsers,
  getPreferences,
  savePreferences,
} = require('../controllers/searchController');
const { updateNotificationPrefs } = require('../controllers/notificationController');

router.get('/', getAllUsers);
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/verify-email/send', sendVerificationCode);
router.post('/verify-email/confirm', confirmEmailVerification);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

router.get('/feed', authMiddleware, getDiscoveryFeed);
router.get('/recommendations', authMiddleware, getSmartRecommendations);
router.get('/search', authMiddleware, searchUsers);
router.get('/preferences', authMiddleware, getPreferences);
router.put('/preferences', authMiddleware, savePreferences);
router.put('/notifications', authMiddleware, updateNotificationPrefs);
router.get('/stats', authMiddleware, getActivityStats);
router.get('/analytics', authMiddleware, getProfileAnalytics);
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, upload.single('avatar'), updateProfile);
router.post('/verify-profile', authMiddleware, requestProfileVerification);
router.get('/blocked', authMiddleware, getBlockedUsers);
router.post('/block/:targetId', authMiddleware, blockUser);
router.delete('/block/:targetId', authMiddleware, unblockUser);
router.post('/report/:targetId', authMiddleware, reportUser);
router.get('/public/:id', getPublicProfile);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;
