const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const premiumOnly = require('../middleware/premiumMiddleware');
const {
  getPlans,
  createCheckout,
  confirmPayment,
  cancelSubscription,
  getPremiumPerks,
} = require('../controllers/paymentController');

router.get('/plans', getPlans);
router.post('/create-checkout', authMiddleware, createCheckout);
router.post('/confirm', authMiddleware, confirmPayment);
router.post('/cancel', authMiddleware, cancelSubscription);
router.get('/premium-perks', authMiddleware, premiumOnly, getPremiumPerks);

module.exports = router;
