const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { recordSwipe, undoLastSwipe } = require('../controllers/swipeController');
const {
  likeUser,
  superLikeUser,
  dislikeUser,
} = require('../controllers/matchController');

router.post('/', authMiddleware, recordSwipe);
router.post('/undo', authMiddleware, undoLastSwipe);
router.post('/like/:targetId', authMiddleware, likeUser);
router.post('/super-like/:targetId', authMiddleware, superLikeUser);
router.post('/dislike/:targetId', authMiddleware, dislikeUser);

module.exports = router;
