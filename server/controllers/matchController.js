const User = require('../models/User');
const Match = require('../models/Match');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const { notifyMatchEvent } = require('./notificationController');
const { calculateCompatibility } = require('../utils/profileHelpers');

const handleMutualLikeCheck = async (req, myId, targetId, isSuperLike = false) => {
  const [target, currentUser] = await Promise.all([
    User.findById(targetId).select(
      'name email avatarUrl likedUsers superLikedUsers notificationPrefs'
    ),
    User.findById(myId).select('name email notificationPrefs'),
  ]);

  if (!target) {
    return { notFound: true };
  }

  const updateOps = isSuperLike
    ? { $addToSet: { likedUsers: targetId, superLikedUsers: targetId } }
    : { $addToSet: { likedUsers: targetId } };

  await User.findByIdAndUpdate(myId, updateOps);

  const io = req.app.get('io');

  if (isSuperLike && currentUser) {
    const superDoc = await Notification.create({
      userId: target._id,
      type: 'superlike',
      text: `${currentUser.name} sent you a Super Like!`,
    }).catch(() => null);

    if (io && superDoc) {
      io.emit('newNotification', { userId: String(target._id), notification: superDoc });
    }
  }

  const isMutual = (target.likedUsers || []).some((id) => id.toString() === myId);
  let match = null;

  if (isMutual) {
    match = await Match.findOne({ users: { $all: [myId, targetId] } });
    if (!match) {
      match = await Match.create({ users: [myId, targetId] });
      if (currentUser) {
        notifyMatchEvent(io, currentUser, target);
      }
    }
  }

  return {
    isMutual,
    match,
    target,
  };
};

// POST /api/swipes/like/:targetId
const likeUser = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const { targetId } = req.params;

    if (targetId === myId) {
      return res.status(400).json({ success: false, message: 'Cannot like yourself' });
    }

    const result = await handleMutualLikeCheck(req, myId, targetId, false);
    if (result.notFound) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      isMatch: result.isMutual,
      match: result.match,
      matchedUser: result.isMutual
        ? {
            id: result.target._id,
            name: result.target.name,
            avatarUrl: result.target.avatarUrl,
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/swipes/super-like/:targetId
const superLikeUser = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const { targetId } = req.params;

    if (targetId === myId) {
      return res
        .status(400)
        .json({ success: false, message: 'Cannot super like yourself' });
    }

    const result = await handleMutualLikeCheck(req, myId, targetId, true);
    if (result.notFound) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      superLiked: true,
      isMatch: result.isMutual,
      match: result.match,
      matchedUser: result.isMutual
        ? {
            id: result.target._id,
            name: result.target.name,
            avatarUrl: result.target.avatarUrl,
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/swipes/dislike/:targetId
const dislikeUser = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, {
      $addToSet: { dislikedUsers: req.params.targetId },
    });
    res.status(200).json({ success: true, isMatch: false });
  } catch (err) {
    next(err);
  }
};

