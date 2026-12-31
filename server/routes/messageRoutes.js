const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const {
  getUnreadCounts,
  markMessagesRead,
  getMessages,
  createMessage,
  sendMessageImage,
} = require('../controllers/messageController');

router.get('/unread/counts', authMiddleware, getUnreadCounts);
router.patch('/:matchId/read', authMiddleware, markMessagesRead);
router.get('/:matchId', authMiddleware, getMessages);
router.post('/:matchId', authMiddleware, createMessage);
router.post('/:matchId/image', authMiddleware, upload.single('image'), sendMessageImage);

module.exports = router;
