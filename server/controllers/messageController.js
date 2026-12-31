const mongoose = require('mongoose');
const Match = require('../models/Match');
const Message = require('../models/Message');
const CallLog = require('../models/CallLog');
const User = require('../models/User');
const cloudinary = require('../config/cloudinary');

const EDIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const uploadToCloudinary = (buffer, folder = 'mern_chat', resourceType = 'auto') =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });

function inferMessageType(mimeType = '') {
  const mime = String(mimeType).toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'voice';
  return 'document';
}

function isUserInArray(arr, userId) {
  return (arr || []).some((id) => String(id) === String(userId));
}

function getClearedAt(match, userId) {
  if (!match?.clearedAtBy) return null;
  if (typeof match.clearedAtBy.get === 'function') {
    return match.clearedAtBy.get(String(userId)) || null;
  }
  return match.clearedAtBy[String(userId)] || null;
}

async function authorizeMatch(matchId, userId) {
  if (!mongoose.Types.ObjectId.isValid(matchId)) {
    return { error: { status: 400, message: 'Invalid conversation ID' } };
  }
  const match = await Match.findById(matchId);
  if (!match) {
    return { error: { status: 404, message: 'Conversation not found' } };
  }
  const isParticipant = match.users.some((id) => String(id) === String(userId));
  if (!isParticipant) {
    return { error: { status: 403, message: 'Forbidden' } };
  }
  return { match };
}

async function isBlockedBetween(userAId, userBId) {
  const [a, b] = await Promise.all([
    User.findById(userAId).select('blockedUsers').lean(),
    User.findById(userBId).select('blockedUsers').lean(),
  ]);
  const aBlocked = (a?.blockedUsers || []).some((id) => String(id) === String(userBId));
  const bBlocked = (b?.blockedUsers || []).some((id) => String(id) === String(userAId));
  return aBlocked || bBlocked;
}

async function emitMessageAlert(io, match, senderId, previewText) {
  if (!io || !match) return;
  const recipientId = match.users.find((id) => String(id) !== String(senderId));
  if (!recipientId) return;
  if (isUserInArray(match.mutedBy, recipientId)) return; // Respect conversation mute

  const sender = await User.findById(senderId).select('name').lean();
  io.to(`user:${recipientId}`).emit('newMessageAlert', {
    matchId: String(match._id),
    senderId: String(senderId),
    senderName: sender?.name || 'Matched User',
    text: previewText,
  });
}

