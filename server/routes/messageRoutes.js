const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const { createRateLimiter } = require('../middleware/rateLimiter');
const {
  getUnreadCounts,
  markMessagesRead,
  getMessages,
  createMessage,
  sendAttachment,
  editMessage,
  deleteMessage,
  forwardMessage,
  toggleMessageReaction,
  searchConversationMessages,
  getSharedMedia,
  updateConversationState,
  getCallHistory,
  getLinkPreview,
} = require('../controllers/messageController');

const messageLimiter = createRateLimiter({ windowMs: 60_000, max: 90 });
const uploadLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });

router.get('/unread/counts', authMiddleware, getUnreadCounts);
router.get('/link-preview', authMiddleware, messageLimiter, getLinkPreview);

router.patch('/:matchId/read', authMiddleware, markMessagesRead);
router.patch('/:matchId/conversation', authMiddleware, updateConversationState);
router.get('/:matchId/search', authMiddleware, messageLimiter, searchConversationMessages);
router.get('/:matchId/media', authMiddleware, getSharedMedia);
router.get('/:matchId/calls', authMiddleware, getCallHistory);
router.post('/:matchId/forward', authMiddleware, messageLimiter, forwardMessage);

router.patch('/:messageId/react', authMiddleware, messageLimiter, toggleMessageReaction);
router.patch('/:messageId/edit', authMiddleware, messageLimiter, editMessage);
router.delete('/:messageId', authMiddleware, deleteMessage);

router.get('/:matchId', authMiddleware, getMessages);
router.post('/:matchId', authMiddleware, messageLimiter, createMessage);
router.post(
  '/:matchId/image',
  authMiddleware,
  uploadLimiter,
  upload.chatMediaUpload.single('image'),
  sendAttachment
);
router.post(
  '/:matchId/attachment',
  authMiddleware,
  uploadLimiter,
  upload.chatMediaUpload.single('file'),
  sendAttachment
);

module.exports = router;
