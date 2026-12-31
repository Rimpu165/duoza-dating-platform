const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Match = require('./models/Match');
const Message = require('./models/Message');
const CallLog = require('./models/CallLog');
const User = require('./models/User');

// Live presence tracker: Map<userId, connectionCount>
const onlineCounts = new Map();

function getOnlineUserIds() {
  return Array.from(onlineCounts.keys());
}

async function verifyMatchParticipant(matchId, userId) {
  if (!matchId || !userId) return null;
  const match = await Match.findById(matchId).catch(() => null);
  if (!match) return null;
  const isMember = match.users.some((id) => String(id) === String(userId));
  if (!isMember) return null;
  const peerId = match.users.find((id) => String(id) !== String(userId));
  if (peerId) {
    const [me, peer] = await Promise.all([
      User.findById(userId).select('blockedUsers name avatarUrl').lean(),
      User.findById(peerId).select('blockedUsers name avatarUrl').lean(),
    ]);
    const blocked =
      (me?.blockedUsers || []).some((id) => String(id) === String(peerId)) ||
      (peer?.blockedUsers || []).some((id) => String(id) === String(userId));
    if (blocked) return null;
    return { match, peerId: String(peerId), me, peer };
  }
  return { match, peerId: null };
}

function formatCallDuration(sec = 0) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildCallSummary({ callType = 'voice', status = 'started', durationSec = 0 }) {
  const label = callType === 'video' ? 'Video call' : 'Voice call';
  switch (status) {
    case 'started':
      return `${label} started`;
    case 'ongoing':
      return `${label} in progress`;
    case 'completed':
      return `${label} ended · ${formatCallDuration(durationSec)}`;
    case 'missed':
      return `Missed ${label.toLowerCase()}`;
    case 'rejected':
      return `Declined ${label.toLowerCase()}`;
    case 'cancelled':
      return `Cancelled ${label.toLowerCase()}`;
    default:
      return `${label} ended`;
  }
}

async function upsertCallTimelineMessage({ io, matchId, callerId, receiverId, callLog, status, durationSec = 0 }) {
  if (!callLog?._id || !matchId) return null;
  const callType = callLog.callType === 'video' ? 'video' : 'voice';
  const text = buildCallSummary({ callType, status, durationSec });
  const callMeta = {
    callId: callLog._id,
    callType,
    status,
    durationSec,
  };

  let msg = await Message.findOne({
    matchId,
    messageType: 'call',
    'callMeta.callId': callLog._id,
  });

  const isNew = !msg;
  if (msg) {
    msg.text = text;
    msg.callMeta = callMeta;
    await msg.save();
  } else {
    msg = await Message.create({
      matchId,
      senderId: callerId || callLog.callerId,
      messageType: 'call',
      text,
      callMeta,
      status: 'sent',
    });
  }

  const populated = await Message.findById(msg._id)
    .populate('senderId', 'name avatarUrl')
    .lean();

  const room = String(matchId);
  const targets = [room];
  if (callerId) targets.push(`user:${String(callerId)}`);
  if (receiverId) targets.push(`user:${String(receiverId)}`);

  if (isNew) {
    io.to(room).emit('receiveMessage', populated);
    io.to(room).emit('message:new', populated);
  }
  targets.forEach((t) => {
    io.to(t).emit('callMessageUpdated', populated);
  });

  return populated;
}