// GET /api/matches — Fetch matched profiles with compatibility & last message preview
const getMatches = async (req, res, next) => {
  try {
    const [me, matches] = await Promise.all([
      User.findById(req.user.id).select('city age interests blockedUsers superLikedUsers'),
      Match.find({ users: req.user.id, deletedBy: { $ne: req.user.id } })
        .populate(
          'users',
          'name bio age city profession interests avatarUrl isVerified isBlocked showAge showCity showOnlineStatus superLikedUsers'
        )
        .sort({ createdAt: -1 }),
    ]);

    const myBlocked = new Set((me?.blockedUsers || []).map((id) => String(id)));
    const mySuperLikes = new Set((me?.superLikedUsers || []).map((id) => String(id)));

    const matchIds = matches.map((m) => m._id);
    const recentMessages = await Message.aggregate([
      {
        $match: {
          matchId: { $in: matchIds },
          deletedFor: { $ne: me?._id },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$matchId',
          text: { $first: '$text' },
          messageType: { $first: '$messageType' },
          imageUrl: { $first: '$imageUrl' },
          deletedAt: { $first: '$deletedAt' },
          senderId: { $first: '$senderId' },
          createdAt: { $first: '$createdAt' },
        },
      },
    ]);

    const lastMsgMap = new Map(recentMessages.map((r) => [String(r._id), r]));

    const formatted = matches
      .map((m) => {
        const partner = m.users.find((u) => u._id.toString() !== req.user.id);
        if (!partner || partner.isBlocked || myBlocked.has(String(partner._id))) {
          return null;
        }
        const partnerSuperLikedMe = (partner.superLikedUsers || []).some(
          (id) => String(id) === req.user.id
        );
        const clearedAt = m.clearedAtBy?.get?.(req.user.id) || null;
        const rawLast = lastMsgMap.get(String(m._id)) || null;
        const lastMessage =
          rawLast && clearedAt && new Date(rawLast.createdAt) <= new Date(clearedAt)
            ? null
            : rawLast;
        return {
          matchId: m._id,
          matchedAt: m.matchedAt || m.createdAt,
          compatibilityScore: calculateCompatibility(me, partner),
          isSuperMatch: mySuperLikes.has(String(partner._id)) || partnerSuperLikedMe,
          archived: (m.archivedBy || []).some((id) => String(id) === req.user.id),
          pinned: (m.pinnedBy || []).some((id) => String(id) === req.user.id),
          muted: (m.mutedBy || []).some((id) => String(id) === req.user.id),
          markedUnread: (m.markedUnreadBy || []).some((id) => String(id) === req.user.id),
          lastMessage,
          user: partner,
          partner,
        };
      })
      .filter(Boolean);

    res.status(200).json({ success: true, matches: formatted });
  } catch (err) {
    next(err);
  }
};

// GET /api/matches/likes-received — Who liked or super-liked the current user
const getLikesReceived = async (req, res, next) => {
  try {
    const [me, admirers] = await Promise.all([
      User.findById(req.user.id).select(
        'likedUsers blockedUsers isPremium city age interests'
      ),
      User.find({
        likedUsers: req.user.id,
        isBlocked: { $ne: true },
      })
        .select('name age city bio avatarUrl isVerified interests superLikedUsers')
        .lean(),
    ]);

    const myLikes = new Set((me?.likedUsers || []).map((id) => String(id)));
    const myBlocked = new Set((me?.blockedUsers || []).map((id) => String(id)));

    const pendingAdmirers = admirers
      .filter((u) => !myLikes.has(String(u._id)) && !myBlocked.has(String(u._id)))
      .map((u) => {
        const isSuperLiked = (u.superLikedUsers || []).some(
          (id) => String(id) === req.user.id
        );
        const compatibilityScore = calculateCompatibility(me, u);
        if (!me?.isPremium) {
          return {
            _id: u._id,
            locked: true,
            isSuperLiked,
            compatibilityScore,
            city: u.city || 'Nearby',
            age: u.age,
          };
        }
        return {
          ...u,
          locked: false,
          isSuperLiked,
          compatibilityScore,
        };
      });

    res.status(200).json({
      success: true,
      isPremium: Boolean(me?.isPremium),
      count: pendingAdmirers.length,
      likes: pendingAdmirers,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/matches/:matchId — Remove Match Safely
const removeMatch = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const isParticipant = match.users.some((id) => id.toString() === req.user.id);
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await match.deleteOne();
    res.status(200).json({ success: true, message: 'Match removed' });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/stats — Count Total Swipes & Matches
const getActivityStats = async (req, res, next) => {
  try {
    const [user, totalMatches] = await Promise.all([
      User.findById(req.user.id).select('likedUsers dislikedUsers superLikedUsers'),
      Match.countDocuments({ users: req.user.id }),
    ]);

    const totalLikes = (user?.likedUsers || []).length;
    const totalDislikes = (user?.dislikedUsers || []).length;
    const totalSuperLikes = (user?.superLikedUsers || []).length;

    res.status(200).json({
      success: true,
      totalLikes,
      totalDislikes,
      totalSuperLikes,
      totalSwipes: totalLikes + totalDislikes,
      totalMatches,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  likeUser,
  superLikeUser,
  dislikeUser,
  getMatches,
  getLikesReceived,
  removeMatch,
  getActivityStats,
};
