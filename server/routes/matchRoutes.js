const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  getMatches,
  getLikesReceived,
  removeMatch,
} = require('../controllers/matchController');

router.get('/', authMiddleware, getMatches);
router.get('/likes-received', authMiddleware, getLikesReceived);
router.delete('/:matchId', authMiddleware, removeMatch);

module.exports = router;