function initSocket(server) {
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());
  const io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Strict JWT authentication on handshake when token provided
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      return next();
    } catch {
      return next(new Error('Unauthorized socket token'));
    }
  });

  io.on('connection', (socket) => {
    const connectedUserId = socket.user?.id ? String(socket.user.id) : null;

    if (connectedUserId) {
      socket.join(`user:${connectedUserId}`);
      const prevCount = onlineCounts.get(connectedUserId) || 0;
      onlineCounts.set(connectedUserId, prevCount + 1);
      if (prevCount === 0) {
        io.emit('userPresence', { userId: connectedUserId, online: true });
        io.emit('user:online', { userId: connectedUserId });
      }
      socket.emit('onlineUsers', getOnlineUserIds());
    }

    socket.on('getOnlineUsers', () => {
      socket.emit('onlineUsers', getOnlineUserIds());
    });

    socket.on('joinUserRoom', (userId) => {
      if (connectedUserId && String(userId) === connectedUserId) {
        socket.join(`user:${connectedUserId}`);
      }
    });

    socket.on('joinRoom', async (matchId) => {
      if (!matchId || !connectedUserId) return;
      const verified = await verifyMatchParticipant(matchId, connectedUserId);
      if (verified) socket.join(String(matchId));
    });

    socket.on('leaveRoom', (matchId) => {
      if (matchId) socket.leave(String(matchId));
    });

    // Messaging handler (supports both sendMessage and message:send)
    const handleSendMessage = async ({ matchId, text, replyTo, clientTempId }, ack) => {
      try {
        if (!connectedUserId) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Unauthorized' });
          return;
        }
        if (!matchId || !text || !text.trim()) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Message cannot be empty' });
          return;
        }

        const verified = await verifyMatchParticipant(matchId, connectedUserId);
        if (!verified) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Conversation unavailable' });
          return;
        }

        const { match, peerId, me } = verified;
        const peerOnline = peerId ? onlineCounts.has(peerId) : false;

        await Match.findByIdAndUpdate(match._id, {
          $pull: { deletedBy: { $in: match.users } },
        });

        const msg = await Message.create({
          matchId: match._id,
          senderId: connectedUserId,
          messageType: 'text',
          text: text.trim(),
          replyTo: replyTo?.messageId ? replyTo : null,
          status: peerOnline ? 'delivered' : 'sent',
        });

        const payload = {
          ...msg.toObject(),
          clientTempId: clientTempId || null,
        };

        io.to(String(match._id)).emit('receiveMessage', payload);
        io.to(String(match._id)).emit('message:new', payload);
        if (peerOnline) {
          io.to(String(match._id)).emit('message:delivered', {
            matchId: String(match._id),
            messageId: String(msg._id),
          });
        }
        if (typeof ack === 'function') ack({ ok: true, message: payload });

        if (peerId && !(match.mutedBy || []).some((id) => String(id) === peerId)) {
          io.to(`user:${peerId}`).emit('newMessageAlert', {
            matchId: String(match._id),
            senderId: connectedUserId,
            senderName: me?.name || 'Matched User',
            text: msg.text,
          });
        }
      } catch (err) {
        console.error('Socket sendMessage error:', err.message);
        if (typeof ack === 'function') ack({ ok: false, message: 'Failed to send message' });
      }
    };

    socket.on('sendMessage', handleSendMessage);
    socket.on('message:send', handleSendMessage);

    // Typing indicators (legacy + canonical)
    const handleTypingStart = ({ matchId }) => {
      if (!matchId || !connectedUserId) return;
      socket.to(String(matchId)).emit('userTyping', { matchId: String(matchId), userId: connectedUserId });
      socket.to(String(matchId)).emit('typing:start', { matchId: String(matchId), userId: connectedUserId });
    };
    const handleTypingStop = ({ matchId }) => {
      if (!matchId || !connectedUserId) return;
      socket.to(String(matchId)).emit('userStoppedTyping', { matchId: String(matchId), userId: connectedUserId });
      socket.to(String(matchId)).emit('typing:stop', { matchId: String(matchId), userId: connectedUserId });
    };
    socket.on('typing', handleTypingStart);
    socket.on('typing:start', handleTypingStart);
    socket.on('stopTyping', handleTypingStop);
    socket.on('typing:stop', handleTypingStop);

    // ========================================================
    // WebRTC 1-to-1 Voice & Video Call Signaling (No media bytes)
    // ========================================================
    socket.on('call:initiate', async ({ matchId, callType = 'voice' }, ack) => {
      try {
        if (!connectedUserId || !matchId) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Unauthorized call request' });
          return;
        }
        const safeType = callType === 'video' ? 'video' : 'voice';
        const verified = await verifyMatchParticipant(matchId, connectedUserId);
        if (!verified || !verified.peerId) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Cannot call this user' });
          return;
        }

        const { peerId, me } = verified;
        const isPeerOnline = onlineCounts.has(peerId);
        const callLog = await CallLog.create({
          matchId,
          callerId: connectedUserId,
          receiverId: peerId,
          callType: safeType,
          status: isPeerOnline ? 'ringing' : 'missed',
          startedAt: new Date(),
          endedAt: isPeerOnline ? null : new Date(),
        });

        await upsertCallTimelineMessage({
          io,
          matchId,
          callerId: connectedUserId,
          receiverId: peerId,
          callLog,
          status: isPeerOnline ? 'started' : 'missed',
          durationSec: 0,
        }).catch((e) => console.error('call timeline initiate error:', e.message));

        if (!isPeerOnline) {
          io.to(`user:${peerId}`).emit('call:missed', {
            callId: String(callLog._id),
            matchId: String(matchId),
            callType: safeType,
            callerName: me?.name || 'Member',
          });
          if (typeof ack === 'function') {
            ack({ ok: false, offline: true, callId: String(callLog._id), message: 'User is currently offline' });
          }
          return;
        }

        io.to(`user:${peerId}`).emit('call:ringing', {
          callId: String(callLog._id),
          matchId: String(matchId),
          callType: safeType,
          caller: {
            _id: connectedUserId,
            name: me?.name || 'Match',
            avatarUrl: me?.avatarUrl || '',
          },
        });

        if (typeof ack === 'function') ack({ ok: true, callId: String(callLog._id) });
      } catch (err) {
        console.error('call:initiate error:', err.message);
        if (typeof ack === 'function') ack({ ok: false, message: 'Unable to initiate call' });
      }
    });

    socket.on('call:accept', async ({ callId, matchId }) => {
      if (!connectedUserId || !callId || !matchId) return;
      const verified = await verifyMatchParticipant(matchId, connectedUserId);
      if (!verified?.peerId) return;
      const log = await CallLog.findByIdAndUpdate(
        callId,
        {
          status: 'ongoing',
          answeredAt: new Date(),
        },
        { new: true }
      ).catch(() => null);
      if (log) {
        await upsertCallTimelineMessage({
          io,
          matchId,
          callerId: log.callerId,
          receiverId: log.receiverId,
          callLog: log,
          status: 'ongoing',
          durationSec: 0,
        }).catch(() => {});
      }
      io.to(`user:${verified.peerId}`).emit('call:accept', {
        callId: String(callId),
        matchId: String(matchId),
        acceptedBy: connectedUserId,
      });
    });

    socket.on('call:reject', async ({ callId, matchId, reason = 'rejected' }) => {
      if (!connectedUserId || !callId || !matchId) return;
      const verified = await verifyMatchParticipant(matchId, connectedUserId);
      if (!verified?.peerId) return;
      const nextStatus = reason === 'missed' ? 'missed' : 'rejected';
      const log = await CallLog.findByIdAndUpdate(
        callId,
        {
          status: nextStatus,
          endedAt: new Date(),
        },
        { new: true }
      ).catch(() => null);
      if (log) {
        await upsertCallTimelineMessage({
          io,
          matchId,
          callerId: log.callerId,
          receiverId: log.receiverId,
          callLog: log,
          status: nextStatus,
          durationSec: 0,
        }).catch(() => {});
      }
      io.to(`user:${verified.peerId}`).emit('call:reject', {
        callId: String(callId),
        matchId: String(matchId),
        reason,
      });
    });

    socket.on('call:end', async ({ callId, matchId }) => {
      if (!connectedUserId || !matchId) return;
      const verified = await verifyMatchParticipant(matchId, connectedUserId);
      if (callId) {
        const log = await CallLog.findById(callId).catch(() => null);
        if (log) {
          const end = new Date();
          const durationSec = log.answeredAt
            ? Math.max(0, Math.round((end.getTime() - new Date(log.answeredAt).getTime()) / 1000))
            : 0;
          const isCallerEnding = String(log.callerId) === String(connectedUserId);
          const timelineStatus = log.answeredAt
            ? 'completed'
            : isCallerEnding
            ? 'cancelled'
            : 'missed';
          log.endedAt = end;
          log.durationSec = durationSec;
          log.status = log.answeredAt ? 'completed' : 'missed';
          await log.save().catch(() => {});
          await upsertCallTimelineMessage({
            io,
            matchId,
            callerId: log.callerId,
            receiverId: log.receiverId,
            callLog: log,
            status: timelineStatus,
            durationSec,
          }).catch(() => {});
        }
      }
      if (verified?.peerId) {
        io.to(`user:${verified.peerId}`).emit('call:end', {
          callId: callId ? String(callId) : null,
          matchId: String(matchId),
        });
      }
    });

    socket.on('call:offer', async ({ matchId, callId, sdp }) => {
      if (!connectedUserId || !matchId || !sdp) return;
      const verified = await verifyMatchParticipant(matchId, connectedUserId);
      if (!verified?.peerId) return;
      io.to(`user:${verified.peerId}`).emit('call:offer', {
        matchId: String(matchId),
        callId,
        sdp,
        from: connectedUserId,
      });
    });

    socket.on('call:answer', async ({ matchId, callId, sdp }) => {
      if (!connectedUserId || !matchId || !sdp) return;
      const verified = await verifyMatchParticipant(matchId, connectedUserId);
      if (!verified?.peerId) return;
      io.to(`user:${verified.peerId}`).emit('call:answer', {
        matchId: String(matchId),
        callId,
        sdp,
        from: connectedUserId,
      });
    });

    socket.on('call:ice-candidate', async ({ matchId, callId, candidate }) => {
      if (!connectedUserId || !matchId || !candidate) return;
      const verified = await verifyMatchParticipant(matchId, connectedUserId);
      if (!verified?.peerId) return;
      io.to(`user:${verified.peerId}`).emit('call:ice-candidate', {
        matchId: String(matchId),
        callId,
        candidate,
        from: connectedUserId,
      });
    });

    socket.on('disconnect', () => {
      if (!connectedUserId) return;
      const current = onlineCounts.get(connectedUserId) || 0;
      if (current <= 1) {
        onlineCounts.delete(connectedUserId);
        io.emit('userPresence', { userId: connectedUserId, online: false });
        io.emit('user:offline', { userId: connectedUserId });
      } else {
        onlineCounts.set(connectedUserId, current - 1);
      }
    });
  });

  return io;
}

module.exports = initSocket;