// GET /api/messages/unread/counts — Unread Message Counts Per Match
const getUnreadCounts = async (req, res, next) => {
  try {
    const matches = await Match.find({
      users: req.user.id,
      deletedBy: { $ne: req.user.id },
    }).select('_id mutedBy markedUnreadBy clearedAtBy');

    const unreadByMatch = {};
    let totalUnread = 0;

    await Promise.all(
      matches.map(async (m) => {
        const filter = {
          matchId: m._id,
          senderId: { $ne: new mongoose.Types.ObjectId(req.user.id) },
          isRead: false,
          deletedAt: null,
          deletedFor: { $ne: new mongoose.Types.ObjectId(req.user.id) },
        };
        const cleared = getClearedAt(m, req.user.id);
        if (cleared) filter.createdAt = { $gt: cleared };

        const count = await Message.countDocuments(filter);
        const finalCount = count > 0 ? count : isUserInArray(m.markedUnreadBy, req.user.id) ? 1 : 0;
        if (finalCount > 0) {
          unreadByMatch[String(m._id)] = finalCount;
          totalUnread += finalCount;
        }
      })
    );

    res.status(200).json({ success: true, totalUnread, unreadByMatch });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/messages/:matchId/read — Mark Incoming Messages Read & Emit Receipt
const markMessagesRead = async (req, res, next) => {
  try {
    const { match, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    await Match.findByIdAndUpdate(match._id, {
      $pull: { markedUnreadBy: req.user.id },
    });

    const updateRes = await Message.updateMany(
      {
        matchId: match._id,
        senderId: { $ne: req.user.id },
        isRead: false,
      },
      { $set: { isRead: true, status: 'read' } }
    );

    const io = req.app.get('io');
    if (io && updateRes.modifiedCount > 0) {
      const payload = { matchId: String(match._id), readBy: req.user.id };
      io.to(String(match._id)).emit('messagesRead', payload);
      io.to(String(match._id)).emit('message:read', payload);
    }

    res.status(200).json({ success: true, matchId: String(match._id) });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/:matchId — Paginated Chat History (respects Clear Chat & Delete For Me)
const getMessages = async (req, res, next) => {
  try {
    const { match, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    await Match.findByIdAndUpdate(match._id, {
      $pull: { markedUnreadBy: req.user.id },
    });

    const updateRes = await Message.updateMany(
      {
        matchId: match._id,
        senderId: { $ne: req.user.id },
        isRead: false,
      },
      { $set: { isRead: true, status: 'read' } }
    );

    const io = req.app.get('io');
    if (io && updateRes.modifiedCount > 0) {
      const payload = { matchId: String(match._id), readBy: req.user.id };
      io.to(String(match._id)).emit('messagesRead', payload);
      io.to(String(match._id)).emit('message:read', payload);
    }

    const baseFilter = {
      matchId: match._id,
      deletedFor: { $ne: req.user.id },
    };

    const clearedAt = getClearedAt(match, req.user.id);
    if (clearedAt) {
      baseFilter.createdAt = { $gt: clearedAt };
    }

    const limitParam = Number(req.query?.limit);
    const beforeParam = req.query?.before;

    let messages = [];
    let hasMore = false;

    if (limitParam > 0) {
      const safeLimit = Math.min(Math.max(limitParam, 10), 100);
      if (beforeParam) {
        const beforeDate = new Date(beforeParam);
        if (!Number.isNaN(beforeDate.getTime())) {
          baseFilter.createdAt = baseFilter.createdAt
            ? { ...baseFilter.createdAt, $lt: beforeDate }
            : { $lt: beforeDate };
        }
      }
      const docs = await Message.find(baseFilter)
        .sort({ createdAt: -1 })
        .limit(safeLimit + 1);
      hasMore = docs.length > safeLimit;
      messages = (hasMore ? docs.slice(0, safeLimit) : docs).reverse();
    } else {
      messages = await Message.find(baseFilter).sort({ createdAt: 1 });
    }

    const partnerId = match.users.find((id) => String(id) !== String(req.user.id));

    res.status(200).json({
      success: true,
      messages,
      hasMore,
      partnerId,
      conversationMeta: {
        archived: isUserInArray(match.archivedBy, req.user.id),
        pinned: isUserInArray(match.pinnedBy, req.user.id),
        muted: isUserInArray(match.mutedBy, req.user.id),
        markedUnread: isUserInArray(match.markedUnreadBy, req.user.id),
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/messages/:matchId — Send Text Message (REST fallback with reply support)
const createMessage = async (req, res, next) => {
  try {
    const { text = '', imageUrl = '', replyTo = null } = req.body || {};
    if (!text.trim() && !imageUrl) {
      return res.status(400).json({ success: false, message: 'Message text or attachment is required' });
    }

    const { match, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const partnerId = match.users.find((id) => String(id) !== String(req.user.id));
    if (partnerId && (await isBlockedBetween(req.user.id, partnerId))) {
      return res.status(403).json({ success: false, message: 'Messaging unavailable for this user.' });
    }

    // Revive conversation if deleted previously by either user
    await Match.findByIdAndUpdate(match._id, {
      $pull: { deletedBy: { $in: match.users } },
    });

    const msg = await Message.create({
      matchId: match._id,
      senderId: req.user.id,
      messageType: imageUrl ? 'image' : 'text',
      text: text.trim(),
      imageUrl,
      replyTo: replyTo?.messageId ? replyTo : null,
      status: 'sent',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(String(match._id)).emit('receiveMessage', msg);
      io.to(String(match._id)).emit('message:new', msg);
      await emitMessageAlert(io, match, req.user.id, msg.text || 'Sent a photo');
    }

    res.status(201).json({ success: true, message: msg });
  } catch (err) {
    next(err);
  }
};

// POST /api/messages/:matchId/attachment (and /image) — Upload image, video, document, or voice note
const sendAttachment = async (req, res, next) => {
  try {
    const { match, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const partnerId = match.users.find((id) => String(id) !== String(req.user.id));
    if (partnerId && (await isBlockedBetween(req.user.id, partnerId))) {
      return res.status(403).json({ success: false, message: 'Messaging unavailable for this user.' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File is required' });
    }

    const mime = String(req.file.mimetype || '').split(';')[0].trim().toLowerCase();
    const messageType = inferMessageType(mime);
    let url = '';

    if (process.env.CLOUD_NAME && process.env.CLOUD_API_KEY && process.env.CLOUD_API_SECRET) {
      const uploaded = await uploadToCloudinary(req.file.buffer, 'duoza_chat', 'auto');
      url = uploaded.secure_url;
    } else {
      url = `data:${mime};base64,${req.file.buffer.toString('base64')}`;
    }

    const caption = req.body?.text ? String(req.body.text).trim() : '';
    const duration = Number(req.body?.duration) || 0;
    let parsedReply = null;
    if (req.body?.replyTo) {
      try {
        parsedReply = JSON.parse(req.body.replyTo);
      } catch {
        parsedReply = null;
      }
    }

    await Match.findByIdAndUpdate(match._id, {
      $pull: { deletedBy: { $in: match.users } },
    });

    const msg = await Message.create({
      matchId: match._id,
      senderId: req.user.id,
      messageType,
      text: caption,
      imageUrl: messageType === 'image' ? url : '',
      attachment: {
        url,
        mimeType: mime,
        fileName: req.file.originalname || `${messageType}-file`,
        size: req.file.size || 0,
        duration,
      },
      replyTo: parsedReply?.messageId ? parsedReply : null,
      status: 'sent',
    });

    const previewMap = {
      image: 'Sent a photo',
      video: 'Sent a video',
      voice: 'Sent a voice note',
      document: `Sent ${req.file.originalname || 'a document'}`,
    };

    const io = req.app.get('io');
    if (io) {
      io.to(String(match._id)).emit('receiveMessage', msg);
      io.to(String(match._id)).emit('message:new', msg);
      await emitMessageAlert(io, match, req.user.id, caption || previewMap[messageType]);
    }

    res.status(201).json({ success: true, message: msg });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/messages/:messageId/edit — Edit sent text message within 15 minutes
const editMessage = async (req, res, next) => {
  try {
    const newText = String(req.body?.text || '').trim();
    if (!newText) {
      return res.status(400).json({ success: false, message: 'Message text cannot be empty' });
    }

    const msg = await Message.findById(req.params.messageId);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    if (String(msg.senderId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You can only edit your own messages' });
    }
    if (msg.deletedAt) {
      return res.status(400).json({ success: false, message: 'Cannot edit a deleted message' });
    }
    if (Date.now() - new Date(msg.createdAt).getTime() > EDIT_WINDOW_MS) {
      return res.status(400).json({ success: false, message: 'Edit window (15 minutes) has expired' });
    }

    msg.text = newText;
    msg.editedAt = new Date();
    await msg.save();

    const io = req.app.get('io');
    if (io) {
      const payload = {
        messageId: String(msg._id),
        matchId: String(msg.matchId),
        text: msg.text,
        editedAt: msg.editedAt,
      };
      io.to(String(msg.matchId)).emit('messageEdited', payload);
      io.to(String(msg.matchId)).emit('message:edit', payload);
    }

    res.status(200).json({ success: true, message: msg });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/messages/:messageId?scope=me|everyone
const deleteMessage = async (req, res, next) => {
  try {
    const scope = String(req.query?.scope || 'me').toLowerCase();
    const msg = await Message.findById(req.params.messageId);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });

    const { error } = await authorizeMatch(msg.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    if (scope === 'everyone') {
      if (String(msg.senderId) !== String(req.user.id)) {
        return res.status(403).json({ success: false, message: 'Only the sender can unsend for everyone' });
      }
      msg.deletedAt = new Date();
      msg.text = '';
      msg.imageUrl = '';
      msg.attachment = null;
      msg.reactions = [];
      await msg.save();

      const io = req.app.get('io');
      if (io) {
        const payload = {
          messageId: String(msg._id),
          matchId: String(msg.matchId),
          deletedAt: msg.deletedAt,
          scope: 'everyone',
        };
        io.to(String(msg.matchId)).emit('messageDeleted', payload);
        io.to(String(msg.matchId)).emit('message:delete', payload);
      }
      return res.status(200).json({ success: true, scope: 'everyone', messageId: msg._id, deletedAt: msg.deletedAt });
    }

    await Message.findByIdAndUpdate(msg._id, {
      $addToSet: { deletedFor: req.user.id },
    });

    res.status(200).json({ success: true, scope: 'me', messageId: msg._id });
  } catch (err) {
    next(err);
  }
};

// POST /api/messages/:matchId/forward — Forward an existing authorized message
const forwardMessage = async (req, res, next) => {
  try {
    const { sourceMessageId } = req.body || {};
    const { match: targetMatch, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const source = await Message.findById(sourceMessageId);
    if (!source || source.deletedAt) {
      return res.status(404).json({ success: false, message: 'Message not available to forward' });
    }
    const { error: srcErr } = await authorizeMatch(source.matchId, req.user.id);
    if (srcErr) return res.status(srcErr.status).json({ success: false, message: srcErr.message });

    const originalSender = await User.findById(source.senderId).select('name').lean();
    const forwarded = await Message.create({
      matchId: targetMatch._id,
      senderId: req.user.id,
      messageType: source.messageType || 'text',
      text: source.text,
      imageUrl: source.imageUrl,
      attachment: source.attachment,
      forwardedFrom: {
        messageId: source._id,
        senderName: originalSender?.name || 'Member',
      },
      status: 'sent',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(String(targetMatch._id)).emit('receiveMessage', forwarded);
      io.to(String(targetMatch._id)).emit('message:new', forwarded);
      await emitMessageAlert(io, targetMatch, req.user.id, forwarded.text || 'Forwarded a message');
    }

    res.status(201).json({ success: true, message: forwarded });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/messages/:messageId/react — Toggle Emoji Reaction & Emit Real-Time
const toggleMessageReaction = async (req, res, next) => {
  try {
    const cleanEmoji = String(req.body?.emoji || '').trim();
    if (!cleanEmoji || cleanEmoji.length > 8) {
      return res.status(400).json({ success: false, message: 'Valid emoji is required' });
    }

    const msg = await Message.findById(req.params.messageId);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });

    const { match, error } = await authorizeMatch(msg.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const existingIdx = (msg.reactions || []).findIndex(
      (r) => String(r.userId) === String(req.user.id) && r.emoji === cleanEmoji
    );
    const added = existingIdx < 0;
    if (added) {
      msg.reactions.push({ userId: req.user.id, emoji: cleanEmoji });
    } else {
      msg.reactions.splice(existingIdx, 1);
    }

    await msg.save();

    const io = req.app.get('io');
    if (io) {
      io.to(String(msg.matchId)).emit('messageReaction', {
        messageId: String(msg._id),
        matchId: String(msg.matchId),
        reactions: msg.reactions,
      });
      if (added && String(msg.senderId) !== String(req.user.id) && !isUserInArray(match.mutedBy, msg.senderId)) {
        const reactor = await User.findById(req.user.id).select('name').lean();
        io.to(`user:${msg.senderId}`).emit('newMessageAlert', {
          matchId: String(msg.matchId),
          senderId: req.user.id,
          senderName: reactor?.name || 'Someone',
          text: `Reacted ${cleanEmoji} to your message`,
        });
      }
    }

    res.status(200).json({ success: true, messageId: msg._id, reactions: msg.reactions });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/:matchId/search?q=... — Search inside authorized conversation
const searchConversationMessages = async (req, res, next) => {
  try {
    const q = String(req.query?.q || '').trim();
    const { match, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });
    if (!q) return res.status(200).json({ success: true, messages: [] });

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = {
      matchId: match._id,
      deletedAt: null,
      deletedFor: { $ne: req.user.id },
      text: { $regex: escaped, $options: 'i' },
    };
    const clearedAt = getClearedAt(match, req.user.id);
    if (clearedAt) filter.createdAt = { $gt: clearedAt };

    const results = await Message.find(filter).sort({ createdAt: -1 }).limit(30).lean();
    res.status(200).json({ success: true, messages: results });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/:matchId/media — Shared Media & Documents
const getSharedMedia = async (req, res, next) => {
  try {
    const { match, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const filter = {
      matchId: match._id,
      deletedAt: null,
      deletedFor: { $ne: req.user.id },
      $or: [
        { imageUrl: { $ne: '' } },
        { 'attachment.url': { $exists: true, $ne: '' } },
      ],
    };
    const clearedAt = getClearedAt(match, req.user.id);
    if (clearedAt) filter.createdAt = { $gt: clearedAt };

    const items = await Message.find(filter)
      .select('messageType imageUrl attachment text senderId createdAt')
      .sort({ createdAt: -1 })
      .limit(60)
      .lean();

    res.status(200).json({ success: true, media: items });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/messages/:matchId/conversation — Per-user chat management actions
const updateConversationState = async (req, res, next) => {
  try {
    const { action } = req.body || {};
    const { match, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const userId = req.user.id;
    let update = {};

    switch (action) {
      case 'archive':
        update = { $addToSet: { archivedBy: userId } };
        break;
      case 'unarchive':
        update = { $pull: { archivedBy: userId } };
        break;
      case 'pin':
        update = { $addToSet: { pinnedBy: userId } };
        break;
      case 'unpin':
        update = { $pull: { pinnedBy: userId } };
        break;
      case 'mute':
        update = { $addToSet: { mutedBy: userId } };
        break;
      case 'unmute':
        update = { $pull: { mutedBy: userId } };
        break;
      case 'markUnread':
        update = { $addToSet: { markedUnreadBy: userId } };
        break;
      case 'clearChat':
        update = { $set: { [`clearedAtBy.${userId}`]: new Date() } };
        break;
      case 'deleteConversation':
        update = {
          $addToSet: { deletedBy: userId },
          $set: { [`clearedAtBy.${userId}`]: new Date() },
        };
        break;
      default:
        return res.status(400).json({ success: false, message: 'Invalid conversation action' });
    }

    const updated = await Match.findByIdAndUpdate(match._id, update, { new: true });

    res.status(200).json({
      success: true,
      action,
      conversationMeta: {
        archived: isUserInArray(updated.archivedBy, userId),
        pinned: isUserInArray(updated.pinnedBy, userId),
        muted: isUserInArray(updated.mutedBy, userId),
        markedUnread: isUserInArray(updated.markedUnreadBy, userId),
        deleted: isUserInArray(updated.deletedBy, userId),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/:matchId/calls — Call History for conversation
const getCallHistory = async (req, res, next) => {
  try {
    const { match, error } = await authorizeMatch(req.params.matchId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const calls = await CallLog.find({ matchId: match._id })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();

    res.status(200).json({ success: true, calls });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/link-preview?url=... — Safe OG metadata preview (SSRF-guarded)
const getLinkPreview = async (req, res) => {
  try {
    const rawUrl = String(req.query?.url || '').trim();
    const parsed = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return res.status(400).json({ success: false, message: 'Invalid URL protocol' });
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '0.0.0.0' ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return res.status(400).json({ success: false, message: 'Disallowed host' });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'DuozaLinkPreview/1.0' },
    }).finally(() => clearTimeout(timeout));

    const contentType = resp.headers.get('content-type') || '';
    if (!resp.ok || !contentType.includes('text/html')) {
      return res.status(200).json({ success: true, preview: null });
    }

    const html = (await resp.text()).slice(0, 60_000);
    const matchMeta = (pattern) => html.match(pattern)?.[1]?.trim() || '';
    const title =
      matchMeta(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
      matchMeta(/<title[^>]*>([^<]+)<\/title>/i);
    const description =
      matchMeta(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
      matchMeta(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    const image = matchMeta(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);

    if (!title && !description) {
      return res.status(200).json({ success: true, preview: null });
    }

    return res.status(200).json({
      success: true,
      preview: {
        url: parsed.toString(),
        domain: parsed.hostname.replace(/^www\./, ''),
        title: title.slice(0, 120),
        description: description.slice(0, 180),
        image: image && /^https?:\/\//i.test(image) ? image : '',
      },
    });
  } catch {
    return res.status(200).json({ success: true, preview: null });
  }
};

module.exports = {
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
};
