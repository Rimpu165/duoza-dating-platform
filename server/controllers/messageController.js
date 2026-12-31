const mongoose = require('mongoose');
const Match = require('../models/Match');
const Message = require('../models/Message');
const User = require('../models/User');
const cloudinary = require('../config/cloudinary');

const uploadChatImageToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'mern_chat' },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(buffer);
  });

// GET /api/messages/unread/counts — Unread Message Counts Per Match
const getUnreadCounts = async (req, res, next) => {
  try {
    const matches = await Match.find({ users: req.user.id }).select('_id');
    const matchIds = matches.map((m) => m._id);

    const unreadDocs = await Message.aggregate([
      {
        $match: {
          matchId: { $in: matchIds },
          senderId: { $ne: new mongoose.Types.ObjectId(req.user.id) },
          isRead: false,
        },
      },
      { $group: { _id: '$matchId', count: { $sum: 1 } } },
    ]);

    const unreadByMatch = {};
    let totalUnread = 0;
    for (const row of unreadDocs) {
      const id = String(row._id);
      unreadByMatch[id] = row.count;
      totalUnread += row.count;
    }

    res.status(200).json({ success: true, totalUnread, unreadByMatch });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/messages/:matchId/read — Mark Incoming Messages Read & Emit Receipt
const markMessagesRead = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const isParticipant = match.users.some((id) => id.toString() === req.user.id);
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const updateRes = await Message.updateMany(
      {
        matchId: req.params.matchId,
        senderId: { $ne: req.user.id },
        isRead: false,
      },
      { $set: { isRead: true } }
    );

    const io = req.app.get('io');
    if (io && updateRes.modifiedCount > 0) {
      io.to(req.params.matchId).emit('messagesRead', {
        matchId: req.params.matchId,
        readBy: req.user.id,
      });
    }

    res.status(200).json({ success: true, matchId: req.params.matchId });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/:matchId — Load Chat History & Mark Incoming Messages Read
const getMessages = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const isParticipant = match.users.some((id) => id.toString() === req.user.id);
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const updateRes = await Message.updateMany(
      {
        matchId: req.params.matchId,
        senderId: { $ne: req.user.id },
        isRead: false,
      },
      { $set: { isRead: true } }
    );

    const io = req.app.get('io');
    if (io && updateRes.modifiedCount > 0) {
      io.to(req.params.matchId).emit('messagesRead', {
        matchId: req.params.matchId,
        readBy: req.user.id,
      });
    }

    const messages = await Message.find({ matchId: req.params.matchId }).sort({
      createdAt: 1,
    });

    const partnerId = match.users.find((id) => id.toString() !== req.user.id);

    res.status(200).json({
      success: true,
      messages,
      partnerId,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/messages/:matchId — Save a Text Message via REST Fallback
const createMessage = async (req, res, next) => {
  try {
    const { text = '', imageUrl = '' } = req.body || {};
    if (!text.trim() && !imageUrl) {
      return res
        .status(400)
        .json({ success: false, message: 'Message text or image is required' });
    }

    const match = await Match.findById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const isParticipant = match.users.some((id) => id.toString() === req.user.id);
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const msg = await Message.create({
      matchId: req.params.matchId,
      senderId: req.user.id,
      text: text.trim(),
      imageUrl,
    });

    res.status(201).json({ success: true, message: msg });
  } catch (err) {
    next(err);
  }
};

// POST /api/messages/:matchId/image — Upload Image Message & Emit Real-Time
const sendMessageImage = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const isParticipant = match.users.some((id) => id.toString() === req.user.id);
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image file is required' });
    }

    let imageUrl = '';
    if (
      process.env.CLOUD_NAME &&
      process.env.CLOUD_API_KEY &&
      process.env.CLOUD_API_SECRET
    ) {
      imageUrl = await uploadChatImageToCloudinary(req.file.buffer);
    } else {
      imageUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    }

    const caption = req.body?.text ? String(req.body.text).trim() : '';
    const msg = await Message.create({
      matchId: req.params.matchId,
      senderId: req.user.id,
      text: caption,
      imageUrl,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(req.params.matchId).emit('receiveMessage', msg);
      const recipientId = match.users.find((id) => id.toString() !== req.user.id);
      if (recipientId) {
        const sender = await User.findById(req.user.id).select('name');
        io.to(`user:${recipientId}`).emit('newMessageAlert', {
          matchId: String(req.params.matchId),
          senderId: req.user.id,
          senderName: sender?.name || 'Matched User',
          text: caption || 'Sent a photo',
        });
      }
    }

    res.status(201).json({ success: true, message: msg });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUnreadCounts,
  markMessagesRead,
  getMessages,
  createMessage,
  sendMessageImage,
};
